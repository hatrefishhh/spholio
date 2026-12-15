
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import {
  decrypt,
  encrypt,
  hash,
  keyFrom,
  random,
} from './crypto.ts';

// Environment variables
const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing ${name}`);
  return value;
};

// Supabase admin client
const db = () =>
  createClient(
    env('SUPABASE_URL'),
    env('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

// Spotify callback landing page
const landing =
  'https://hatrefishhh.github.io/spholio-connect/';

// CORS
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};

// JSON response
const json = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: cors,
  });

// Redirect after Spotify authorization
const finish = (status: string) =>
  new Response(null, {
    status: 303,
    headers: {
      Location: `${landing}?status=${status}`,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    },
  });

// Fetch with timeout
const fetchSpotify = (url: string, init: RequestInit) =>
  fetch(url, {
    ...init,
    signal: AbortSignal.timeout(15000),
  });

// Spotify's own reason for a failed Web API call, for the logs.
// Error bodies hold a status and a message, never tokens; cut to 200 characters anyway.
async function spotifyReason(response: Response): Promise<string> {
  try {
    const text = await response.text();
    try {
      const body = JSON.parse(text);
      const message =
        body?.error?.message ?? body?.error_description ?? body?.error;
      if (typeof message === 'string') return message.slice(0, 200);
    } catch {
      // not JSON: fall through to the raw text
    }
    return text.slice(0, 200);
  } catch {
    return 'unreadable response';
  }
}

// Spotify token type
type Tokens = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope?: string;
};

// Exchange or refresh Spotify tokens
async function tokens(
  params: URLSearchParams
): Promise<Tokens> {
  params.set('client_id', env('SPOTIFY_CLIENT_ID'));

  const response = await fetchSpotify(
    'https://accounts.spotify.com/api/token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    }
  );

  const value = await response.json();

  if (!response.ok) {
    throw new Error(
      value.error === 'invalid_grant'
        ? 'invalid_grant'
        : 'spotify_unavailable'
    );
  }

  if (
    typeof value.access_token !== 'string' ||
    !Number.isFinite(value.expires_in) ||
    value.expires_in <= 0
  ) {
    throw new Error('Invalid token response');
  }

  return value;
}

// =====================================
// Spotify catalog (search + album lookup)
// Uses the signed-in user's own Spotify token, so only users who
// connected Spotify (the app's allowlisted users) can search.
// =====================================

const CATALOG_ACTIONS = ['search-tracks', 'search-albums', 'album'];

// Catalog lookups (search, album details) use the app's own token from the
// Client Credentials flow, so they work for everyone signed in to Spholio,
// not only the Spotify users added to the app. Needs the SPOTIFY_CLIENT_SECRET
// secret. The token is kept until a minute before it expires.
let appToken: { value: string; expiresAt: number } | null = null;

async function catalogToken(): Promise<string> {
  if (appToken && appToken.expiresAt > Date.now() + 60000) {
    return appToken.value;
  }

  const credentials = btoa(
    `${env('SPOTIFY_CLIENT_ID')}:${env('SPOTIFY_CLIENT_SECRET')}`
  );

  const response = await fetchSpotify(
    'https://accounts.spotify.com/api/token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${credentials}`,
      },
      body: new URLSearchParams({ grant_type: 'client_credentials' }),
    }
  );

  const value = await response.json();

  if (
    !response.ok ||
    typeof value.access_token !== 'string' ||
    !Number.isFinite(value.expires_in)
  ) {
    throw new Error('Cannot get Spotify app token');
  }

  appToken = {
    value: value.access_token,
    expiresAt: Date.now() + value.expires_in * 1000,
  };

  return appToken.value;
}

type SpotifyImage = { url: string; width?: number | null };

// Images come largest first; prefer the ~300px one.
const pickImage = (images?: SpotifyImage[]) =>
  images?.[1]?.url ?? images?.[0]?.url ?? null;

// deno-lint-ignore no-explicit-any
const simplifyTrack = (track: any) => ({
  id: String(track.id),
  title: String(track.name ?? ''),
  artist: (track.artists ?? [])
    .map((artist: { name: string }) => artist.name)
    .join(', '),
  album: String(track.album?.name ?? ''),
  coverUrl: pickImage(track.album?.images) ?? '',
});

// deno-lint-ignore no-explicit-any
const simplifyAlbum = (album: any) => ({
  id: String(album.id),
  title: String(album.name ?? ''),
  artistNames: (album.artists ?? []).map(
    (artist: { name: string }) => artist.name
  ),
  artworkUrl: pickImage(album.images),
  releaseDate: String(album.release_date ?? ''),
  totalTracks: Number(album.total_tracks) || 0,
});

async function catalog(
  action: string,
  body: Record<string, unknown>,
  accessToken: string
) {
  const headers = { Authorization: `Bearer ${accessToken}` };

  if (action === 'album') {
    const id = String(body.id ?? '');

    if (!/^[A-Za-z0-9]{22}$/.test(id)) {
      return json({ error: 'Invalid album id' }, 400);
    }

    const response = await fetchSpotify(
      `https://api.spotify.com/v1/albums/${id}`,
      { headers }
    );

    if (!response.ok) {
      return json({ error: 'Cannot get album' }, response.status);
    }

    return json({ album: simplifyAlbum(await response.json()) });
  }

  const query = String(body.query ?? '').trim().slice(0, 100);

  if (!query) return json({ items: [] });

  const type = action === 'search-tracks' ? 'track' : 'album';
  const target = new URL('https://api.spotify.com/v1/search');
  target.searchParams.set('q', query);
  target.searchParams.set('type', type);
  // Development Mode allows at most 10 results.
  target.searchParams.set('limit', '10');

  const response = await fetchSpotify(target.href, { headers });

  if (!response.ok) {
    return json({ error: 'Spotify search failed' }, response.status);
  }

  const data = await response.json();

  return json({
    items:
      type === 'track'
        ? (data.tracks?.items ?? []).map(simplifyTrack)
        : (data.albums?.items ?? []).map(simplifyAlbum),
  });
}

// Main Edge Function
Deno.serve(async (request) => {
  const url = new URL(request.url);

  const callback = url.pathname.endsWith(
    '/spotify-connect/callback'
  );

  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: cors });
  }

  let stage = 'initialization';

  try {
    // Initialize services
    stage = 'database';
    const client = db();

    stage = 'encryption-key';
    const key = await keyFrom(env('SPOTIFY_TOKEN_KEY'));

    const redirect = env('SPOTIFY_REDIRECT_URI');

    if (!redirect.startsWith('https://')) {
      throw new Error('HTTPS callback required');
    }

    // =====================================
    // Spotify OAuth callback
    // =====================================

    if (callback && request.method === 'GET') {
      stage = 'callback-validation';

      const state = url.searchParams.get('state');

      if (!state || !/^[A-Za-z0-9_-]{43}$/.test(state)) {
        return finish('invalid');
      }

      const digest = await hash(state);

      stage = 'callback-consume-request';

      const { data, error } = await client.rpc(
        'spotify_consume_request',
        {
          p_hash: digest,
        }
      );

      if (error || data?.length !== 1) {
        return finish('invalid');
      }

      const pending = data[0];

      if (url.searchParams.has('error')) {
        return finish('cancelled');
      }

      const code = url.searchParams.get('code');

      if (!code) {
        return finish('invalid');
      }

      stage = 'callback-token-exchange';

      const token = await tokens(
        new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirect,
          code_verifier: await decrypt(
            key,
            pending.verifier_encrypted,
            `${pending.user_id}:verifier`
          ),
        })
      );

      if (!token.refresh_token) {
        throw new Error('Missing refresh token');
      }

      stage = 'callback-profile';

      const response = await fetchSpotify(
        'https://api.spotify.com/v1/me',
        {
          headers: {
            Authorization: `Bearer ${token.access_token}`,
          },
        }
      );

      if (!response.ok) {
        console.error('Spotify profile rejected:', {
          status: response.status,
          reason: await spotifyReason(response),
        });

        // Development Mode: Spotify answers 403 for accounts that are not on the
        // app's User Management allowlist (authorizing still succeeds for them).
        if (response.status === 403) {
          return finish('not-allowed');
        }

        throw new Error(`Profile unavailable (HTTP ${response.status})`);
      }

      const profile = await response.json();

      if (typeof profile.id !== 'string') {
        throw new Error('Missing Spotify identity');
      }

      stage = 'callback-save';

      const saved = await client.rpc(
        'spotify_finish_request',
        {
          p_hash: digest,
          p_spotify_id: profile.id,
          p_name: profile.display_name || profile.id,
          p_access: await encrypt(
            key,
            token.access_token,
            `${pending.user_id}:access`
          ),
          p_refresh: await encrypt(
            key,
            token.refresh_token,
            `${pending.user_id}:refresh`
          ),
          p_expires: new Date(
            Date.now() + token.expires_in * 1000
          ).toISOString(),
          p_scope: token.scope || '',
        }
      );

      if (saved.error) {
        return finish(
          saved.error.code === '23505'
            ? 'already-linked'
            : 'failed'
        );
      }

      return finish('success');
    }

    // =====================================
    // Authenticated API requests
    // =====================================

    if (request.method !== 'POST' || callback) {
      return json(
        { error: 'Method not allowed' },
        405
      );
    }

    stage = 'authentication';

    const authorization =
      request.headers.get('Authorization') || '';

    if (!authorization.startsWith('Bearer ')) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const { data: auth, error: authError } =
      await client.auth.getUser(
        authorization.slice(7)
      );

    if (authError || !auth.user) {
      return json({ error: 'Unauthorized' }, 401);
    }

    const uid = auth.user.id;

    const body = await request.json();
    const { action } = body;

    // =====================================
    // Start Spotify authorization
    // =====================================

    if (action === 'start') {
      stage = 'start-request';

      const state = random();
      const verifier = random();

      const { error } = await client.rpc(
        'spotify_start_request',
        {
          p_user: uid,
          p_hash: await hash(state),
          p_verifier: await encrypt(
            key,
            verifier,
            `${uid}:verifier`
          ),
        }
      );

      if (error) {
        return json(
          { error: 'Cannot start; retry in 30 seconds' },
          429
        );
      }

      const target = new URL(
        'https://accounts.spotify.com/authorize'
      );

      target.search = new URLSearchParams({
        client_id: env('SPOTIFY_CLIENT_ID'),
        response_type: 'code',
        redirect_uri: redirect,
        state,
        code_challenge_method: 'S256',
        code_challenge: await hash(verifier),
        scope: [
          'user-read-private',
          'user-top-read',
          'user-read-recently-played',
          'user-read-currently-playing',
        ].join(' '),
        show_dialog: 'true',
      }).toString();

      return json({ url: target.href });
    }

    // =====================================
    // Validate action
    // =====================================

    if (
      ![
        'status',
        'top-artists',
        'recently-played',
        'artist-images',
        ...CATALOG_ACTIONS,
      ].includes(action)
    ) {
      return json(
        { error: 'Unknown action' },
        400
      );
    }

    // =====================================
    // Search Spotify / look up an album
    // (app token: no Spotify connection needed)
    // =====================================

    if (CATALOG_ACTIONS.includes(action)) {
      stage = `spotify-${action}`;
      return await catalog(action, body, await catalogToken());
    }

    // =====================================
    // Get Spotify connection
    // =====================================

    stage = 'connection-query';

    const {
      data: connection,
      error,
    } = await client
      .from('spotify_connections')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    if (error) throw error;

    if (!connection) {
      return json({ connected: false });
    }

    if (connection.reconnect) {
      return json({
        connected: false,
        reconnect: true,
      });
    }

    let accessToken: string | null = null;

    // =====================================
    // Refresh expired Spotify token
    // =====================================

    if (
      Date.parse(connection.expires_at) <
      Date.now() + 60000
    ) {
      stage = 'token-refresh';

      const lease = crypto.randomUUID();

      const {
        data: locked,
        error: lockError,
      } = await client
        .from('spotify_connections')
        .update({
          refresh_lease: lease,
          lease_until: new Date(
            Date.now() + 60000
          ).toISOString(),
        })
        .eq('user_id', uid)
        .eq('connected_at', connection.connected_at)
        .or(
          `lease_until.is.null,lease_until.lt.${new Date().toISOString()}`
        )
        .select('user_id');

      if (lockError) throw lockError;

      if (!locked?.length) {
        return json(
          { error: 'Refresh in progress; retry' },
          409
        );
      }

      try {
        stage = 'token-refresh-request';

        const token = await tokens(
          new URLSearchParams({
            grant_type: 'refresh_token',
            refresh_token: await decrypt(
              key,
              connection.refresh_encrypted,
              `${uid}:refresh`
            ),
          })
        );

        accessToken = token.access_token;

        stage = 'token-refresh-save';

        const updated = await client
          .from('spotify_connections')
          .update({
            access_encrypted: await encrypt(
              key,
              token.access_token,
              `${uid}:access`
            ),
            refresh_encrypted: token.refresh_token
              ? await encrypt(
                  key,
                  token.refresh_token,
                  `${uid}:refresh`
                )
              : connection.refresh_encrypted,
            expires_at: new Date(
              Date.now() + token.expires_in * 1000
            ).toISOString(),
            scope: token.scope ?? connection.scope,
            refresh_lease: null,
            lease_until: null,
          })
          .eq('user_id', uid)
          .eq('refresh_lease', lease)
          .select('user_id');

        if (
          updated.error ||
          !updated.data?.length
        ) {
          throw new Error('Refresh superseded');
        }
      } catch (error) {
        const revoked =
          error instanceof Error &&
          error.message === 'invalid_grant';

        await client
          .from('spotify_connections')
          .update({
            refresh_lease: null,
            lease_until: null,
            ...(revoked
              ? { reconnect: true }
              : {}),
          })
          .eq('user_id', uid)
          .eq('refresh_lease', lease);

        if (revoked) {
          return json({
            connected: false,
            reconnect: true,
          });
        }

        throw error;
      }
    }

    // =====================================
    // Decrypt access token
    // =====================================

    if (!accessToken) {
      stage = 'token-decryption';

      accessToken = await decrypt(
        key,
        connection.access_encrypted,
        `${uid}:access`
      );
    }

    // =====================================
    // Return connection status
    // =====================================

    if (action === 'status') {
      return json({
        connected: true,
        displayName: connection.display_name,
      });
    }

    // =====================================
    // Search artist images
    // =====================================

    if (action === 'artist-images') {
      stage = 'spotify-artist-images';
      const { names } = body;

      if (
        !Array.isArray(names) ||
        names.length > 3 ||
        !names.every(
          (name: unknown) =>
            typeof name === 'string' &&
            name.trim().length > 0 &&
            name.length <= 200
        )
      ) {
        return json(
          { error: 'Invalid artist names' },
          400
        );
      }

      const results = [];

      for (const rawName of names) {
        const name = rawName.trim();

        const params = new URLSearchParams({
          q: `artist:"${name}"`,
          type: 'artist',
          limit: '5',
        });

        const response = await fetchSpotify(
          `https://api.spotify.com/v1/search?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Cannot search Spotify artist');
        }

        const data = await response.json();

        const normalizedName = name.toLowerCase();

        const matchedArtist = (data.artists?.items || []).find(
          (artist: { name: string }) =>
            artist.name.trim().toLowerCase() === normalizedName
        );
        console.log('藝人名稱：', name);
        console.log('Spotify 回傳曲風：', matchedArtist?.genres);
        if (matchedArtist) {
          results.push({
            id: matchedArtist.id,
            name,
            images: matchedArtist.images || [],
            genres: matchedArtist.genres || [],
          });
        } else {
          results.push({
            id: name,
            name,
            images: [],
            genres: [],
          });
        }
      }

      return json({
        artists: results,
      });
    }

    // =====================================
    // Get top artists
    // =====================================

    if (action === 'top-artists') {
      stage = 'spotify-top-artists';

      const response = await fetchSpotify(
        'https://api.spotify.com/v1/me/top/artists?limit=5&time_range=medium_term',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        return json(
          { error: 'Cannot get top artists' },
          response.status
        );
      }

      const data = await response.json();

      return json({
        artists: data.items,
      });
    }

    // =====================================
    // Get recently played tracks
    // =====================================

    if (action === 'recently-played') {
      stage = 'spotify-recently-played';

      const response = await fetchSpotify(
        'https://api.spotify.com/v1/me/player/recently-played?limit=10',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        return json(
          { error: 'Cannot get recently played' },
          response.status
        );
      }

      const data = await response.json();

      return json({
        tracks: data.items,
      });
    }

    return json({ error: 'Unknown action' }, 400);

  } catch (error) {
    console.error('Spotify function error:', {
      stage,
      name:
        error instanceof Error
          ? error.name
          : 'Unknown',
      message:
        error instanceof Error
          ? error.message
          : 'Unknown error',
    });

    return callback
      ? finish('failed')
      : json(
          { error: 'Spotify connection unavailable' },
          503
        );
  }
});

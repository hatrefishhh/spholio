
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import {
    decrypt,
    encrypt,
    keyFrom,
} from '../spotify-connect/crypto.ts';

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing ${name}`);
  return value;
};

const db = createClient(
  env('SUPABASE_URL'),
  env('SUPABASE_SERVICE_ROLE_KEY'),
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  },
);

const keyPromise = keyFrom(env('SPOTIFY_TOKEN_KEY'));

const fetchWithTimeout = (url: string, init: RequestInit) =>
  fetch(url, {
    ...init,
    signal: AbortSignal.timeout(15000),
  });

async function refreshToken(refreshToken: string) {
  const response = await fetchWithTimeout(
    'https://accounts.spotify.com/api/token',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: env('SPOTIFY_CLIENT_ID'),
      }),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error === 'invalid_grant'
        ? 'invalid_grant'
        : 'spotify_token_refresh_failed',
    );
  }

  if (
    typeof data.access_token !== 'string' ||
    !Number.isFinite(data.expires_in)
  ) {
    throw new Error('Invalid Spotify token response');
  }

  return data;
}

async function getAccessToken(
    connection: any,
    forceRefresh = false,
): Promise<string | null> {
  const key = await keyPromise;
  const uid = connection.user_id;

  if (connection.reconnect) return null;

  if (!forceRefresh &&Date.parse(connection.expires_at) > Date.now() + 60000) {
    return await decrypt(
      key,
      connection.access_encrypted,
      `${uid}:access`,
    );
  }

  // Reuse the existing refresh lease mechanism.
  const lease = crypto.randomUUID();

  const { data: locked, error: lockError } = await db
    .from('spotify_connections')
    .update({
      refresh_lease: lease,
      lease_until: new Date(Date.now() + 60000).toISOString(),
    })
    .eq('user_id', uid)
    .eq('connected_at', connection.connected_at)
    .or(
      `lease_until.is.null,lease_until.lt.${new Date().toISOString()}`,
    )
    .select('user_id');

  if (lockError) throw lockError;
  if (!locked?.length) return null;

  try {
    const refresh = await decrypt(
      key,
      connection.refresh_encrypted,
      `${uid}:refresh`,
    );

    const token = await refreshToken(refresh);

    const updated = await db
      .from('spotify_connections')
      .update({
        access_encrypted: await encrypt(
          key,
          token.access_token,
          `${uid}:access`,
        ),
        refresh_encrypted: token.refresh_token
          ? await encrypt(
              key,
              token.refresh_token,
              `${uid}:refresh`,
            )
          : connection.refresh_encrypted,
        expires_at: new Date(
          Date.now() + token.expires_in * 1000,
        ).toISOString(),
        scope: token.scope ?? connection.scope,
        refresh_lease: null,
        lease_until: null,
      })
      .eq('user_id', uid)
      .eq('refresh_lease', lease)
      .select('user_id');

    if (updated.error || !updated.data?.length) {
      throw new Error('Refresh superseded');
    }

    return token.access_token;
  } catch (error) {
    const revoked =
      error instanceof Error &&
      error.message === 'invalid_grant';

    await db
      .from('spotify_connections')
      .update({
        refresh_lease: null,
        lease_until: null,
        ...(revoked ? { reconnect: true } : {}),
      })
      .eq('user_id', uid)
      .eq('refresh_lease', lease);

    if (revoked) return null;
    throw error;
  }
}

async function pollUser(connection: any) {
  const uid = connection.user_id;

  try {
    const accessToken = await getAccessToken(connection);

    if (!accessToken) {
      return { user_id: uid, status: 'skipped' };
    }

    let currentAccessToken = accessToken;

let response = await fetchWithTimeout(
  'https://api.spotify.com/v1/me/player/currently-playing',
  {
    headers: {
      Authorization: `Bearer ${currentAccessToken}`,
    },
  },
);

// 如果 Spotify 回傳 401，強制刷新 Token，並重試一次。
if (response.status === 401) {
  const refreshedToken = await getAccessToken(connection, true);

  if (!refreshedToken) {
    throw new Error('Token refresh unavailable; reconnect may be required');
  }

  currentAccessToken = refreshedToken;

  response = await fetchWithTimeout(
    'https://api.spotify.com/v1/me/player/currently-playing',
    {
      headers: {
        Authorization: `Bearer ${currentAccessToken}`,
      },
    },
  );
}

    const now = new Date();

    // Spotify returns 204 when nothing is currently playing.
    if (response.status === 204) {
      const { error } = await db
        .from('spotify_listening_state')
        .upsert({
          user_id: uid,
          is_playing: false,
          observed_at: now.toISOString(),
          updated_at: now.toISOString(),
        });

      if (error) throw error;
      return { user_id: uid, status: 'not-playing' };
    }

    if (!response.ok) {
      throw new Error(`Spotify playback status ${response.status}`);
    }

    const playback = await response.json();
    const track = playback.item;

    if (
      !track ||
      track.type !== 'track' ||
      typeof track.id !== 'string'
    ) {
      return { user_id: uid, status: 'no-track' };
    }

    const artistName = Array.isArray(track.artists)
      ? track.artists.map((artist: any) => artist.name).join(', ')
      : '';

    const albumImage = track.album?.images?.[0]?.url ?? null;
    const isPlaying = playback.is_playing === true;
    const progressMs = Number(playback.progress_ms ?? 0);

    const { data: previous, error: previousError } = await db
      .from('spotify_listening_state')
      .select('*')
      .eq('user_id', uid)
      .maybeSingle();

    if (previousError) throw previousError;

    let creditedSeconds = 0;

    if (
      isPlaying &&
      previous?.is_playing === true &&
      previous.track_id === track.id &&
      previous.observed_at &&
      Number.isFinite(Number(previous.progress_ms))
    ) {
      const elapsedSeconds =
        (now.getTime() - Date.parse(previous.observed_at)) / 1000;

      const progressSeconds =
        (progressMs - Number(previous.progress_ms)) / 1000;

      // Only credit short, continuous, plausible intervals.
      // Long gaps and playback jumps are deliberately not counted.
      if (
        elapsedSeconds > 0 &&
        elapsedSeconds <= 90 &&
        progressSeconds > 0 &&
        progressSeconds <= elapsedSeconds + 5
      ) {
        creditedSeconds = Math.min(
          Math.floor(elapsedSeconds),
          Math.floor(progressSeconds),
        );
      }
    }

    if (creditedSeconds > 0 && previous) {
      const { error: insertError } = await db
        .from('spotify_listening_sessions')
        .insert({
          user_id: uid,
          track_id: track.id,
          track_name: track.name ?? 'Unknown track',
          artist_name: artistName,
          album_name: track.album?.name ?? null,
          album_image: albumImage,
          started_at: previous.observed_at,
          ended_at: now.toISOString(),
          listened_seconds: creditedSeconds,
        });

      if (insertError) throw insertError;
    }

    const { error: stateError } = await db
      .from('spotify_listening_state')
      .upsert({
        user_id: uid,
        track_id: track.id,
        track_name: track.name ?? 'Unknown track',
        artist_name: artistName,
        album_name: track.album?.name ?? null,
        album_image: albumImage,
        progress_ms: progressMs,
        is_playing: isPlaying,
        observed_at: now.toISOString(),
        playback_timestamp: playback.timestamp ?? null,
        updated_at: now.toISOString(),
      });

    if (stateError) throw stateError;

    return {
      user_id: uid,
      status: isPlaying ? 'playing' : 'paused',
      credited_seconds: creditedSeconds,
    };
    } catch (error) {
    const message =
        error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
            ? String((error as any).message)
            : String(error);

    console.error('Spotify poll failed:', {
        user_id: uid,
        message,
    });

    return {
        user_id: uid,
        status: 'error',
        error: message,
    };
    }
}

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const secret = env('SPOTIFY_POLL_SECRET');

  if (request.headers.get('x-cron-secret') !== secret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { data: connections, error } = await db
      .from('spotify_connections')
      .select(
        'user_id, access_encrypted, refresh_encrypted, expires_at, connected_at, reconnect, refresh_lease, lease_until, scope',
      )
      .eq('reconnect', false);

    if (error) throw error;

    const results = [];

    // Process accounts sequentially to avoid unnecessary Spotify API bursts.
    for (const connection of connections ?? []) {
      results.push(await pollUser(connection));
    }

    return Response.json({
      success: true,
      checked: results.length,
      results,
    });
  } catch (error) {
    console.error('Listening poll error:', error);

    return Response.json(
      { error: 'Listening poll failed' },
      { status: 500 },
    );
  }
});

import { createClient } from 'npm:@supabase/supabase-js@2.119.2';
import { decrypt, encrypt, hash, keyFrom, random } from './crypto.ts';

const env = (name: string) => { const value = Deno.env.get(name); if (!value) throw new Error(`Missing ${name}`); return value; };
const db = () => createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
const landing = 'https://hatrefishhh.github.io/spholio-connect/';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
const finish = (status: string) => new Response(null, { status: 303, headers: { Location: `${landing}?status=${status}`, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
const fetchSpotify = (url: string, init: RequestInit) => fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
type Tokens = { access_token: string; refresh_token?: string; expires_in: number; scope?: string };
async function tokens(params: URLSearchParams): Promise<Tokens> {
  params.set('client_id', env('SPOTIFY_CLIENT_ID'));
  const response = await fetchSpotify('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error === 'invalid_grant' ? 'invalid_grant' : 'spotify_unavailable');
  if (typeof value.access_token !== 'string' || !Number.isFinite(value.expires_in) || value.expires_in <= 0) throw new Error('Invalid token response');
  return value;
}

Deno.serve(async request => {
  const url = new URL(request.url);
  const callback = url.pathname.endsWith('/spotify-connect/callback');
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  try {
    const client = db();
    const key = await keyFrom(env('SPOTIFY_TOKEN_KEY'));
    const redirect = env('SPOTIFY_REDIRECT_URI');
    if (!redirect.startsWith('https://')) throw new Error('HTTPS callback required');
    if (callback && request.method === 'GET') {
      const state = url.searchParams.get('state');
      if (!state || !/^[A-Za-z0-9_-]{43}$/.test(state)) return finish('invalid');
      const digest = await hash(state);
      const { data, error } = await client.rpc('spotify_consume_request', { p_hash: digest });
      if (error || data?.length !== 1) return finish('invalid');
      // Atomic consume happens before any external request; callback replay cannot exchange again.
      const pending = data[0];
      if (url.searchParams.has('error')) return finish('cancelled');
      const code = url.searchParams.get('code');
      if (!code) return finish('invalid');
      const token = await tokens(new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect,
        code_verifier: await decrypt(key, pending.verifier_encrypted, `${pending.user_id}:verifier`) }));
      if (!token.refresh_token) throw new Error('Missing refresh token');
      const response = await fetchSpotify('https://api.spotify.com/v1/me', { headers: { Authorization: `Bearer ${token.access_token}` } });
      if (!response.ok) throw new Error('Profile unavailable');
      const profile = await response.json();
      if (typeof profile.id !== 'string') throw new Error('Missing Spotify identity');
      const saved = await client.rpc('spotify_finish_request', {
        p_hash: digest, p_spotify_id: profile.id, p_name: profile.display_name || profile.id,
        p_access: await encrypt(key, token.access_token, `${pending.user_id}:access`),
        p_refresh: await encrypt(key, token.refresh_token, `${pending.user_id}:refresh`),
        p_expires: new Date(Date.now() + token.expires_in * 1000).toISOString(), p_scope: token.scope || '',
      });
      if (saved.error) return finish(saved.error.code === '23505' ? 'already-linked' : 'failed');
      return finish('success');
    }
    if (request.method !== 'POST' || callback) return json({ error: 'Method not allowed' }, 405);
    const authorization = request.headers.get('Authorization') || '';
    if (!authorization.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
    const { data: auth, error: authError } = await client.auth.getUser(authorization.slice(7));
    if (authError || !auth.user) return json({ error: 'Unauthorized' }, 401);
    const uid = auth.user.id; // Never accept a user_id from the caller.
    const { action } = await request.json();
    if (action === 'start') {
      const state = random(), verifier = random();
      const { error } = await client.rpc('spotify_start_request', { p_user: uid, p_hash: await hash(state), p_verifier: await encrypt(key, verifier, `${uid}:verifier`) });
      if (error) return json({ error: 'Cannot start; retry in 30 seconds' }, 429);
      const target = new URL('https://accounts.spotify.com/authorize');
      target.search = new URLSearchParams({ client_id: env('SPOTIFY_CLIENT_ID'), response_type: 'code', redirect_uri: redirect,
        state, code_challenge_method: 'S256', code_challenge: await hash(verifier), scope: 'user-read-private', show_dialog: 'true' }).toString();
      return json({ url: target.href });
    }
    if (action !== 'status') return json({ error: 'Unknown action' }, 400);
    const { data: connection, error } = await client.from('spotify_connections').select('*').eq('user_id', uid).maybeSingle();
    if (error) throw error;
    if (!connection) return json({ connected: false });
    if (connection.reconnect) return json({ connected: false, reconnect: true });
    if (Date.parse(connection.expires_at) < Date.now() + 60000) {
      const lease = crypto.randomUUID();
      const { data: locked, error: lockError } = await client.from('spotify_connections')
        .update({ refresh_lease: lease, lease_until: new Date(Date.now() + 60000).toISOString() })
        .eq('user_id', uid).eq('connected_at', connection.connected_at)
        .or(`lease_until.is.null,lease_until.lt.${new Date().toISOString()}`).select('user_id');
      if (lockError) throw lockError;
      if (!locked?.length) return json({ error: 'Refresh in progress; retry' }, 409);
      try {
        const token = await tokens(new URLSearchParams({ grant_type: 'refresh_token', refresh_token: await decrypt(key, connection.refresh_encrypted, `${uid}:refresh`) }));
        const updated = await client.from('spotify_connections').update({
          access_encrypted: await encrypt(key, token.access_token, `${uid}:access`),
          refresh_encrypted: token.refresh_token ? await encrypt(key, token.refresh_token, `${uid}:refresh`) : connection.refresh_encrypted,
          expires_at: new Date(Date.now() + token.expires_in * 1000).toISOString(),
          scope: token.scope ?? connection.scope, refresh_lease: null, lease_until: null,
        }).eq('user_id', uid).eq('refresh_lease', lease).select('user_id');
        if (updated.error || !updated.data?.length) throw new Error('Refresh superseded');
      } catch (error) {
        const revoked = error instanceof Error && error.message === 'invalid_grant';
        await client.from('spotify_connections').update({ refresh_lease: null, lease_until: null, ...(revoked ? { reconnect: true } : {}) }).eq('user_id', uid).eq('refresh_lease', lease);
        if (revoked) return json({ connected: false, reconnect: true });
        throw error;
      }
    }
    return json({ connected: true, displayName: connection.display_name });
  } catch {
    // Do not log URLs, authorization codes, JWTs, tokens, or provider response bodies.
    return callback ? finish('failed') : json({ error: 'Spotify connection unavailable' }, 503);
  }
});

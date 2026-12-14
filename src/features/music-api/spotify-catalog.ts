import { useEffect, useState } from 'react';

import type { DailySong } from '@/features/daily-spholio/types';
import { supabase } from '../../../lib/supabase';
import { getAllAlbums, type MusicAlbum } from './music-service';

// Spotify search goes through the `spotify-connect` edge function, which uses
// the app's own Spotify token (Client Credentials): it works for everyone signed
// in, whether or not they connected Spotify. If the function answers
// `connected: false` (an older deployment), the screens fall back to the
// sample lists.

type CatalogResult<T> =
  | { ok: true; items: T[] }
  | { ok: false; reason: 'not-connected' | 'error'; message: string };

async function callCatalog<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('spotify-connect', { body });

  if (error) {
    const context = (error as { context?: Response }).context;
    let detail = error.message;

    if (context) {
      try {
        const payload = await context.clone().json();
        detail = payload.error || payload.message || detail;
      } catch {
        detail = `${detail} (HTTP ${context.status})`;
      }
    }

    throw new Error(detail);
  }

  return data as T;
}

async function search<T>(action: 'search-tracks' | 'search-albums', query: string): Promise<CatalogResult<T>> {
  try {
    const data = await callCatalog<{ items?: T[]; connected?: boolean }>({ action, query });

    if (data.connected === false) {
      return {
        ok: false,
        reason: 'not-connected',
        message: 'Connect Spotify on your Profile to search Spotify.',
      };
    }

    return { ok: true, items: data.items ?? [] };
  } catch (error) {
    return {
      ok: false,
      reason: 'error',
      message: (error as Error).message || 'Spotify search is unavailable right now.',
    };
  }
}

export const searchSpotifyTracks = (query: string) => search<DailySong>('search-tracks', query);
export const searchSpotifyAlbums = (query: string) => search<MusicAlbum>('search-albums', query);

// ------------------------------------------------------------
// Debounced search hook
// ------------------------------------------------------------
type SearchState<T> = {
  results: T[];
  loading: boolean;
  // Set when Spotify could not be used; the screen shows sample results instead.
  fallbackReason: string | null;
};

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 450;

export function useSpotifySearch<T>(
  kind: 'track' | 'album',
  query: string
): SearchState<T> & { searching: boolean } {
  const [state, setState] = useState<SearchState<T> & { forQuery: string }>({
    results: [],
    loading: false,
    fallbackReason: null,
    forQuery: '',
  });

  const trimmed = query.trim();
  const searching = trimmed.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!searching) return;

    let active = true;

    const timer = setTimeout(async () => {
      setState((current) => ({ ...current, loading: true }));

      const result =
        kind === 'track'
          ? await searchSpotifyTracks(trimmed)
          : await searchSpotifyAlbums(trimmed);

      if (!active) return;

      if (result.ok) {
        if (kind === 'album') {
          (result.items as MusicAlbum[]).forEach(rememberAlbum);
        }
        setState({ results: result.items as T[], loading: false, fallbackReason: null, forQuery: trimmed });
      } else {
        setState({ results: [], loading: false, fallbackReason: result.message, forQuery: trimmed });
      }
    }, DEBOUNCE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [kind, trimmed, searching]);

  if (!searching) {
    return { results: [], loading: false, fallbackReason: null, searching };
  }

  // Until the debounced request for this exact query finishes, show loading.
  const stale = state.forQuery !== trimmed;

  return {
    results: stale ? [] : state.results,
    loading: stale || state.loading,
    fallbackReason: stale ? null : state.fallbackReason,
    searching,
  };
}

// ------------------------------------------------------------
// Album lookup by id (sample albums or Spotify albums)
// ------------------------------------------------------------
const albumCache = new Map<string, MusicAlbum>();
const albumRequests = new Map<string, Promise<MusicAlbum | null>>();

const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;

export function rememberAlbum(album: MusicAlbum) {
  albumCache.set(album.id, album);
}

export function findKnownAlbum(id: string): MusicAlbum | undefined {
  return albumCache.get(id) ?? getAllAlbums().find((album) => album.id === id);
}

function fetchAlbum(id: string): Promise<MusicAlbum | null> {
  const pending = albumRequests.get(id);
  if (pending) return pending;

  const request = callCatalog<{ album?: MusicAlbum; connected?: boolean }>({ action: 'album', id })
    .then((data) => {
      if (data.album) {
        rememberAlbum(data.album);
        return data.album;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      albumRequests.delete(id);
    });

  albumRequests.set(id, request);
  return request;
}

// Returns the albums it knows for these ids and fetches Spotify albums it doesn't.
export function useAlbumLookup(ids: string[]) {
  const [, setVersion] = useState(0);
  const key = Array.from(new Set(ids)).sort().join(',');

  useEffect(() => {
    let active = true;
    const missing = key
      .split(',')
      .filter((id) => id && SPOTIFY_ID.test(id) && !findKnownAlbum(id));

    if (missing.length === 0) return;

    Promise.all(missing.map(fetchAlbum)).then(() => {
      if (active) setVersion((version) => version + 1);
    });

    return () => {
      active = false;
    };
  }, [key]);

  return findKnownAlbum;
}

import { useEffect, useState } from 'react';

import { cachedGenres, fetchGenres } from '@/features/music-api/artist-genres';
import { lookupArtists, splitArtists, type ArtistInfo } from '@/features/music-api/spotify-artists';
import { supabase } from '../../../lib/supabase';
import { ROOMS, roomsForArtist, type RoomId } from './rooms/catalog';

// Listening time per GenreRoom room, from the sessions that the
// spotify-listening-poll function saves. Each artist's genres (MusicBrainz
// tags, plus the hand-written ARTIST_ROOMS) decide which rooms their listening
// time counts toward (see rooms/catalog.ts).

// Only the most-played artists are classified; the rest add too little time to matter.
const CLASSIFIED_ARTISTS = 30;
const TOP_ARTISTS = 5;
// While the screen is open, load again this often: the poll function adds
// sessions about once a minute.
const REFRESH_MS = 60 * 1000;

type ArtistTotal = { name: string; seconds: number };

export type RoomArtist = { name: string; seconds: number; image: string | null };

export type RoomListening = {
  seconds: number;
  unlocked: boolean;
  topArtists: RoomArtist[];
};

type State = {
  /** true until the first count is ready, so lock states are not guessed */
  loading: boolean;
  /** while new artists' genres are being looked up: how far along */
  sorting: { done: number; total: number } | null;
  rooms: Record<RoomId, RoomListening>;
};

const emptyRooms = () => {
  const rooms = {} as Record<RoomId, RoomListening>;
  for (const room of ROOMS) rooms[room.id] = { seconds: 0, unlocked: false, topArtists: [] };
  return rooms;
};

// Genres known so far: MusicBrainz tags (if looked up) and anything Spotify still gives.
const genresOf = (artist: ArtistTotal, spotify: Map<string, ArtistInfo>) => [
  ...(cachedGenres(artist.name) ?? []),
  ...(spotify.get(artist.name.toLowerCase())?.genres ?? []),
];

function countRooms(artists: ArtistTotal[], spotify: Map<string, ArtistInfo>) {
  const rooms = emptyRooms();
  const members: Record<RoomId, RoomArtist[]> = { band: [], kpop: [], jpop: [] };

  for (const artist of artists) {
    for (const roomId of roomsForArtist(artist.name, genresOf(artist, spotify))) {
      rooms[roomId].seconds += artist.seconds;
      members[roomId].push({
        name: artist.name,
        seconds: artist.seconds,
        image: spotify.get(artist.name.toLowerCase())?.images[0]?.url ?? null,
      });
    }
  }

  for (const room of ROOMS) {
    rooms[room.id].unlocked = rooms[room.id].seconds >= room.unlockSeconds;
    // `artists` is sorted by time, so each room's members already are.
    rooms[room.id].topArtists = members[room.id].slice(0, TOP_ARTISTS);
  }
  return rooms;
}

// The last per-artist report printed (dev builds only), so a refresh that
// changes nothing prints nothing.
let lastReport = '';

function reportClassification(artists: ArtistTotal[], spotify: Map<string, ArtistInfo>) {
  if (!__DEV__) return;

  const lines = artists.map((artist) => {
    const tags = cachedGenres(artist.name);
    const rooms = roomsForArtist(artist.name, genresOf(artist, spotify)).join(', ') || '-';
    const genres = tags === undefined ? '(not looked up yet)' : JSON.stringify(tags);
    return `${(artist.seconds / 60).toFixed(1)} min | ${artist.name} | genres ${genres} | rooms ${rooms}`;
  });
  const report = lines.length > 0 ? lines.join('\n') : '(no listening sessions for this account)';

  if (report === lastReport) return;
  lastReport = report;
  console.log(`[GenreRoom] listening per artist:\n${report}`);
}

export function useRoomListening(enabled: boolean): State {
  const [state, setState] = useState<State>({ loading: true, sorting: null, rooms: emptyRooms() });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let running = false;

    const load = async () => {
      // A load can last a while (genre lookups are slow): refreshes skip until it ends.
      if (running) return;
      running = true;

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const userId = session?.user.id;

        if (!userId) {
          if (!cancelled) setState({ loading: false, sorting: null, rooms: emptyRooms() });
          return;
        }

        // Total listening time per artist (a query returns at most 1000 rows, so page through).
        const totals = new Map<string, ArtistTotal>();
        const pageSize = 1000;

        for (let from = 0; ; from += pageSize) {
          const { data, error } = await supabase
            .from('spotify_listening_sessions')
            .select('artist_name, listened_seconds')
            .eq('user_id', userId)
            .order('started_at', { ascending: true })
            .range(from, from + pageSize - 1);

          if (error) throw error;

          for (const row of data ?? []) {
            const seconds = Math.max(0, Number(row.listened_seconds) || 0);

            for (const name of splitArtists(row.artist_name)) {
              const key = name.toLowerCase();
              const entry = totals.get(key) ?? { name, seconds: 0 };
              entry.seconds += seconds;
              totals.set(key, entry);
            }
          }

          if ((data ?? []).length < pageSize) break;
        }

        const artists = Array.from(totals.values())
          .sort((a, b) => b.seconds - a.seconds)
          .slice(0, CLASSIFIED_ARTISTS);

        // Spotify photos for the stats panel (cached on the device).
        const spotify = await lookupArtists(artists.map((artist) => artist.name));
        if (cancelled) return;

        // Count with the genres already known, then look up the new artists one
        // by one (most played first) and count again after each.
        const missing = artists.filter((artist) => cachedGenres(artist.name) === undefined);
        setState({
          loading: false,
          sorting: missing.length > 0 ? { done: 0, total: missing.length } : null,
          rooms: countRooms(artists, spotify),
        });

        if (missing.length > 0) {
          await fetchGenres(
            missing.map((artist) => artist.name),
            (done) => {
              if (!cancelled) {
                setState({
                  loading: false,
                  sorting: { done, total: missing.length },
                  rooms: countRooms(artists, spotify),
                });
              }
            },
            () => cancelled
          );
          if (!cancelled) setState({ loading: false, sorting: null, rooms: countRooms(artists, spotify) });
        }

        reportClassification(artists, spotify);
      } catch (error) {
        console.error('Failed to load room listening time:', error);
        if (!cancelled) setState((current) => ({ ...current, loading: false, sorting: null }));
      } finally {
        running = false;
      }
    };

    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [enabled]);

  return state;
}

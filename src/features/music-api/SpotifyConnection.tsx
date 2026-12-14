import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { coverTint, COVER_ICON, type Palette } from '@/theme/social-theme';
import { supabase } from '../../../lib/supabase';
import { lookupArtists, splitArtists } from './spotify-artists';

type Status = {
  connected: boolean;
  displayName?: string;
  reconnect?: boolean;
};

type Artist = {
  id: string;
  name: string;
  images?: { url: string }[];
  genres?: string[];
};

type RecentTrack = {
  played_at: string;
  track: {
    id: string;
    name: string;
    artists: { name: string }[];
    album: {
      name: string;
      images?: { url: string }[];
    };
  };
};

type ListeningSession = {
  track_id: string | null;
  track_name: string | null;
  artist_name: string | null;
  album_name: string | null;
  album_image: string | null;
  listened_seconds: number;
  started_at: string;
};

// What the Fav Artist and Played today lists show.
type ArtistRow = { key: string; title: string; image: string | null };
type PlayRow = { key: string; title: string; sub: string; at: string; image: string | null };

type FavoriteAlbum = {
  name: string;
  artist: string;
  image: string | null;
  seconds: number;
};

type FavoriteSong = {
  id: string;
  name: string;
  artist: string;
  image: string | null;
  seconds: number;
};

type Tab = 'artist' | 'album' | 'song' | 'today';

const TABS: { key: Tab; label: string }[] = [
  { key: 'artist', label: 'Fav Artist' },
  { key: 'album', label: 'Fav Album' },
  { key: 'song', label: 'Fav Song' },
  { key: 'today', label: 'Played today' },
];

const TOP_COUNT = 5;

function formatWeekTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

function getWeekStart() {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? 6 : day - 1;

  const monday = new Date(now);
  monday.setDate(now.getDate() - diff);
  monday.setHours(0, 0, 0, 0);

  return monday;
}

function isToday(dateString: string) {
  const date = new Date(dateString);
  const today = new Date();

  return (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  );
}

function formatPlayedAt(dateString: string) {
  const date = new Date(dateString);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// ------------------------------------------------------------
// Data: Spotify status and the listening sessions that the
// spotify-listening-poll function saves in Supabase.
// Fav Artist and Played today come from those sessions (last 7 days);
// until a user has any, they fall back to Spotify's own top artists
// and recently played tracks.
// ------------------------------------------------------------
export function useSpotifyProfile(userId: string) {
  const [status, setStatus] = useState<Status | null>(null);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [tracks, setTracks] = useState<RecentTrack[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const [sessionArtists, setSessionArtists] = useState<ArtistRow[]>([]);
  const [sessionToday, setSessionToday] = useState<PlayRow[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);

  const [favoriteAlbums, setFavoriteAlbums] = useState<FavoriteAlbum[]>([]);
  const [favoriteSongs, setFavoriteSongs] = useState<FavoriteSong[]>([]);
  const [favoriteLoading, setFavoriteLoading] = useState(true);

  const [weeklySeconds, setWeeklySeconds] = useState(0);
  const [weeklyLoading, setWeeklyLoading] = useState(true);

  const alive = useRef(true);
  const starting = useRef(false);
  const sequence = useRef(0);

  const invoke = useCallback(async <T,>(action: string): Promise<T> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user.id !== userId) {
      throw new Error('Please sign in to Spholio again.');
    }

    const { data, error } = await supabase.functions.invoke('spotify-connect', {
      body: { action },
    });

    if (error) {
      const context = (error as { context?: Response }).context;
      let detail = error.message;

      if (context) {
        try {
          const body = await context.clone().json();
          detail = body.error || body.message || detail;
        } catch {
          detail = `${detail} (HTTP ${context.status})`;
        }
      }

      throw new Error(detail);
    }

    return data as T;
  }, [userId]);

  const refresh = useCallback(async () => {
    const request = ++sequence.current;

    try {
      const data = await invoke<Status>('status');

      if (!alive.current || request !== sequence.current) return;

      setStatus(data);
      setMessage('');

      if (!data.connected) {
        setArtists([]);
        setTracks([]);
        return;
      }

      setLoadingData(true);

      const [artistData, trackData] = await Promise.all([
        invoke<{ artists: Artist[] }>('top-artists'),
        invoke<{ tracks: RecentTrack[] }>('recently-played'),
      ]);

      if (!alive.current || request !== sequence.current) return;

      setArtists((artistData.artists || []).slice(0, TOP_COUNT));
      setTracks((trackData.tracks || []).slice(0, 10));
    } catch (error) {
      if (alive.current && request === sequence.current) {
        setMessage((error as Error).message || 'Unable to load your Spotify data.');
      }
    } finally {
      if (alive.current && request === sequence.current) {
        setLoadingData(false);
      }
    }
  }, [invoke]);

  // Listening time for this week (Monday to Sunday)
  const loadWeeklyStats = useCallback(async () => {
    try {
      const weekStart = getWeekStart();
      const nextWeekStart = new Date(weekStart);
      nextWeekStart.setDate(nextWeekStart.getDate() + 7);

      const { data, error } = await supabase
        .from('spotify_listening_sessions')
        .select('listened_seconds')
        .eq('user_id', userId)
        .gte('started_at', weekStart.toISOString())
        .lt('started_at', nextWeekStart.toISOString());

      if (error) throw error;

      const totalSeconds = (data ?? []).reduce(
        (total, item) => total + Math.max(0, Number(item.listened_seconds) || 0),
        0
      );

      if (alive.current) {
        setWeeklySeconds(totalSeconds);
      }
    } catch (error) {
      console.error('Failed to load this week\'s listening time:', error);
    } finally {
      if (alive.current) {
        setWeeklyLoading(false);
      }
    }
  }, [userId]);

  const loadFavoriteStats = useCallback(async () => {
    try {
      const albumMap = new Map<string, FavoriteAlbum>();
      const songMap = new Map<string, FavoriteSong>();

      const pageSize = 1000;
      let from = 0;

      while (true) {
        const { data, error } = await supabase
          .from('spotify_listening_sessions')
          .select('track_id, track_name, artist_name, album_name, album_image, listened_seconds, started_at')
          .eq('user_id', userId)
          .order('started_at', { ascending: false })
          .range(from, from + pageSize - 1);

        if (error) throw error;

        const rows = (data ?? []) as ListeningSession[];

        for (const item of rows) {
          const seconds = Math.max(0, Number(item.listened_seconds) || 0);

          if (seconds <= 0) continue;

          if (item.album_name?.trim()) {
            const albumKey = [
              item.album_name.trim().toLowerCase(),
              (item.artist_name || '').trim().toLowerCase(),
            ].join('|');

            const currentAlbum = albumMap.get(albumKey);

            if (currentAlbum) {
              currentAlbum.seconds += seconds;

              if (!currentAlbum.image && item.album_image) {
                currentAlbum.image = item.album_image;
              }
            } else {
              albumMap.set(albumKey, {
                name: item.album_name,
                artist: item.artist_name || 'Unknown artist',
                image: item.album_image,
                seconds,
              });
            }
          }

          if (item.track_name?.trim()) {
            const songKey = item.track_id || `${item.track_name}-${item.artist_name}`;
            const currentSong = songMap.get(songKey);

            if (currentSong) {
              currentSong.seconds += seconds;

              if (!currentSong.image && item.album_image) {
                currentSong.image = item.album_image;
              }
            } else {
              songMap.set(songKey, {
                id: songKey,
                name: item.track_name,
                artist: item.artist_name || 'Unknown artist',
                image: item.album_image,
                seconds,
              });
            }
          }
        }

        if (rows.length < pageSize) break;
        from += pageSize;
      }

      const albums = Array.from(albumMap.values())
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, TOP_COUNT);

      const songs = Array.from(songMap.values())
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, TOP_COUNT);

      if (alive.current) {
        setFavoriteAlbums(albums);
        setFavoriteSongs(songs);
      }
    } catch (error) {
      console.error('Failed to load favourite songs and albums:', error);
    } finally {
      if (alive.current) setFavoriteLoading(false);
    }
  }, [userId]);

  // Last 7 days of sessions: most-played artists and the songs played today.
  const loadRecentStats = useCallback(async () => {
    try {
      const since = new Date();
      since.setDate(since.getDate() - 7);

      const pageSize = 1000;
      const rows: ListeningSession[] = [];

      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from('spotify_listening_sessions')
          .select('track_id, track_name, artist_name, album_name, album_image, listened_seconds, started_at')
          .eq('user_id', userId)
          .gte('started_at', since.toISOString())
          .order('started_at', { ascending: false })
          .range(from, from + pageSize - 1);

        if (error) throw error;

        const page = (data ?? []) as ListeningSession[];
        rows.push(...page);
        if (page.length < pageSize) break;
      }

      const totals = new Map<string, { name: string; seconds: number }>();

      for (const row of rows) {
        const seconds = Math.max(0, Number(row.listened_seconds) || 0);

        for (const name of splitArtists(row.artist_name)) {
          const key = name.toLowerCase();
          const entry = totals.get(key) ?? { name, seconds: 0 };
          entry.seconds += seconds;
          totals.set(key, entry);
        }
      }

      const top = Array.from(totals.values())
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, TOP_COUNT);

      // The poller writes a row for every minute of a song: list each song once, newest first.
      const seen = new Set<string>();
      const today: PlayRow[] = [];

      for (const row of rows) {
        if (!row.track_name || !isToday(row.started_at)) continue;

        const key = row.track_id || `${row.track_name}-${row.artist_name}`;
        if (seen.has(key)) continue;

        seen.add(key);
        today.push({
          key,
          title: row.track_name,
          sub: row.artist_name || 'Unknown artist',
          at: formatPlayedAt(row.started_at),
          image: row.album_image,
        });
      }

      if (!alive.current) return;

      const toRows = (photos?: Map<string, { images: { url: string }[] }>) =>
        top.map((artist) => ({
          key: artist.name.toLowerCase(),
          title: artist.name,
          image: photos?.get(artist.name.toLowerCase())?.images[0]?.url ?? null,
        }));

      setSessionToday(today.slice(0, 10));
      setSessionArtists(toRows());
      setRecentLoading(false);

      // Artist photos come from Spotify (cached after the first lookup).
      if (top.length > 0) {
        const photos = await lookupArtists(top.map((artist) => artist.name));
        if (alive.current) setSessionArtists(toRows(photos));
      }
    } catch (error) {
      console.error('Failed to load recent listening:', error);
    } finally {
      if (alive.current) setRecentLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    alive.current = true;

    const loadAll = () => {
      void refresh();
      void loadWeeklyStats();
      void loadFavoriteStats();
      void loadRecentStats();
    };

    // Start loading after the first paint.
    const first = setTimeout(loadAll, 0);

    const timer = setInterval(() => {
      void loadWeeklyStats();
      void loadFavoriteStats();
      void loadRecentStats();
    }, 60_000);

    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') loadAll();
    });

    return () => {
      alive.current = false;
      clearTimeout(first);
      listener.remove();
      clearInterval(timer);
    };
  }, [refresh, loadWeeklyStats, loadFavoriteStats, loadRecentStats]);

  const connect = useCallback(async () => {
    if (starting.current) return;

    starting.current = true;
    setBusy(true);
    setMessage('');

    try {
      const { url } = await invoke<{ url: string }>('start');
      const target = new URL(url);

      if (target.origin !== 'https://accounts.spotify.com' || target.pathname !== '/authorize') {
        throw new Error('The authorization link is not valid.');
      }

      await Linking.openURL(url);

      if (alive.current) {
        setMessage('After you approve access, come back to Spholio to update your data.');
      }
    } catch (error) {
      if (alive.current) {
        setMessage((error as Error).message);
      }
    } finally {
      starting.current = false;

      if (alive.current) {
        setBusy(false);
      }
    }
  }, [invoke]);

  const artistRows: ArtistRow[] =
    sessionArtists.length > 0
      ? sessionArtists
      : artists.map((artist) => ({
          key: artist.id,
          title: artist.name,
          image: artist.images?.[0]?.url ?? null,
        }));

  const todayRows: PlayRow[] =
    sessionToday.length > 0
      ? sessionToday
      : tracks
          .filter((item) => isToday(item.played_at))
          .map((item, index) => ({
            key: `${item.track.id}-${item.played_at}-${index}`,
            title: item.track.name,
            sub: item.track.artists.map((artist) => artist.name).join(', '),
            at: formatPlayedAt(item.played_at),
            image: item.track.album.images?.[0]?.url ?? null,
          }));

  return {
    status,
    artistRows,
    todayRows,
    message,
    busy,
    loadingData: loadingData || recentLoading,
    favoriteAlbums,
    favoriteSongs,
    favoriteLoading,
    weeklySeconds,
    weeklyLoading,
    connect,
  };
}

export type SpotifyProfile = ReturnType<typeof useSpotifyProfile>;

// ------------------------------------------------------------
// Connect button and linked-account line (inside the profile card)
// ------------------------------------------------------------
export function SpotifyConnectArea({
  spotify,
  colors,
}: {
  spotify: SpotifyProfile;
  colors: Palette;
}) {
  const { status, busy, message, connect } = spotify;

  const statusText =
    status === null
      ? 'Checking Spotify…'
      : status.reconnect
        ? 'Authorization expired. Please reconnect.'
        : status.connected
          ? `Current linked account: ${status.displayName || 'Spotify'}`
          : 'Spotify is not connected yet.';

  return (
    <View style={styles.connectionArea}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={connect}
        style={[styles.connectButton, { backgroundColor: colors.spotify }, busy && { opacity: 0.6 }]}
      >
        <Text style={[styles.connectButtonText, { color: colors.onSpotify }]}>
          {busy ? 'Opening…' : status?.connected ? 'Reconnect Spotify' : 'Connect Spotify'}
        </Text>
      </TouchableOpacity>

      <Text style={[styles.connectionStatus, { color: colors.caption }]}>{statusText}</Text>

      {!!message && (
        <Text style={[styles.message, { color: colors.caption }]}>{message}</Text>
      )}
    </View>
  );
}

// ------------------------------------------------------------
// Weekly listening card + Fav Artist / Fav Album / Fav Song /
// Played today pills with one shared list
// ------------------------------------------------------------
type Row = {
  key: string;
  title: string;
  sub?: string;
  at?: string;
  image?: string | null;
};

export function ListeningDashboard({
  spotify,
  colors,
}: {
  spotify: SpotifyProfile;
  colors: Palette;
}) {
  const [tab, setTab] = useState<Tab>('artist');
  const {
    status,
    artistRows,
    todayRows,
    loadingData,
    favoriteAlbums,
    favoriteSongs,
    favoriteLoading,
    weeklySeconds,
    weeklyLoading,
  } = spotify;

  const rows: Row[] = useMemo(() => {
    switch (tab) {
      case 'artist':
        return artistRows;
      case 'album':
        return favoriteAlbums.map((album) => ({
          key: `${album.name}|${album.artist}`,
          title: album.name,
          sub: album.artist,
          image: album.image,
        }));
      case 'song':
        return favoriteSongs.map((song) => ({
          key: song.id,
          title: song.name,
          sub: song.artist,
          image: song.image,
        }));
      case 'today':
        return todayRows;
    }
  }, [tab, artistRows, favoriteAlbums, favoriteSongs, todayRows]);

  if (!status?.connected) return null;

  const loading = tab === 'album' || tab === 'song' ? favoriteLoading : loadingData;
  const emptyText = {
    artist: 'No artists yet.',
    album: 'Your favourite albums show up after a few listens.',
    song: 'Your favourite songs show up after a few listens.',
    today: 'Nothing played today yet.',
  }[tab];

  return (
    <View style={styles.dashboard}>
      <View
        style={[styles.weeklyCard, { backgroundColor: colors.card }]}
      >
        <Text style={[styles.weeklyTitle, { color: colors.text }]}>listening time of the week𑣲⋆</Text>
        <Text style={[styles.weeklyTime, { color: colors.accent }]}>
          {weeklyLoading ? '…' : formatWeekTime(weeklySeconds)}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.pillScroller}
        contentContainerStyle={styles.pillRow}
        accessibilityRole="tablist"
      >
        {TABS.map((item) => {
          const selected = item.key === tab;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setTab(item.key)}
              style={[styles.pill, { backgroundColor: selected ? colors.text : colors.card }]}
            >
              <Text style={[styles.pillText, { color: selected ? colors.background : colors.text }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.list}>
        {loading && rows.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.caption }]}>Loading…</Text>
        ) : rows.length === 0 ? (
          <Text style={[styles.emptyText, { color: colors.caption }]}>{emptyText}</Text>
        ) : (
          rows.map((row, index) => (
            <View key={row.key} style={styles.row}>
              {tab !== 'today' && (
                <Text style={[styles.rank, { color: colors.caption }]}>{index + 1}</Text>
              )}

              {row.image ? (
                <Image
                  source={{ uri: row.image }}
                  style={[styles.tile, tab === 'artist' && styles.roundTile]}
                />
              ) : (
                <View
                  style={[
                    styles.tile,
                    tab === 'artist' && styles.roundTile,
                    styles.tilePlaceholder,
                    { backgroundColor: coverTint(row.key) },
                  ]}
                >
                  <Ionicons
                    name={tab === 'artist' ? 'person' : 'musical-notes'}
                    size={18}
                    color={COVER_ICON}
                  />
                </View>
              )}

              <View style={styles.rowInfo}>
                <Text style={[styles.rowTitle, { color: colors.text }]} numberOfLines={1}>
                  {row.title}
                </Text>
                {!!row.sub && (
                  <Text style={[styles.rowSub, { color: colors.caption }]} numberOfLines={1}>
                    {row.sub}
                  </Text>
                )}
              </View>

              {!!row.at && (
                <Text style={[styles.playedTime, { color: colors.caption }]}>{row.at}</Text>
              )}
            </View>
          ))
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  connectionArea: {
    alignItems: 'center',
    gap: 10,
  },
  connectButton: {
    minHeight: 46,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  connectButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  connectionStatus: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  message: {
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
  dashboard: {
    width: '100%',
  },
  weeklyCard: {
    marginTop: 18,
    padding: 18,
    borderRadius: 6,
  },
  weeklyTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  weeklyTime: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: '700',
    letterSpacing: -1,
    marginTop: 8,
  },
  pillScroller: {
    marginTop: 24,
    marginHorizontal: -22,
  },
  pillRow: {
    gap: 6,
    paddingHorizontal: 22,
  },
  pill: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  list: {
    marginTop: 16,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
  },
  rank: {
    width: 16,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
  },
  tile: {
    width: 50,
    height: 50,
    borderRadius: 6,
  },
  roundTile: {
    borderRadius: 25,
  },
  tilePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  playedTime: {
    fontSize: 12,
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 18,
  },
});


import * as Linking from 'expo-linking';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../../../lib/supabase';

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
};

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

function formatListeningTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) return `${hours} 小時 ${minutes} 分`;
  if (minutes > 0) return `${minutes} 分鐘`;
  return `${seconds} 秒`;
}

function getWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diff = day === 0 ? 6 : day - 1;

  const monday = new Date(now);
  monday.setDate(now.getDate() - diff);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const format = (date: Date) =>
    `${date.getMonth() + 1}/${date.getDate()}`;

  return `${format(monday)} - ${format(sunday)}`;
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

export function SpotifyConnection({
  userId,
  textColor,
}: {
  userId: string;
  textColor: string;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [tracks, setTracks] = useState<RecentTrack[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const [favoriteAlbum, setFavoriteAlbum] =
    useState<FavoriteAlbum | null>(null);
  const [favoriteSongs, setFavoriteSongs] =
    useState<FavoriteSong[]>([]);
  const [favoriteLoading, setFavoriteLoading] = useState(true);

  // 恢復本週聆聽時間
  const [weeklySeconds, setWeeklySeconds] = useState(0);
  const [weeklyLoading, setWeeklyLoading] = useState(true);

  const alive = useRef(true);
  const starting = useRef(false);
  const sequence = useRef(0);

  const secondaryColor = `${textColor}99`;
  const weekRange = getWeekRange();

  const currentDate = new Date().toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
  });

  const invoke = useCallback(async <T,>(
    action: string
  ): Promise<T> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user.id !== userId) {
      throw new Error('請重新登入 Spholio。');
    }

    const { data, error } =
      await supabase.functions.invoke('spotify-connect', {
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
          detail = `${detail}（HTTP ${context.status}）`;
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

      setArtists((artistData.artists || []).slice(0, 3));
      setTracks((trackData.tracks || []).slice(0, 10));
    } catch (error) {
      if (alive.current && request === sequence.current) {
        setMessage(
          (error as Error).message || '讀取 Spotify 資料失敗。'
        );
      }
    } finally {
      if (alive.current && request === sequence.current) {
        setLoadingData(false);
      }
    }
  }, [invoke]);

  // 本週聆聽時間統計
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
        (total, item) =>
          total + Math.max(0, Number(item.listened_seconds) || 0),
        0
      );

      if (alive.current) {
        setWeeklySeconds(totalSeconds);
      }
    } catch (error) {
      console.error('讀取本週聆聽時間失敗：', error);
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
          .select(
            'track_id, track_name, artist_name, album_name, album_image, listened_seconds'
          )
          .eq('user_id', userId)
          .order('started_at', { ascending: false })
          .range(from, from + pageSize - 1);

        if (error) throw error;

        const rows = (data ?? []) as ListeningSession[];

        for (const item of rows) {
          const seconds = Math.max(
            0,
            Number(item.listened_seconds) || 0
          );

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
                artist: item.artist_name || '未知藝人',
                image: item.album_image,
                seconds,
              });
            }
          }

          if (item.track_name?.trim()) {
            const songKey =
              item.track_id ||
              `${item.track_name}-${item.artist_name}`;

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
                artist: item.artist_name || '未知藝人',
                image: item.album_image,
                seconds,
              });
            }
          }
        }

        if (rows.length < pageSize) break;
        from += pageSize;
      }

      const albums = Array.from(albumMap.values()).sort(
        (a, b) => b.seconds - a.seconds
      );

      const songs = Array.from(songMap.values())
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, 5);

      if (alive.current) {
        setFavoriteAlbum(albums[0] ?? null);
        setFavoriteSongs(songs);
      }
    } catch (error) {
      console.error('讀取喜歡的歌曲與專輯失敗：', error);
    } finally {
      if (alive.current) setFavoriteLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    alive.current = true;

    void refresh();
    void loadWeeklyStats();
    void loadFavoriteStats();

    const timer = setInterval(() => {
      void loadWeeklyStats();
      void loadFavoriteStats();
    }, 60_000);

    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void refresh();
        void loadWeeklyStats();
        void loadFavoriteStats();
      }
    });

    return () => {
      alive.current = false;
      listener.remove();
      clearInterval(timer);
    };
  }, [refresh, loadWeeklyStats, loadFavoriteStats]);

  async function connect() {
    if (starting.current) return;

    starting.current = true;
    setBusy(true);
    setMessage('');

    try {
      const { url } = await invoke<{ url: string }>('start');
      const target = new URL(url);

      if (
        target.origin !== 'https://accounts.spotify.com' ||
        target.pathname !== '/authorize'
      ) {
        throw new Error('授權網址無效。');
      }

      await Linking.openURL(url);

      if (alive.current) {
        setMessage('授權完成後，返回 Spholio 即可更新資料。');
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
  }

  const todayTracks = tracks.filter(item => isToday(item.played_at));

  return (
    <View style={styles.container}>
      {/* Spotify connection */}
      <View style={styles.connectionArea}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={connect}
          style={[styles.connectButton, busy && { opacity: 0.6 }]}
        >
          <Text style={styles.connectButtonText}>
            {busy
              ? '正在開啟…'
              : status?.connected
                ? '重新連結 Spotify'
                : '連結 Spotify 帳號'}
          </Text>
        </TouchableOpacity>

        <Text style={[styles.connectionStatus, { color: secondaryColor }]}>
          {status === null
            ? '尚未取得連結狀態'
            : status.reconnect
              ? '授權已失效，請重新連結'
              : status.connected
                ? `已連結：${status.displayName || 'Spotify'}`
                : '尚未連結 Spotify'}
        </Text>

        {!!message && (
          <Text style={[styles.message, { color: textColor }]}>
            {message}
          </Text>
        )}

        <TouchableOpacity
          accessibilityRole="button"
          onPress={refresh}
          style={styles.refreshButton}
        >
          <Text style={[styles.refreshText, { color: textColor }]}>
            ↻ 更新 Spotify 資料
          </Text>
        </TouchableOpacity>
      </View>

      {status?.connected && (
        <View style={styles.dashboard}>
          {loadingData && (
            <Text style={[styles.loadingText, { color: secondaryColor }]}>
              載入中…
            </Text>
          )}

          {/* 本週聆聽時間：保留原本區塊 */}
          <View style={styles.weeklyCard}>
            <Text style={[styles.weeklyTitle, { color: textColor }]}>
              本週聆聽時間
            </Text>

            <Text style={[styles.weeklyTime, { color: textColor }]}>
              {weeklyLoading
                ? '...'
                : `${Math.floor(weeklySeconds / 3600)} 小時 ${Math.floor(
                    (weeklySeconds % 3600) / 60
                  )} 分鐘`}
            </Text>

            <Text style={[styles.dateText, { color: secondaryColor }]}>
              {weekRange}
            </Text>

            <Text style={[styles.currentDate, { color: secondaryColor }]}>
              今天 · {currentDate}
            </Text>
          </View>

          {/* Main two-column dashboard */}
          <View style={styles.columns}>
            {/* Left column */}
            <View style={styles.leftColumn}>
              {/* Favorite Artists */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  喜歡的藝人
                </Text>

                {artists.length === 0 && !loadingData ? (
                  <Text style={[styles.emptyText, { color: secondaryColor }]}>
                    目前沒有藝人資料
                  </Text>
                ) : (
                  artists.map((artist, index) => (
                    <View
                      key={artist.id}
                      style={[
                        styles.artistCard,
                        index === 0 && styles.firstArtistCard,
                      ]}
                    >
                      {artist.images?.[0]?.url ? (
                        <Image
                          source={{ uri: artist.images[0].url }}
                          style={[
                            styles.artistImage,
                            index === 0 && styles.firstArtistImage,
                          ]}
                        />
                      ) : (
                        <View
                          style={[
                            styles.artistImage,
                            index === 0 && styles.firstArtistImage,
                            styles.imagePlaceholder,
                          ]}
                        />
                      )}

                      <View style={styles.artistInfo}>
                        <Text style={[styles.artistRank, { color: secondaryColor }]}>
                          #{index + 1}
                        </Text>

                        <Text
                          style={[
                            styles.artistName,
                            { color: textColor },
                            index === 0 && styles.firstArtistName,
                          ]}
                          numberOfLines={2}
                        >
                          {artist.name}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>

              {/* Favorite Album */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  最喜歡的專輯
                </Text>

                {favoriteLoading ? (
                  <Text style={[styles.emptyText, { color: secondaryColor }]}>
                    載入中...
                  </Text>
                ) : favoriteAlbum ? (
                  <View style={styles.albumCard}>
                    {favoriteAlbum.image ? (
                      <Image
                        source={{ uri: favoriteAlbum.image }}
                        style={styles.favoriteAlbumImage}
                      />
                    ) : (
                      <View
                        style={[
                          styles.favoriteAlbumImage,
                          styles.imagePlaceholder,
                        ]}
                      />
                    )}

                    <Text
                      style={[styles.albumName, { color: textColor }]}
                      numberOfLines={2}
                    >
                      {favoriteAlbum.name}
                    </Text>

                    <Text
                      style={[styles.albumArtist, { color: secondaryColor }]}
                      numberOfLines={2}
                    >
                      {favoriteAlbum.artist}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.emptyText, { color: secondaryColor }]}>
                    暫無專輯資料
                  </Text>
                )}
              </View>
            </View>

            {/* Right column */}
            <View style={styles.rightColumn}>
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  喜歡的歌曲
                </Text>

                {favoriteLoading ? (
                  <Text style={[styles.emptyText, { color: secondaryColor }]}>
                    載入中...
                  </Text>
                ) : favoriteSongs.length === 0 ? (
                  <View style={styles.topSongsPlaceholder}>
                    <View style={styles.topSongCoverPlaceholder}>
                      <Text style={styles.musicNote}>♫</Text>
                    </View>

                    <Text style={[styles.collectingText, { color: secondaryColor }]}>
                      聆聽紀錄累積中
                    </Text>
                  </View>
                ) : (
                  <View style={styles.topSongsList}>
                    {favoriteSongs.map((song, index) => (
                      <View key={song.id} style={styles.topSongItem}>
                        <Text style={[styles.topSongRank, { color: secondaryColor }]}>
                          {index + 1}
                        </Text>

                        {song.image ? (
                          <Image
                            source={{ uri: song.image }}
                            style={styles.topSongImage}
                          />
                        ) : (
                          <View
                            style={[
                              styles.topSongImage,
                              styles.imagePlaceholder,
                            ]}
                          />
                        )}

                        <View style={styles.topSongInfo}>
                          <Text
                            style={[styles.topSongName, { color: textColor }]}
                            numberOfLines={1}
                          >
                            {song.name}
                          </Text>

                          <Text
                            style={[styles.topSongArtist, { color: secondaryColor }]}
                            numberOfLines={1}
                          >
                            {song.artist}
                          </Text>

                          <Text
                            style={[styles.topSongDuration, { color: secondaryColor }]}
                          >
                            {formatListeningTime(song.seconds)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Today's listening history */}
          <View style={styles.historySection}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>
              今日聆聽紀錄
            </Text>

            {todayTracks.length === 0 && !loadingData ? (
              <Text style={[styles.emptyText, { color: secondaryColor }]}>
                今天還沒有取得播放紀錄
              </Text>
            ) : (
              todayTracks.map((item, index) => {
                const track = item.track;

                return (
                  <View
                    key={`${track.id}-${item.played_at}-${index}`}
                    style={styles.historyItem}
                  >
                    {track.album.images?.[0]?.url ? (
                      <Image
                        source={{ uri: track.album.images[0].url }}
                        style={styles.historyImage}
                      />
                    ) : (
                      <View
                        style={[styles.historyImage, styles.imagePlaceholder]}
                      />
                    )}

                    <View style={styles.historyInfo}>
                      <Text
                        style={[styles.historySongName, { color: textColor }]}
                        numberOfLines={1}
                      >
                        {track.name}
                      </Text>

                      <Text
                        style={[styles.historyArtist, { color: secondaryColor }]}
                        numberOfLines={1}
                      >
                        {track.artists.map(a => a.name).join(', ')}
                      </Text>
                    </View>

                    <Text style={[styles.playedTime, { color: secondaryColor }]}>
                      {new Date(item.played_at).toLocaleTimeString('zh-TW', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginTop: 16,
    gap: 12,
  },
  connectionArea: {
    alignItems: 'center',
    gap: 8,
  },
  connectButton: {
    backgroundColor: '#33e571',
    paddingHorizontal: 18,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: 24,
  },
  connectButtonText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#010603',
  },
  connectionStatus: {
    fontSize: 10,
    textAlign: 'center',
  },
  message: {
    fontSize: 12,
    textAlign: 'center',
  },
  refreshButton: {
    minHeight: 20,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  refreshText: {
    fontSize: 10,
  },
  dashboard: {
    width: '100%',
    gap: 18,
  },
  loadingText: {
    fontSize: 12,
  },

  // 本週聆聽時間樣式
  weeklyCard: {
    borderRadius: 16,
    padding: 18,
    backgroundColor: 'rgba(30, 215, 96, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(128, 128, 128, 0.2)',
  },
  weeklyTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  weeklyTime: {
    fontSize: 45,
    fontWeight: '800',
    marginTop: 10,
  },
  dateText: {
    fontSize: 28,
    marginTop: 6,
  },
  currentDate: {
    fontSize: 12,
    marginTop: 5,
  },

  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  leftColumn: {
    flex: 1,
    minWidth: 0,
    gap: 22,
  },
  rightColumn: {
    flex: 1,
    minWidth: 0,
  },
  section: {
    gap: 9,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  artistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  firstArtistCard: {
    width: '100%',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 7,
    paddingBottom: 20,
  },
  artistImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#888888',
  },
  firstArtistImage: {
    width: '100%',
    height: 128,
    aspectRatio: 1,
    borderRadius: 12,
  },
  imagePlaceholder: {
    backgroundColor: '#245617',
  },
  artistInfo: {
    flex: 1,
    minWidth: 0,
  },
  artistRank: {
    fontSize: 25,
    fontWeight: '700',
  },
  artistName: {
    fontSize: 15,
    fontWeight: '700',
  },
  firstArtistName: {
    fontSize: 15,
  },
  albumCard: {
    gap: 6,
  },
  favoriteAlbumImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#134920',
  },
  albumName: {
    fontSize: 13,
    fontWeight: '800',
  },
  albumArtist: {
    fontSize: 11,
  },
  topSongsPlaceholder: {
    alignItems: 'center',
    paddingTop: 8,
    gap: 12,
  },
  topSongCoverPlaceholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: 'rgba(61, 156, 99, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  musicNote: {
    fontSize: 48,
    color: '#1ED760',
  },
  collectingText: {
    fontSize: 11,
    textAlign: 'center',
  },
  topSongsList: {
    gap: 9,
  },
  topSongItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topSongRank: {
    width: 15,
    fontSize: 12,
    fontWeight: '800',
  },
  topSongImage: {
    width: 38,
    height: 38,
    borderRadius: 5,
    backgroundColor: '#245617',
  },
  topSongInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  topSongName: {
    fontSize: 11,
    fontWeight: '800',
  },
  topSongArtist: {
    fontSize: 10,
  },
  topSongDuration: {
    fontSize: 9,
  },
  historySection: {
    gap: 12,
    marginTop: 4,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
  },
  historyImage: {
    width: 46,
    height: 46,
    borderRadius: 6,
    backgroundColor: '#888888',
  },
  historyInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  historySongName: {
    fontSize: 13,
    fontWeight: '700',
  },
  historyArtist: {
    fontSize: 11,
  },
  playedTime: {
    fontSize: 11,
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 18,
  },
});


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

type ListeningSession = {
  track_id: string | null;
  track_name: string | null;
  artist_name: string | null;
  album_name: string | null;
  album_image: string | null;
  listened_seconds: number;
  started_at: string;
};

type RecentArtistStat = {
  name: string;
  seconds: number;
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

export function SpotifyConnection({
  userId,
  textColor,
}: {
  userId: string;
  textColor: string;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [recentArtists, setRecentArtists] = useState<RecentArtistStat[]>([]);
  const [recentSessions, setRecentSessions] = useState<ListeningSession[]>([]);

  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  const [favoriteAlbum, setFavoriteAlbum] =
    useState<FavoriteAlbum | null>(null);
  const [favoriteSongs, setFavoriteSongs] =
    useState<FavoriteSong[]>([]);
  const [favoriteLoading, setFavoriteLoading] = useState(true);

  const [weeklySeconds, setWeeklySeconds] = useState(0);
  const [weeklyLoading, setWeeklyLoading] = useState(true);

  const alive = useRef(true);
  const starting = useRef(false);
  const sequence = useRef(0);
  // 暫存已取得的藝人圖片，避免每分鐘重複搜尋
  const artistImageCache = useRef(new Map<string, Artist>());

  const secondaryColor = `${textColor}99`;
  const weekRange = getWeekRange();

  const currentDate = new Date().toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'long',
  });

  // 呼叫 Supabase Edge Function
  const invoke = useCallback(
  async <T,>(
    action: string,
    extra?: { names: string[] }
  ): Promise<T> => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user.id !== userId) {
        throw new Error('請重新登入 Spholio。');
      }

      const { data, error } =
        await supabase.functions.invoke('spotify-connect', {
          body: {
              action,
              ...extra,
            },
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
    },
    [userId]
  );

  // 更新 Spotify 連結狀態與藝人圖片資料
  const refresh = useCallback(async () => {
    const request = ++sequence.current;

    try {
      const data = await invoke<Status>('status');

      if (!alive.current || request !== sequence.current) return;

      setStatus(data);
      setMessage('');

      if (!data.connected) {
        setArtists([]);
        return;
      }

      setLoadingData(true);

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

  // 根據最近常聽藝人搜尋 Spotify 圖片，並使用快取
  useEffect(() => {
    if (!status?.connected || recentArtists.length === 0) {
      return;
    }

    let cancelled = false;

    const loadArtistImages = async () => {
      const names = recentArtists.map((artist) => artist.name);

      // 先使用已經取得的圖片
      const cachedArtists = names
        .map((name) => artistImageCache.current.get(name.toLowerCase()))
        .filter((artist): artist is Artist => !!artist);

      if (cachedArtists.length > 0 && !cancelled) {
        setArtists((previous) => {
          const merged = new Map(
            previous.map((artist) => [artist.name.toLowerCase(), artist])
          );

          cachedArtists.forEach((artist) => {
            merged.set(artist.name.toLowerCase(), artist);
          });

          return Array.from(merged.values());
        });
      }

      // 只搜尋尚未取得過的藝人
      const missingNames = names.filter(
        (name) => !artistImageCache.current.has(name.toLowerCase())
      );

      if (missingNames.length === 0) return;

      try {
        const data = await invoke<{ artists: Artist[] }>(
          'artist-images',
          { names: missingNames }
        );
        console.log('搜尋的藝人：', missingNames);
        console.log('後端回傳的藝人圖片：', data.artists);
        if (cancelled || !alive.current) return;

        const returnedArtists = data.artists || [];

        returnedArtists.forEach((artist) => {
          artistImageCache.current.set(
            artist.name.toLowerCase(),
            artist
          );
        });

        // 保留所有目前常聽藝人的圖片資料
        const updatedArtists = names
          .map((name) =>
            artistImageCache.current.get(name.toLowerCase())
          )
          .filter((artist): artist is Artist => !!artist);

        setArtists(updatedArtists);
      } catch (error) {
        // 搜尋失敗時不清除原本已經取得的照片
        console.error('取得藝人圖片失敗：', error);
      }
    };

    void loadArtistImages();

    return () => {
      cancelled = true;
    };
  }, [status?.connected, recentArtists, invoke]);
  // 本週聆聽時間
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

  // 最近 7 天：常聽藝人與播放紀錄
  const loadRecentStats = useCallback(async () => {
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const pageSize = 1000;
      let from = 0;

      const allRows: ListeningSession[] = [];

      while (true) {
        const { data, error } = await supabase
          .from('spotify_listening_sessions')
          .select(
            'track_id, track_name, artist_name, album_name, album_image, listened_seconds, started_at'
          )
          .eq('user_id', userId)
          .gte('started_at', sevenDaysAgo.toISOString())
          .order('started_at', { ascending: false })
          .range(from, from + pageSize - 1);

        if (error) throw error;

        const rows = (data ?? []) as ListeningSession[];

        allRows.push(...rows);

        if (rows.length < pageSize) break;

        from += pageSize;
      }

      // 統計藝人聆聽時間
      const artistMap = new Map<string, number>();
      const artistNames = new Map<string, string>();

      for (const item of allRows) {
        const names = item.artist_name?.split(',') || [];
        const seconds = Math.max(
          0,
          Number(item.listened_seconds) || 0
        );

        for (const rawName of names) {
          const name = rawName.trim();
          if (!name) continue;

          const key = name.toLowerCase();

          artistNames.set(key, artistNames.get(key) || name);
          artistMap.set(key, (artistMap.get(key) || 0) + seconds);
        }
      }

      const sortedArtists = Array.from(artistMap.entries())
        .map(([key, seconds]) => ({
          name: artistNames.get(key) || key,
          seconds,
        }))
        .sort((a, b) => b.seconds - a.seconds)
        .slice(0, 3);

      if (alive.current) {
        setRecentArtists(sortedArtists);
        setRecentSessions(allRows.slice(0, 10));
      }
    } catch (error) {
      console.error('讀取最近 7 天紀錄失敗：', error);
    }
  }, [userId]);

  // 最喜歡的專輯與歌曲：保留原本累積統計方式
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
            'track_id, track_name, artist_name, album_name, album_image, listened_seconds, started_at'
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
      if (alive.current) {
        setFavoriteLoading(false);
      }
    }
  }, [userId]);

  // 初次載入、每分鐘更新、返回 App 時更新
  useEffect(() => {
    alive.current = true;

    void refresh();
    void loadWeeklyStats();
    void loadFavoriteStats();
    void loadRecentStats();

    const timer = setInterval(() => {
      void loadWeeklyStats();
      void loadFavoriteStats();
      void loadRecentStats();
    }, 60_000);

    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void refresh();
        void loadWeeklyStats();
        void loadFavoriteStats();
        void loadRecentStats();
      }
    });

    return () => {
      alive.current = false;
      listener.remove();
      clearInterval(timer);
    };
  }, [
    refresh,
    loadWeeklyStats,
    loadFavoriteStats,
    loadRecentStats,
  ]);

  // Spotify 重新連結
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

          {/* 本週聆聽時間 */}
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
              {/* 最近常聽藝人 */}
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  最近常聽藝人
                </Text>

                {recentArtists.length === 0 ? (
                  <Text style={[styles.emptyText, { color: secondaryColor }]}>
                    最近還沒有聆聽紀錄
                  </Text>
                ) : (
                  recentArtists.map((artist, index) => {
                    const matchedArtist = artists.find(
                      item =>
                        item.name.toLowerCase() ===
                        artist.name.toLowerCase()
                    );

                    const image = matchedArtist?.images?.[0]?.url;

                    return (
                      <View
                        key={artist.name}
                        style={[
                          styles.artistCard,
                          index === 0 && styles.firstArtistCard,
                        ]}
                      >
                        {image ? (
                          <Image
                            source={{ uri: image }}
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
                          <Text
                            style={[
                              styles.artistRank,
                              { color: secondaryColor },
                            ]}
                          >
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
                    );
                  })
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

                    <Text
                      style={[
                        styles.collectingText,
                        { color: secondaryColor },
                      ]}
                    >
                      聆聽紀錄累積中
                    </Text>
                  </View>
                ) : (
                  <View style={styles.topSongsList}>
                    {favoriteSongs.map(song => (
                      <View key={song.id} style={styles.topSongItem}>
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
                            numberOfLines={2}
                          >
                            {song.name}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* 最近播放紀錄 */}
          <View style={styles.historySection}>
            <Text style={[styles.sectionTitle, { color: textColor }]}>
              最近播放紀錄
            </Text>

            {recentSessions.length === 0 ? (
              <Text style={[styles.emptyText, { color: secondaryColor }]}>
                最近 7 天還沒有播放紀錄
              </Text>
            ) : (
              recentSessions.map((item, index) => (
                <View
                  key={`${item.track_id}-${item.started_at}-${index}`}
                  style={styles.historyItem}
                >
                  {item.album_image ? (
                    <Image
                      source={{ uri: item.album_image }}
                      style={styles.historyImage}
                    />
                  ) : (
                    <View
                      style={[
                        styles.historyImage,
                        styles.imagePlaceholder,
                      ]}
                    />
                  )}

                  <View style={styles.historyInfo}>
                    <Text
                      style={[
                        styles.historySongName,
                        { color: textColor },
                      ]}
                      numberOfLines={1}
                    >
                      {item.track_name || '未知歌曲'}
                    </Text>

                    <Text
                      style={[
                        styles.historyArtist,
                        { color: secondaryColor },
                      ]}
                      numberOfLines={1}
                    >
                      {item.artist_name || '未知藝人'}
                    </Text>

                    <Text
                      style={{ color: secondaryColor, fontSize: 10 }}
                    >
                      {new Date(item.started_at).toLocaleString('zh-TW', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </Text>
                  </View>
                </View>
              ))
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

  // 本週聆聽時間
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
    gap: 18,
  },
  topSongItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  topSongImage: {
    width: 50,
    height: 50,
    borderRadius: 7,
    backgroundColor: '#245617',
  },
  topSongInfo: {
    flex: 1,
    minWidth: 0,
  },
  topSongName: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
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
    width: 58,
    height: 58,
    borderRadius: 6,
    backgroundColor: '#888888',
  },
  historyInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  historySongName: {
    fontSize: 20,
    fontWeight: '700',
  },
  historyArtist: {
    fontSize: 11,
  },
});

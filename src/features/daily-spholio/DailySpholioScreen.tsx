
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeButton } from '@/components/social/ThemeButton';
import { MonthlyRewind } from '@/features/daily-spholio/components/MonthlyRewind';
import { SongCalendar } from '@/features/daily-spholio/components/SongCalendar';
import {
    formatTaipeiDate,
    getAllDailySongs,
    getTaipeiDateKey,
    saveDailySongs,
} from '@/features/daily-spholio/services/daily-song-service';
import {
    MAX_DAILY_SONGS,
    type DailySong,
} from '@/features/daily-spholio/types';
import { mockSongs } from '@/features/music-api/mock-data';
import { useAppContext } from '@/providers/AppProvider';

export default function DailySpholioScreen() {
  const theme = useAppContext();
  const { colors, styles } = theme;

  const [searchText, setSearchText] = useState('');
  const [selectedSongs, setSelectedSongs] = useState<DailySong[]>([]);
  const [songsByDate, setSongsByDate] = useState<
    Awaited<ReturnType<typeof getAllDailySongs>>
  >({});
  const [isLoaded, setIsLoaded] = useState(false);
  const [replacingSongId, setReplacingSongId] = useState<string | null>(null);

  // 使用台灣時區作為每日歌曲的日期依據
  const [todayDateKey] = useState(() => getTaipeiDateKey());
  const [todayDateLabel] = useState(() => formatTaipeiDate());

  // 載入所有日期的歌曲紀錄
  useEffect(() => {
    let isActive = true;

    const loadSongs = async () => {
      try {
        const allSongs = await getAllDailySongs();

        if (isActive) {
          setSongsByDate(allSongs);
          setSelectedSongs(allSongs[todayDateKey] ?? []);
        }
      } catch (error) {
        console.error('Failed to load daily songs:', error);
      } finally {
        if (isActive) {
          setIsLoaded(true);
        }
      }
    };

    loadSongs();

    return () => {
      isActive = false;
    };
  }, [todayDateKey]);

  // 今天的歌曲有變化時，自動儲存並更新日曆
  useEffect(() => {
    if (!isLoaded) return;

    saveDailySongs(todayDateKey, selectedSongs)
      .then(() => {
        setSongsByDate((current) => ({
          ...current,
          [todayDateKey]: selectedSongs,
        }));
      })
      .catch((error) => {
        console.error('Failed to save daily songs:', error);
        Alert.alert(
          'Save failed',
          'Unable to save your songs. Please try again.'
        );
      });
  }, [todayDateKey, selectedSongs, isLoaded]);

  // 搜尋歌曲
  const filteredSongs = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();

    if (!keyword) return mockSongs;

    return mockSongs.filter((song) => {
      return (
        song.title.toLowerCase().includes(keyword) ||
        song.artist.toLowerCase().includes(keyword) ||
        song.album.toLowerCase().includes(keyword)
      );
    });
  }, [searchText]);

  // 新增歌曲
  const addSong = (song: DailySong) => {
    const alreadySelected = selectedSongs.some(
      (item) => item.id === song.id
    );

    if (alreadySelected) return;

    if (selectedSongs.length >= MAX_DAILY_SONGS) {
      Alert.alert(
        'Daily limit reached',
        'You can select up to 3 songs each day.'
      );
      return;
    }

    setSelectedSongs((current) => [...current, song]);
  };

  // 替換歌曲
  const replaceSong = (newSong: DailySong) => {
    if (!replacingSongId) return;

    if (newSong.id === replacingSongId) {
      setReplacingSongId(null);
      return;
    }

    const alreadySelected = selectedSongs.some(
      (song) => song.id === newSong.id
    );

    if (alreadySelected) {
      Alert.alert(
        'Song already selected',
        'This song is already in your daily list.'
      );
      return;
    }

    setSelectedSongs((current) =>
      current.map((song) =>
        song.id === replacingSongId ? newSong : song
      )
    );

    setReplacingSongId(null);
  };

  // 點擊搜尋結果時，判斷要新增還是替換
  const handleSongPress = (song: DailySong) => {
    if (replacingSongId) {
      replaceSong(song);
    } else {
      addSong(song);
    }
  };

  // 移除歌曲
  const removeSong = (songId: string) => {
    setSelectedSongs((current) =>
      current.filter((song) => song.id !== songId)
    );

    if (replacingSongId === songId) {
      setReplacingSongId(null);
    }
  };

  const isSelected = (songId: string) =>
    selectedSongs.some((song) => song.id === songId);

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 40,
        }}
      >
        {/* Header */}
        <View
          style={[
            styles.headerContent,
            { paddingTop: 22, marginBottom: 24 },
          ]}
        >
          <View style={styles.headingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>DailySpholio</Text>
              <Text
                style={{
                  color: colors.muted,
                  fontSize: 11,
                  letterSpacing: 2,
                  marginTop: 6,
                }}
              >
                YOUR DAILY MUSIC JOURNAL
              </Text>
            </View>

            <ThemeButton {...theme} />
          </View>
        </View>

        {/* Search introduction */}
        <View style={{ paddingHorizontal: 22 }}>
          <Text
            style={{
              color: colors.muted,
              fontSize: 12,
              marginBottom: 12,
            }}
          >
            {todayDateLabel}
          </Text>

          <Text
            style={{
              color: colors.text,
              fontSize: 22,
              fontWeight: '700',
              marginBottom: 8,
            }}
          >
            What are you listening to today?
          </Text>

          <Text
            style={{
              color: colors.muted,
              fontSize: 13,
              lineHeight: 21,
              marginBottom: 20,
            }}
          >
            Choose up to three songs that describe your day.
          </Text>

          {/* Search input */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 12,
              paddingHorizontal: 15,
              marginBottom: 28,
            }}
          >
            <Text style={{ color: colors.muted, fontSize: 18 }}>
              ⌕
            </Text>

            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              placeholder="Search songs, artists or albums..."
              placeholderTextColor={colors.placeholder}
              style={{
                flex: 1,
                color: colors.text,
                fontSize: 13,
                paddingVertical: 15,
                paddingHorizontal: 12,
              }}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />

            {searchText.length > 0 && (
              <Pressable onPress={() => setSearchText('')}>
                <Text style={{ color: colors.muted, fontSize: 17 }}>
                  ×
                </Text>
              </Pressable>
            )}
          </View>

          {/* Search results */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {searchText.trim() ? 'Search Results' : 'Discover Music'}
            </Text>

            <Text style={styles.sectionCount}>
              {filteredSongs.length} songs
            </Text>
          </View>

          {replacingSongId && (
            <View
              style={{
                backgroundColor: colors.accentSoft,
                padding: 13,
                borderRadius: 10,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: colors.text,
                  fontSize: 12,
                  marginBottom: 8,
                }}
              >
                Choose a song above to replace{' '}
                {selectedSongs.find(
                  (song) => song.id === replacingSongId
                )?.title ?? 'the selected song'}.
              </Text>

              <Pressable onPress={() => setReplacingSongId(null)}>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  Cancel replacement
                </Text>
              </Pressable>
            </View>
          )}

          {filteredSongs.length === 0 ? (
            <View
              style={{
                alignItems: 'center',
                paddingVertical: 35,
              }}
            >
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                No songs found.
              </Text>
              <Text
                style={{
                  color: colors.muted,
                  fontSize: 11,
                  marginTop: 8,
                }}
              >
                Try another song or artist.
              </Text>
            </View>
          ) : (
            filteredSongs.map((song) => {
              const selected = isSelected(song.id);

              return (
                <View
                  key={song.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 11,
                    borderBottomWidth: 0.5,
                    borderBottomColor: colors.border,
                  }}
                >
                  <Image
                    source={{ uri: song.coverUrl }}
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: 7,
                      backgroundColor: colors.accentSoft,
                    }}
                  />

                  <View
                    style={{
                      flex: 1,
                      marginLeft: 13,
                      marginRight: 8,
                    }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        color: colors.text,
                        fontSize: 14,
                        fontWeight: '600',
                      }}
                    >
                      {song.title}
                    </Text>

                    <Text
                      numberOfLines={1}
                      style={{
                        color: colors.muted,
                        fontSize: 11,
                        marginTop: 5,
                      }}
                    >
                      {song.artist}
                    </Text>

                    <Text
                      numberOfLines={1}
                      style={{
                        color: colors.muted,
                        fontSize: 10,
                        marginTop: 3,
                      }}
                    >
                      {song.album}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => handleSongPress(song)}
                    disabled={selected || !isLoaded}
                    style={{
                      minWidth: 38,
                      height: 38,
                      paddingHorizontal: 9,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 20,
                      backgroundColor: selected
                        ? colors.accentSoft
                        : colors.button,
                    }}
                  >
                    <Text
                      style={{
                        color: selected
                          ? colors.muted
                          : colors.buttonText,
                        fontSize: 13,
                        fontWeight: '600',
                      }}
                    >
                      {selected ? '✓' : replacingSongId ? 'Replace' : '+'}
                    </Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </View>

        {/* Today's selected songs */}
        <View
          style={{
            paddingHorizontal: 22,
            marginTop: 35,
          }}
        >
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Today's Songs
            </Text>

            <Text style={styles.sectionCount}>
              {selectedSongs.length} / {MAX_DAILY_SONGS}
            </Text>
          </View>

          {/* Selection progress */}
          <View
            style={{
              height: 4,
              backgroundColor: colors.accentSoft,
              borderRadius: 5,
              marginBottom: 20,
              overflow: 'hidden',
            }}
          >
            <View
              style={{
                height: 4,
                width: `${(selectedSongs.length / MAX_DAILY_SONGS) * 100}%`,
                backgroundColor: colors.accent,
                borderRadius: 5,
              }}
            />
          </View>

          {!isLoaded ? (
            <View style={{ paddingVertical: 30, alignItems: 'center' }}>
              <ActivityIndicator color={colors.accent} />
              <Text
                style={{
                  color: colors.muted,
                  fontSize: 12,
                  marginTop: 10,
                }}
              >
                Loading today's songs...
              </Text>
            </View>
          ) : selectedSongs.length === 0 ? (
            <View
              style={{
                alignItems: 'center',
                paddingVertical: 30,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.border,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: colors.muted, fontSize: 24 }}>
                ♫
              </Text>

              <Text
                style={{
                  color: colors.text,
                  fontSize: 13,
                  marginTop: 12,
                }}
              >
                Your day, your soundtrack.
              </Text>

              <Text
                style={{
                  color: colors.muted,
                  fontSize: 11,
                  marginTop: 6,
                }}
              >
                Add your first song above.
              </Text>
            </View>
          ) : (
            selectedSongs.map((song, index) => (
              <View
                key={song.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.card,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 11,
                  marginBottom: 10,
                }}
              >
                <Image
                  source={{ uri: song.coverUrl }}
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 7,
                    backgroundColor: colors.accentSoft,
                  }}
                />

                <View style={{ flex: 1, marginLeft: 13 }}>
                  <Text
                    style={{
                      color: colors.muted,
                      fontSize: 10,
                      marginBottom: 4,
                    }}
                  >
                    SONG {index + 1}
                  </Text>

                  <Text
                    numberOfLines={1}
                    style={{
                      color: colors.text,
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  >
                    {song.title}
                  </Text>

                  <Text
                    numberOfLines={1}
                    style={{
                      color: colors.muted,
                      fontSize: 11,
                      marginTop: 4,
                    }}
                  >
                    {song.artist}
                  </Text>
                </View>

                <View style={{ alignItems: 'center' }}>
                  <Pressable
                    onPress={() => setReplacingSongId(song.id)}
                    hitSlop={6}
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 6,
                    }}
                  >
                    <Text
                      style={{
                        color: colors.accent,
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      Replace
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => removeSong(song.id)}
                    hitSlop={6}
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                    }}
                  >
                    <Text
                      style={{
                        color: colors.muted,
                        fontSize: 11,
                      }}
                    >
                      Remove
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Song Calendar and Monthly Rewind */}
        <View style={{ paddingHorizontal: 22 }}>
          {isLoaded ? (
            <>
              <SongCalendar songsByDate={songsByDate} />
              <MonthlyRewind songsByDate={songsByDate} />
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

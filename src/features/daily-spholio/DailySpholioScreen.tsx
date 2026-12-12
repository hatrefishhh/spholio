
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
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
import { glowShadow, TYPE, type Palette } from '@/theme/social-theme';

export default function DailySpholioScreen() {
  const theme = useAppContext();
  const { colors } = theme;
  const ui = useMemo(() => createStyles(colors), [colors]);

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

  // The calendar's month arrows also switch the Monthly Rewind.
  const [month, setMonth] = useState(() => {
    const [year, monthNumber] = todayDateKey.split('-').map(Number);
    return new Date(Date.UTC(year, monthNumber - 1, 1));
  });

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

  const searching = searchText.trim().length > 0;
  const replacingTitle =
    selectedSongs.find((song) => song.id === replacingSongId)?.title ??
    'the selected song';

  return (
    <SafeAreaView style={ui.container} edges={['top', 'left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.content}
      >
        {/* Header */}
        <View style={ui.headingRow}>
          <View style={ui.headingText}>
            <Text style={ui.title}>DailySpholio</Text>
            <Text style={ui.tagline}>YOUR DAILY MUSIC JOURNAL</Text>
          </View>
          <ThemeButton {...theme} />
        </View>

        {/* Search introduction */}
        <Text style={ui.dateLabel}>{todayDateLabel}</Text>
        <Text style={ui.question}>What are you listening to today?</Text>
        <Text style={ui.hint}>Choose up to three songs that describe your day.</Text>

        {/* Search input */}
        <View style={ui.search}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search songs or artists"
            placeholderTextColor={colors.placeholder}
            style={ui.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Search songs"
          />
          {searching && (
            <Pressable onPress={() => setSearchText('')} hitSlop={8} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          )}
        </View>

        {replacingSongId && (
          <View style={ui.replaceBanner}>
            <Text style={ui.replaceText}>
              {searching
                ? `Choose a song below to replace ${replacingTitle}.`
                : `Search for a song to replace ${replacingTitle}.`}
            </Text>
            <Pressable onPress={() => setReplacingSongId(null)}>
              <Text style={ui.replaceCancel}>Cancel replacement</Text>
            </Pressable>
          </View>
        )}

        {/* Search results (only while searching) */}
        {searching && (
          <View style={ui.section}>
            <View style={ui.sectionHeader}>
              <Text style={ui.sectionTitle}>Search Results</Text>
              <Text style={ui.sectionCount}>{filteredSongs.length} songs</Text>
            </View>

            {filteredSongs.length === 0 ? (
              <View style={ui.noResults}>
                <Text style={ui.noResultsTitle}>No songs found.</Text>
                <Text style={ui.noResultsHint}>Try another song or artist.</Text>
              </View>
            ) : (
              filteredSongs.map((song) => {
                const selected = isSelected(song.id);

                return (
                  <View key={song.id} style={ui.resultRow}>
                    <Image source={{ uri: song.coverUrl }} style={ui.resultCover} />

                    <View style={ui.songInfo}>
                      <Text numberOfLines={1} style={ui.songTitle}>{song.title}</Text>
                      <Text numberOfLines={1} style={ui.songArtist}>{song.artist}</Text>
                      <Text numberOfLines={1} style={ui.songAlbum}>{song.album}</Text>
                    </View>

                    <Pressable
                      onPress={() => handleSongPress(song)}
                      disabled={selected || !isLoaded}
                      accessibilityLabel={
                        selected ? `${song.title} selected` : `Add ${song.title}`
                      }
                      style={[
                        ui.addButton,
                        selected ? ui.addButtonSelected : ui.addButtonOpen,
                        replacingSongId && !selected && ui.addButtonWide,
                      ]}
                    >
                      {selected ? (
                        <Ionicons name="checkmark" size={18} color={colors.muted} />
                      ) : replacingSongId ? (
                        <Text style={ui.addButtonText}>Replace</Text>
                      ) : (
                        <Ionicons name="add" size={20} color={colors.buttonText} />
                      )}
                    </Pressable>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* Today's selected songs */}
        <View style={ui.section}>
          <View style={ui.sectionHeader}>
            <Text style={ui.sectionTitle}>{"Today's Songs"}</Text>
            <Text style={ui.sectionCount}>
              {selectedSongs.length} / {MAX_DAILY_SONGS}
            </Text>
          </View>

          {/* Selection progress */}
          <View style={ui.progressTrack}>
            <View
              style={[
                ui.progressFill,
                { width: `${(selectedSongs.length / MAX_DAILY_SONGS) * 100}%` },
              ]}
            />
          </View>

          {!isLoaded ? (
            <View style={ui.loading}>
              <ActivityIndicator color={colors.accent} />
              <Text style={ui.loadingText}>{"Loading today's songs..."}</Text>
            </View>
          ) : selectedSongs.length === 0 ? (
            <View style={ui.emptyToday}>
              <Ionicons name="musical-notes-outline" size={24} color={colors.muted} />
              <Text style={ui.emptyTitle}>Your day, your soundtrack.</Text>
              <Text style={ui.emptyHint}>Search above to add your first song.</Text>
            </View>
          ) : (
            <View style={ui.todayList}>
              {selectedSongs.map((song, index) => (
                <View key={song.id} style={ui.todayCard}>
                  <Image source={{ uri: song.coverUrl }} style={ui.todayCover} />

                  <View style={ui.songInfo}>
                    <Text style={ui.songLabel}>SONG {index + 1}</Text>
                    <Text numberOfLines={1} style={ui.songTitle}>{song.title}</Text>
                    <Text numberOfLines={1} style={ui.songArtist}>{song.artist}</Text>
                  </View>

                  <View style={ui.todayActions}>
                    <Pressable
                      onPress={() => setReplacingSongId(song.id)}
                      hitSlop={6}
                      style={ui.todayAction}
                    >
                      <Text style={ui.replaceAction}>Replace</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => removeSong(song.id)}
                      hitSlop={6}
                      style={ui.todayAction}
                    >
                      <Text style={ui.removeAction}>Remove</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Song Calendar and Monthly Rewind */}
        {isLoaded ? (
          <>
            <SongCalendar songsByDate={songsByDate} month={month} onChangeMonth={setMonth} />
            <MonthlyRewind songsByDate={songsByDate} month={month} />
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function createStyles(c: Palette) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    content: {
      paddingTop: 28,
      paddingHorizontal: 22,
      paddingBottom: 40,
    },
    headingRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },
    headingText: {
      flex: 1,
      gap: 6,
    },
    title: {
      ...TYPE.title,
      color: c.text,
    },
    tagline: {
      fontSize: 11,
      lineHeight: 14,
      letterSpacing: 2,
      fontWeight: '600',
      color: c.caption,
    },
    dateLabel: {
      fontSize: 12,
      lineHeight: 16,
      color: c.caption,
      marginTop: 22,
      marginBottom: 12,
    },
    question: {
      fontSize: 22,
      lineHeight: 30,
      fontWeight: '700',
      color: c.text,
      marginBottom: 8,
    },
    hint: {
      fontSize: 13,
      lineHeight: 21,
      color: c.caption,
      marginBottom: 20,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      height: 50,
      paddingHorizontal: 15,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    searchInput: {
      flex: 1,
      minWidth: 0,
      color: c.text,
      fontSize: 14,
      paddingVertical: 0,
    },
    replaceBanner: {
      marginTop: 12,
      padding: 13,
      borderRadius: 12,
      backgroundColor: c.accentSoft,
      gap: 8,
    },
    replaceText: {
      color: c.text,
      fontSize: 12,
      lineHeight: 18,
    },
    replaceCancel: {
      color: c.text,
      fontSize: 12,
      fontWeight: '700',
    },
    section: {
      marginTop: 32,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sectionTitle: {
      ...TYPE.section,
      color: c.text,
    },
    sectionCount: {
      fontSize: 12,
      color: c.caption,
    },
    noResults: {
      alignItems: 'center',
      paddingVertical: 35,
      gap: 8,
    },
    noResultsTitle: {
      color: c.caption,
      fontSize: 13,
    },
    noResultsHint: {
      color: c.caption,
      fontSize: 11,
    },
    resultRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 13,
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderBottomColor: c.elevated,
    },
    resultCover: {
      width: 54,
      height: 54,
      borderRadius: 8,
      backgroundColor: c.elevated,
    },
    songInfo: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    songLabel: {
      fontSize: 10,
      lineHeight: 14,
      letterSpacing: 1,
      fontWeight: '600',
      color: c.accent,
    },
    songTitle: {
      fontSize: 14,
      lineHeight: 18,
      fontWeight: '600',
      color: c.text,
    },
    songArtist: {
      fontSize: 12,
      lineHeight: 16,
      color: c.caption,
    },
    songAlbum: {
      fontSize: 11,
      lineHeight: 14,
      color: c.caption,
    },
    addButton: {
      minWidth: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    addButtonOpen: {
      backgroundColor: c.button,
      ...glowShadow(c),
    },
    addButtonSelected: {
      backgroundColor: c.elevated,
      borderWidth: 1,
      borderColor: c.border,
    },
    addButtonWide: {
      paddingHorizontal: 12,
    },
    addButtonText: {
      color: c.buttonText,
      fontSize: 12,
      fontWeight: '700',
    },
    progressTrack: {
      height: 4,
      borderRadius: 4,
      backgroundColor: c.elevated,
      marginBottom: 16,
      overflow: 'hidden',
    },
    progressFill: {
      height: 4,
      borderRadius: 4,
      backgroundColor: c.accent,
    },
    loading: {
      paddingVertical: 30,
      alignItems: 'center',
      gap: 10,
    },
    loadingText: {
      color: c.caption,
      fontSize: 12,
    },
    emptyToday: {
      alignItems: 'center',
      paddingVertical: 30,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.border,
      borderRadius: 14,
      gap: 6,
    },
    emptyTitle: {
      color: c.text,
      fontSize: 13,
      marginTop: 6,
    },
    emptyHint: {
      color: c.caption,
      fontSize: 11,
    },
    todayList: {
      gap: 10,
    },
    todayCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 13,
      padding: 11,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    todayCover: {
      width: 58,
      height: 58,
      borderRadius: 8,
      backgroundColor: c.elevated,
    },
    todayActions: {
      alignItems: 'flex-end',
    },
    todayAction: {
      minHeight: 30,
      paddingHorizontal: 8,
      justifyContent: 'center',
    },
    replaceAction: {
      color: c.accent,
      fontSize: 12,
      fontWeight: '700',
    },
    removeAction: {
      color: c.muted,
      fontSize: 12,
    },
  });
}

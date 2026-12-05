
import * as Sharing from 'expo-sharing';
import { useMemo, useRef, useState } from 'react';
import {
    Alert,
    Image,
    Pressable,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';

import type { DailySongStore } from '@/features/daily-spholio/services/daily-song-service';
import { useAppContext } from '@/providers/AppProvider';

type MonthlyRewindProps = {
  songsByDate: DailySongStore;
};

export function MonthlyRewind({
  songsByDate,
}: MonthlyRewindProps) {
  const theme = useAppContext();
  const { colors } = theme;
  const { width: screenWidth } = useWindowDimensions();

  const rewindRef = useRef<ViewShotRef | null>(null);

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), 1)
    );
  });

  const year = currentMonth.getUTCFullYear();
  const month = currentMonth.getUTCMonth();

  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

  const monthLabel = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(currentMonth);

  const changeMonth = (offset: number) => {
    setCurrentMonth(
      new Date(Date.UTC(year, month + offset, 1))
    );
  };

  const monthlyData = useMemo(() => {
    const dates = Object.keys(songsByDate)
      .filter((dateKey) => dateKey.startsWith(monthKey))
      .sort();

    const recordedDates = dates.filter(
      (dateKey) => (songsByDate[dateKey]?.length ?? 0) > 0
    );

    const songs = recordedDates.flatMap(
      (dateKey) => songsByDate[dateKey] ?? []
    );

    const artistCounts: Record<string, number> = {};

    songs.forEach((song) => {
      artistCounts[song.artist] =
        (artistCounts[song.artist] ?? 0) + 1;
    });

    const topArtist = Object.entries(artistCounts).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
    )[0];

    return {
      recordedDays: recordedDates.length,
      totalSongs: songs.length,
      topArtist: topArtist?.[0] ?? null,
      topArtistCount: topArtist?.[1] ?? 0,
      songs,
    };
  }, [songsByDate, monthKey]);

  const hasSongs = monthlyData.totalSongs > 0;

  // Calculate fixed cover dimensions
  const cardWidth = Math.max(220, screenWidth - 44);
  const coverGap = 6;
  const coverSize = Math.floor(
    (cardWidth - 32 - coverGap * 2) / 3
  );

  // Export Monthly Rewind
  const handleExport = async () => {
    try {
      if (!rewindRef.current) {
        Alert.alert(
          'Export failed',
          'Rewind card is not ready.'
        );
        return;
      }

      const uri = await rewindRef.current.capture();

      if (!uri) {
        Alert.alert(
          'Export failed',
          'Unable to create the image.'
        );
        return;
      }

      const isAvailable = await Sharing.isAvailableAsync();

      if (!isAvailable) {
        Alert.alert(
          'Sharing unavailable',
          'Sharing is not available on this device.'
        );
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Share your Monthly Rewind',
        UTI: 'public.png',
      });
    } catch (error) {
      console.error('Monthly Rewind export failed:', error);
      Alert.alert(
        'Export failed',
        'Something went wrong while creating your Monthly Rewind.'
      );
    }
  };

  return (
    <View style={{ marginTop: 35, paddingHorizontal: 22 }}>
      <View style={{ marginBottom: 18 }}>
        <Text
          style={{
            color: colors.text,
            fontSize: 19,
            fontWeight: '800',
          }}
        >
          Monthly Rewind
        </Text>

        <Text
          style={{
            color: colors.muted,
            fontSize: 12,
            marginTop: 5,
          }}
        >
          A little collection of your monthly soundtrack.
        </Text>
      </View>

      {/* Month navigation */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 18,
        }}
      >
        <Pressable
          onPress={() => changeMonth(-1)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          style={{ padding: 8 }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: 22,
              fontWeight: '700',
            }}
          >
            {'<'}
          </Text>
        </Pressable>

        <Text
          style={{
            color: colors.text,
            fontSize: 16,
            fontWeight: '700',
          }}
        >
          {monthLabel}
        </Text>

        <Pressable
          onPress={() => changeMonth(1)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          style={{ padding: 8 }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: 22,
              fontWeight: '700',
            }}
          >
            {'>'}
          </Text>
        </Pressable>
      </View>

      {!hasSongs ? (
        <View
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 38,
            paddingHorizontal: 20,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.border,
            borderRadius: 14,
          }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: 14,
              fontWeight: '600',
            }}
          >
            No memories yet.
          </Text>

          <Text
            style={{
              color: colors.muted,
              fontSize: 12,
              marginTop: 7,
              textAlign: 'center',
              lineHeight: 19,
            }}
          >
            Your monthly music story will appear here
            once you start collecting songs.
          </Text>
        </View>
      ) : (
        <>
          <ViewShot
            ref={rewindRef}
            options={{
              format: 'png',
              quality: 1,
              result: 'tmpfile',
            }}
            style={{ width: '100%' }}
          >
            <View
              style={{
                width: '100%',
                backgroundColor: colors.card,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 16,
              }}
            >
              <Text
                style={{
                  color: colors.muted,
                  fontSize: 10,
                  letterSpacing: 2,
                  fontWeight: '700',
                }}
              >
                YOUR MONTH IN MUSIC
              </Text>

              <Text
                style={{
                  color: colors.text,
                  fontSize: 25,
                  fontWeight: '800',
                  marginTop: 7,
                }}
              >
                {monthLabel}
              </Text>

              <Text
                style={{
                  color: colors.muted,
                  fontSize: 12,
                  marginTop: 5,
                  marginBottom: 18,
                }}
              >
                Every song holds a memory.
              </Text>

              {/* Album cover collage */}
              <View
                style={{
                  width: '100%',
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'flex-start',
                  gap: coverGap,
                  marginBottom: 20,
                }}
              >
                {monthlyData.songs.slice(0, 9).map((song, index) => (
                  <View
                    key={`${song.id}-${index}`}
                    style={{
                      width: coverSize,
                      height: coverSize,
                      borderRadius: 7,
                      overflow: 'hidden',
                      backgroundColor: colors.accentSoft,
                    }}
                  >
                    {song.coverUrl ? (
                      <Image
                        source={{ uri: song.coverUrl }}
                        resizeMode="cover"
                        style={{
                          width: '100%',
                          height: '100%',
                        }}
                        onError={(error) => {
                          console.warn(
                            'Monthly Rewind cover failed:',
                            song.title,
                            error.nativeEvent.error
                          );
                        }}
                      />
                    ) : (
                      <View
                        style={{
                          flex: 1,
                          backgroundColor: colors.accentSoft,
                        }}
                      />
                    )}
                  </View>
                ))}
              </View>

              {/* Monthly statistics */}
              <View
                style={{
                  flexDirection: 'row',
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  paddingTop: 17,
                  marginBottom: 17,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: 24,
                      fontWeight: '800',
                    }}
                  >
                    {monthlyData.totalSongs}
                  </Text>

                  <Text
                    style={{
                      color: colors.muted,
                      fontSize: 10,
                      marginTop: 4,
                    }}
                  >
                    SONGS SAVED
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: 24,
                      fontWeight: '800',
                    }}
                  >
                    {monthlyData.recordedDays}
                  </Text>

                  <Text
                    style={{
                      color: colors.muted,
                      fontSize: 10,
                      marginTop: 4,
                    }}
                  >
                    DAYS RECORDED
                  </Text>
                </View>
              </View>

              <View
                style={{
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  paddingTop: 15,
                }}
              >
                <Text
                  style={{
                    color: colors.muted,
                    fontSize: 10,
                    letterSpacing: 1,
                    fontWeight: '700',
                  }}
                >
                  TOP ARTIST
                </Text>

                <Text
                  style={{
                    color: colors.text,
                    fontSize: 18,
                    fontWeight: '800',
                    marginTop: 6,
                  }}
                >
                  {monthlyData.topArtist ?? '—'}
                </Text>

                <Text
                  style={{
                    color: colors.muted,
                    fontSize: 11,
                    marginTop: 4,
                  }}
                >
                  {monthlyData.topArtistCount} songs this month
                </Text>
              </View>
            </View>
          </ViewShot>

          <Pressable
            onPress={handleExport}
            style={{
              backgroundColor: colors.text,
              paddingVertical: 14,
              borderRadius: 12,
              alignItems: 'center',
              marginTop: 15,
            }}
          >
            <Text
              style={{
                color: colors.card,
                fontSize: 13,
                fontWeight: '700',
              }}
            >
              Export Monthly Rewind
            </Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

export default MonthlyRewind;

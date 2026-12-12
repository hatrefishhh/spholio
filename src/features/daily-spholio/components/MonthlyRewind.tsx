import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useMemo, useRef } from 'react';
import {
    Alert,
    Image,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';

import type { DailySongStore } from '@/features/daily-spholio/services/daily-song-service';
import { useAppContext } from '@/providers/AppProvider';
import { glowShadow, type Palette } from '@/theme/social-theme';

type MonthlyRewindProps = {
  songsByDate: DailySongStore;
  // First day of the month to show, in UTC (follows the Song Calendar).
  month: Date;
};

const COLUMNS = 4;
const MAX_COVERS = 8;
const COVER_GAP = 6;
const MONO = Platform.select({ ios: 'Courier New', default: 'monospace' });

export function MonthlyRewind({ songsByDate, month: currentMonth }: MonthlyRewindProps) {
  const { colors } = useAppContext();
  const ui = useMemo(() => createStyles(colors), [colors]);
  const { width: screenWidth } = useWindowDimensions();
  const rewindRef = useRef<ViewShotRef | null>(null);

  const year = currentMonth.getUTCFullYear();
  const month = currentMonth.getUTCMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

  const monthLabel = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(currentMonth);

  const songs = useMemo(
    () =>
      Object.keys(songsByDate)
        .filter((dateKey) => dateKey.startsWith(monthKey))
        .sort()
        .flatMap((dateKey) => songsByDate[dateKey] ?? []),
    [songsByDate, monthKey]
  );

  const hasSongs = songs.length > 0;

  // Screen gutter 22 on each side, card padding 18 and a 1px border.
  const innerWidth = Math.max(220, screenWidth - 44) - 36 - 2;
  const coverSize = Math.floor((innerWidth - COVER_GAP * (COLUMNS - 1)) / COLUMNS);

  const handleExport = async () => {
    try {
      if (!rewindRef.current) {
        Alert.alert('Export failed', 'Rewind card is not ready.');
        return;
      }

      const uri = await rewindRef.current.capture();

      if (!uri) {
        Alert.alert('Export failed', 'Unable to create the image.');
        return;
      }

      const isAvailable = await Sharing.isAvailableAsync();

      if (!isAvailable) {
        Alert.alert('Sharing unavailable', 'Sharing is not available on this device.');
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Share your Monthly Rewind',
        UTI: 'public.png',
      });
    } catch (error) {
      console.error('Monthly Rewind export failed:', error);
      Alert.alert('Export failed', 'Something went wrong while creating your Monthly Rewind.');
    }
  };

  return (
    <View style={[ui.card, { shadowColor: colors.accent }]}>
      <ViewShot
        ref={rewindRef}
        options={{ format: 'png', quality: 1, result: 'tmpfile' }}
        style={ui.shot}
      >
        <Text style={ui.eyebrow}>MONTHLY REWIND</Text>
        <Text style={ui.month}>{monthLabel}</Text>

        {hasSongs ? (
          <View style={ui.collage}>
            {songs.slice(0, MAX_COVERS).map((song, index) => (
              <View
                key={`${song.id}-${index}`}
                style={[ui.cover, { width: coverSize, height: coverSize }]}
              >
                {song.coverUrl ? (
                  <Image
                    source={{ uri: song.coverUrl }}
                    resizeMode="cover"
                    style={ui.coverImage}
                    onError={(error) => {
                      console.warn('Monthly Rewind cover failed:', song.title, error.nativeEvent.error);
                    }}
                  />
                ) : null}
              </View>
            ))}
          </View>
        ) : (
          <View style={ui.empty}>
            <Text style={ui.emptyTitle}>No memories yet.</Text>
            <Text style={ui.emptyText}>
              Your monthly music story will appear here once you start collecting songs.
            </Text>
          </View>
        )}
      </ViewShot>

      {hasSongs && (
        <Pressable onPress={handleExport} style={ui.exportButton} accessibilityRole="button">
          <Ionicons name="share-outline" size={18} color={colors.buttonText} />
          <Text style={ui.exportText}>Export &amp; Share</Text>
        </Pressable>
      )}
    </View>
  );
}

function createStyles(c: Palette) {
  return StyleSheet.create({
    card: {
      marginTop: 16,
      padding: 18,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.accentLine,
      backgroundColor: c.card,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.25,
      shadowRadius: 16,
    },
    shot: {
      backgroundColor: c.card,
    },
    eyebrow: {
      fontFamily: MONO,
      fontSize: 11,
      lineHeight: 14,
      letterSpacing: 2,
      fontWeight: '700',
      color: c.accent,
    },
    month: {
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '700',
      color: c.text,
      marginTop: 4,
      marginBottom: 14,
    },
    collage: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: COVER_GAP,
    },
    cover: {
      borderRadius: 8,
      overflow: 'hidden',
      backgroundColor: c.elevated,
    },
    coverImage: {
      width: '100%',
      height: '100%',
    },
    empty: {
      alignItems: 'center',
      paddingVertical: 28,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.border,
      borderRadius: 14,
    },
    emptyTitle: {
      color: c.text,
      fontSize: 14,
      fontWeight: '600',
    },
    emptyText: {
      color: c.caption,
      fontSize: 12,
      marginTop: 7,
      textAlign: 'center',
      lineHeight: 19,
    },
    exportButton: {
      marginTop: 14,
      height: 48,
      borderRadius: 14,
      backgroundColor: c.button,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      ...glowShadow(c),
    },
    exportText: {
      color: c.buttonText,
      fontSize: 15,
      fontWeight: '700',
    },
  });
}

export default MonthlyRewind;

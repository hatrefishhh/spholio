import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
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
// The shared image has a fixed size.
const CARD_WIDTH = 360;
// Share anyway if some covers have not loaded by then.
const COVER_WAIT_MS = 4000;
// Give up on a capture that never finishes, so the button cannot spin forever.
const CAPTURE_TIMEOUT_MS = 10000;
const CARD_PADDING = 18;
const MONO = Platform.select({ ios: 'Courier New', default: 'monospace' });

// Resolves to undefined if `promise` takes longer than `ms`.
function withTimeout<T>(promise: Promise<T> | undefined, ms: number): Promise<T | undefined> {
  if (!promise) return Promise.resolve(undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// On screen this is only the "Export & Share" button. It opens a preview of the
// Monthly Rewind image (month + up to 8 covers); "Share" captures that preview.
// The card has to be on screen to be captured: iOS does not draw views that are
// off-screen, which made the shared image blank.
export function MonthlyRewind({ songsByDate, month: currentMonth }: MonthlyRewindProps) {
  const { colors } = useAppContext();
  const ui = useMemo(() => createStyles(colors), [colors]);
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

  const innerWidth = CARD_WIDTH - CARD_PADDING * 2;
  const coverSize = Math.floor((innerWidth - COVER_GAP * (COLUMNS - 1)) / COLUMNS);
  const covers = songs.slice(0, MAX_COVERS);
  const coversWithImage = covers.filter((song) => !!song.coverUrl).length;

  const [previewOpen, setPreviewOpen] = useState(false);
  const [settledCovers, setSettledCovers] = useState(0);
  const [waitedEnough, setWaitedEnough] = useState(false);
  const [sharing, setSharing] = useState(false);
  const ready = settledCovers >= coversWithImage || waitedEnough;

  useEffect(() => {
    if (!previewOpen) return;
    const timer = setTimeout(() => setWaitedEnough(true), COVER_WAIT_MS);
    return () => clearTimeout(timer);
  }, [previewOpen]);

  const openPreview = () => {
    if (!hasSongs) {
      Alert.alert('Nothing to share yet', `Add songs in ${monthLabel} to build your Monthly Rewind.`);
      return;
    }
    setSettledCovers(0);
    setWaitedEnough(false);
    setSharing(false);
    setPreviewOpen(true);
  };

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);

    try {
      const uri = await withTimeout(rewindRef.current?.capture?.(), CAPTURE_TIMEOUT_MS);

      if (!uri) {
        Alert.alert('Export failed', 'Unable to create the image.');
        return;
      }

      const isAvailable = await Sharing.isAvailableAsync();

      if (!isAvailable) {
        Alert.alert('Sharing unavailable', 'Sharing is not available on this device.');
        return;
      }

      // Open the share sheet on top of the preview and close the preview afterwards.
      // Closing it first raced with the sheet: while the preview was still fading out,
      // iOS refused to show the sheet, and shareAsync never settled (endless spinner).
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Share your Monthly Rewind',
        UTI: 'public.png',
      });
      setPreviewOpen(false);
    } catch (error) {
      console.error('Monthly Rewind export failed:', error);
      Alert.alert('Export failed', 'Something went wrong while creating your Monthly Rewind.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <>
      <Pressable
        onPress={openPreview}
        style={[ui.exportButton, !hasSongs && ui.exportButtonIdle]}
        accessibilityRole="button"
        accessibilityHint={`Previews and shares your Monthly Rewind for ${monthLabel}`}
      >
        <Ionicons name="share-outline" size={18} color={colors.buttonText} />
        <Text style={ui.exportText}>Export &amp; Share</Text>
      </Pressable>

      <Modal
        visible={previewOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewOpen(false)}
      >
        <View style={ui.backdrop}>
          <ViewShot
            ref={rewindRef}
            options={{ format: 'png', quality: 1, result: 'tmpfile' }}
            style={ui.card}
          >
            <Text style={ui.eyebrow}>MONTHLY REWIND</Text>
            <Text style={ui.month}>{monthLabel}</Text>

            <View style={ui.collage}>
              {covers.map((song, index) => (
                <View
                  key={`${song.id}-${index}`}
                  style={[ui.cover, { width: coverSize, height: coverSize }]}
                >
                  {song.coverUrl ? (
                    <Image
                      source={{ uri: song.coverUrl }}
                      resizeMode="cover"
                      style={ui.coverImage}
                      onLoadEnd={() => setSettledCovers((count) => count + 1)}
                      onError={(error) => {
                        console.warn('Monthly Rewind cover failed:', song.title, error.nativeEvent.error);
                      }}
                    />
                  ) : null}
                </View>
              ))}
            </View>
          </ViewShot>

          <View style={ui.previewActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPreviewOpen(false)}
              style={ui.cancelButton}
            >
              <Text style={ui.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !ready || sharing, busy: !ready || sharing }}
              disabled={!ready || sharing}
              onPress={handleShare}
              style={[ui.shareButton, (!ready || sharing) && ui.exportButtonIdle]}
            >
              {!ready || sharing ? (
                <ActivityIndicator color={colors.buttonText} />
              ) : (
                <Ionicons name="share-outline" size={18} color={colors.buttonText} />
              )}
              <Text style={ui.exportText}>Share</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

function createStyles(c: Palette) {
  return StyleSheet.create({
    backdrop: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.72)',
      // The card keeps its 360 pt export size, so leave little side padding.
      padding: 8,
    },
    previewActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 20,
      width: CARD_WIDTH,
    },
    cancelButton: {
      flex: 1,
      height: 52,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.card,
    },
    cancelText: {
      color: c.text,
      fontSize: 15,
      fontWeight: '600',
    },
    shareButton: {
      flex: 1,
      height: 52,
      borderRadius: 14,
      backgroundColor: c.button,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    card: {
      width: CARD_WIDTH,
      padding: CARD_PADDING,
      borderRadius: 18,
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
    exportButton: {
      marginTop: 32,
      height: 61,
      borderRadius: 14,
      backgroundColor: c.button,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      ...glowShadow(c),
    },
    exportButtonIdle: {
      opacity: 0.5,
    },
    exportText: {
      color: c.buttonText,
      fontSize: 15,
      fontWeight: '700',
    },
  });
}

export default MonthlyRewind;

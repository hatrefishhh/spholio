import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Image, StyleSheet, Text, View } from 'react-native';

import { coverTint, COVER_ICON } from '@/theme/social-theme';
import { Glass, glassInk } from './GlassControls';
import type { RoomEntry } from './rooms/catalog';
import type { RoomListening } from './useRoomListening';

const ACCENT = '#1ed760';

// Text, progress track and veil colours for the app's dark and light themes.
function overlayInk(dark: boolean) {
  return dark
    ? {
        ...glassInk(true),
        faint: 'rgba(255, 255, 255, 0.6)',
        track: 'rgba(255, 255, 255, 0.18)',
        veil: 'rgba(12, 8, 18, 0.62)',
      }
    : {
        ...glassInk(false),
        faint: 'rgba(28, 24, 48, 0.5)',
        track: 'rgba(28, 24, 48, 0.12)',
        veil: 'rgba(246, 244, 251, 0.72)',
      };
}

export function formatListening(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function ProgressBar({ value, dark }: { value: number; dark: boolean }) {
  return (
    <View
      style={[styles.track, { backgroundColor: overlayInk(dark).track }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <View style={[styles.bar, { width: `${Math.min(value, 1) * 100}%` }]} />
    </View>
  );
}

// Glass pill with a spinner while a room's models load.
export function LoadingPill({ text, dark = true }: { text: string; dark?: boolean }) {
  const ink = overlayInk(dark);
  const [fade] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
  }, [fade]);
  return (
    <Animated.View style={[styles.center, { opacity: fade }]} pointerEvents="none">
      <Glass style={styles.loadingPill} dark={dark}>
        <ActivityIndicator color={ink.text} />
        <Text style={[styles.loadingText, { color: ink.text }]}>{text}</Text>
      </Glass>
    </Animated.View>
  );
}

// Over a locked room: the room stays visible behind a veil and cannot be turned.
export function LockOverlay({
  room,
  listening,
  dark = true,
}: {
  room: RoomEntry;
  listening: RoomListening;
  dark?: boolean;
}) {
  const ink = overlayInk(dark);
  const minutesNeeded = Math.round(room.unlockSeconds / 60);
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: ink.veil }]}>
      <View style={styles.center}>
        <Glass style={styles.lockCircle} dark={dark}>
          <Ionicons name="lock-closed" size={34} color={ink.text} />
        </Glass>
        <Text style={[styles.lockTitle, { color: ink.text }]}>Locked</Text>
        <Text style={[styles.lockText, { color: ink.soft }]}>
          Listen to {room.genreLabel} for {minutesNeeded} minutes to unlock this room.
        </Text>
        <View style={styles.lockProgress}>
          <ProgressBar value={listening.seconds / room.unlockSeconds} dark={dark} />
          <Text style={[styles.lockCount, { color: ink.soft }]}>
            {formatListening(listening.seconds)} / {minutesNeeded}m
          </Text>
        </View>
      </View>
    </View>
  );
}

// A room that has no model yet, on the screen's own (theme) background.
export function ComingSoon({ room, dark = true }: { room: RoomEntry; dark?: boolean }) {
  const ink = overlayInk(dark);
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={styles.center}>
        <Glass style={styles.lockCircle} dark={dark}>
          <Ionicons name="construct-outline" size={32} color={ink.text} />
        </Glass>
        <Text style={[styles.lockTitle, { color: ink.text }]}>{room.label}</Text>
        <Text style={[styles.lockText, { color: ink.soft }]}>This room is still being built.</Text>
      </View>
    </View>
  );
}

// Opened from the bottom-right button: listening time for the room's genres and
// its five most-played artists.
export function RoomStatsPanel({
  room,
  listening,
  checking,
  dark = true,
}: {
  room: RoomEntry;
  listening: RoomListening;
  checking: boolean;
  dark?: boolean;
}) {
  const ink = overlayInk(dark);
  const progress = listening.seconds / room.unlockSeconds;
  return (
    <Glass style={styles.panel} dark={dark}>
      <Text style={[styles.panelCaption, { color: ink.soft }]}>Your {room.genreLabel} listening</Text>
      <Text style={[styles.panelTotal, { color: ink.text }]}>
        {checking ? '…' : formatListening(listening.seconds)}
      </Text>

      {!checking &&
        (listening.unlocked ? (
          <View style={styles.unlockedRow}>
            <Ionicons name="lock-open" size={14} color={ACCENT} />
            <Text style={styles.unlockedText}>Room unlocked</Text>
          </View>
        ) : (
          <View style={styles.panelProgress}>
            <ProgressBar value={progress} dark={dark} />
            <Text style={[styles.panelHint, { color: ink.soft }]}>
              {Math.round(room.unlockSeconds / 60)}m to unlock this room
            </Text>
          </View>
        ))}

      <Text style={[styles.panelHeading, { color: ink.text }]}>Top artists</Text>
      {checking ? (
        <Text style={[styles.panelHint, { color: ink.soft }]}>Checking your listening…</Text>
      ) : listening.topArtists.length === 0 ? (
        <Text style={[styles.panelHint, { color: ink.soft }]}>
          No {room.genreLabel} artists in your listening yet.
        </Text>
      ) : (
        listening.topArtists.map((artist, index) => (
          <View key={artist.name} style={styles.artistRow}>
            <Text style={[styles.artistRank, { color: ink.faint }]}>{index + 1}</Text>
            {artist.image ? (
              <Image source={{ uri: artist.image }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: coverTint(artist.name) }]}>
                <Ionicons name="person" size={14} color={COVER_ICON} />
              </View>
            )}
            <Text style={[styles.artistName, { color: ink.text }]} numberOfLines={1}>
              {artist.name}
            </Text>
            <Text style={[styles.artistTime, { color: ink.soft }]}>{formatListening(artist.seconds)}</Text>
          </View>
        ))
      )}
    </Glass>
  );
}

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  loadingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '600',
  },
  lockCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  lockTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
    textTransform: 'capitalize',
  },
  lockText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  lockProgress: {
    alignSelf: 'stretch',
    marginTop: 16,
    gap: 6,
  },
  lockCount: {
    fontSize: 12,
    textAlign: 'center',
  },
  track: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  bar: {
    height: 6,
    borderRadius: 999,
    backgroundColor: ACCENT,
  },
  panel: {
    width: 280,
    borderRadius: 24,
    padding: 18,
  },
  panelCaption: {
    fontSize: 12,
  },
  panelTotal: {
    fontSize: 30,
    fontWeight: '800',
    marginTop: 2,
  },
  panelProgress: {
    marginTop: 8,
    gap: 6,
  },
  panelHint: {
    fontSize: 12,
  },
  unlockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  unlockedText: {
    color: ACCENT,
    fontSize: 13,
    fontWeight: '600',
  },
  panelHeading: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
  },
  artistRank: {
    width: 14,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  artistTime: {
    fontSize: 12,
  },
});

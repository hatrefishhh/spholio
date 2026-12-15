import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeButton } from '@/components/social/ThemeButton';
import { useAppContext } from '@/providers/AppProvider';
import { TYPE } from '@/theme/social-theme';
import { GlassIconButton, GlassSegmented } from './GlassControls';
import { ComingSoon, LoadingPill, LockOverlay, RoomStatsPanel } from './RoomOverlays';
import { RoomViewport, type Insets } from './RoomViewport';
import { ROOMS, type RoomId } from './rooms/catalog';
import { useRoomListening } from './useRoomListening';

// GenreRoom: one full-screen room at a time, switched with the glass control
// under the title. A room unlocks after enough listening to its genres; the
// bottom-right button shows that listening time and the top five artists.
export default function GenreRoomScreen() {
  const theme = useAppContext();
  // Same background and title colour as the other tabs, in both themes.
  const dark = theme.darkMode;
  const background = theme.colors.background;
  const focused = useIsFocused();
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const [roomId, setRoomId] = useState<RoomId>('band');
  const [loadedRooms, setLoadedRooms] = useState<string[]>([]);
  const [statsOpen, setStatsOpen] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [insets, setInsets] = useState<Insets>({ top: 0, bottom: 0 });

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => subscription.remove();
  }, []);

  const visible = focused && appActive;
  const listening = useRoomListening(visible);
  const room = ROOMS.find((entry) => entry.id === roomId) ?? ROOMS[0];
  const roomListening = listening.rooms[room.id];
  const definition = room.definition;
  const loaded = !!definition && loadedRooms.includes(definition.id);
  const locked = !listening.loading && !roomListening.unlocked;

  const onLoaded = useCallback(
    (id: string) => setLoadedRooms((current) => (current.includes(id) ? current : [...current, id])),
    []
  );

  return (
    <View style={[styles.screen, { backgroundColor: background }]}>
      {definition ? (
        <RoomViewport
          room={definition}
          background={background}
          dark={dark}
          active={visible}
          interactive={loaded && !listening.loading && !locked}
          insets={insets}
          resetSignal={resetSignal}
          onLoaded={onLoaded}
        />
      ) : (
        <ComingSoon room={room} dark={dark} />
      )}

      {definition && !loaded && <LoadingPill text={`Loading ${room.label}…`} dark={dark} />}
      {definition && loaded && listening.loading && <LoadingPill text="Checking your listening…" dark={dark} />}
      {/* New artists' genres arrive one per second or so: show progress instead
          of the lock until they are all sorted (the room opens as soon as it unlocks). */}
      {definition && loaded && locked && listening.sorting && (
        <LoadingPill
          text={`Sorting your artists by genre… ${listening.sorting.done}/${listening.sorting.total}`}
          dark={dark}
        />
      )}
      {definition && loaded && locked && !listening.sorting && (
        <LockOverlay room={room} listening={roomListening} dark={dark} />
      )}

      {/* Title and room switcher, over the room */}
      <SafeAreaView
        edges={['top', 'left', 'right']}
        style={styles.top}
        pointerEvents="box-none"
        onLayout={(event) => {
          const top = event.nativeEvent.layout.height;
          setInsets((current) => (current.top === top ? current : { ...current, top }));
        }}
      >
        <View style={styles.headingRow} pointerEvents="box-none">
          <Text style={[styles.title, { color: theme.colors.text }]}>GenreRoom</Text>
          <ThemeButton {...theme} />
        </View>
        <GlassSegmented
          options={ROOMS.map((entry) => ({ value: entry.id, label: entry.label }))}
          value={roomId}
          onChange={(id) => {
            setRoomId(id);
          }}
          dark={dark}
        />
      </SafeAreaView>

      {/* Bottom buttons, kept above the floating tab bar by the safe area */}
      <SafeAreaView
        edges={['bottom', 'left', 'right']}
        style={styles.bottom}
        pointerEvents="box-none"
        onLayout={(event) => {
          const bottom = event.nativeEvent.layout.height;
          setInsets((current) => (current.bottom === bottom ? current : { ...current, bottom }));
        }}
      >
        {/* The panel hangs from this padding-free box, so it always opens above
            the buttons and the same button can close it again. */}
        <View pointerEvents="box-none">
          {statsOpen && (
            <View style={styles.panelSlot} pointerEvents="box-none">
              <RoomStatsPanel room={room} listening={roomListening} checking={listening.loading} dark={dark} />
            </View>
          )}
          <View style={styles.buttonRow} pointerEvents="box-none">
            {definition && loaded && !locked && !listening.loading ? (
              <GlassIconButton
                icon="refresh"
                label="Reset view"
                onPress={() => setResetSignal((n) => n + 1)}
                dark={dark}
              />
            ) : (
              <View />
            )}
            <GlassIconButton
              icon="stats-chart"
              label={statsOpen ? 'Hide your listening' : 'Your listening for this room'}
              selected={statsOpen}
              onPress={() => setStatsOpen((open) => !open)}
              dark={dark}
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 22,
    paddingBottom: 12,
  },
  // Same place as the other tabs' titles (DailySpholio, Album Club, Profile):
  // 28pt under the safe area, title and theme button aligned to the top.
  headingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 28,
    paddingBottom: 14,
  },
  // Same type as the other tabs' titles; the colour comes from the theme.
  title: {
    ...TYPE.title,
  },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  // Above the buttons, without changing the bottom inset the camera uses.
  // Its parent has no padding: React Native resolves a percentage inset
  // against the parent's size without padding, so on the padded safe-area
  // view '100%' fell short and the panel covered the buttons and tab bar.
  panelSlot: {
    position: 'absolute',
    right: 0,
    bottom: '100%',
    paddingBottom: 12,
  },
});

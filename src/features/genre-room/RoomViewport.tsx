/* PanResponder only reads refs inside its callbacks. */
/* eslint-disable react-hooks/refs */
import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { ACESFilmicToneMapping, SRGBColorSpace, type OrthographicCamera } from 'three';

import { lightingFor, RoomLights, RoomModel } from './RoomScene';
import { fitOrbitCamera, type Orbit } from './rooms/fitCamera';
import type { RoomDefinition } from './rooms/types';

// The 3D room filling the screen: orthographic corner view, one-finger orbit,
// pinch zoom, two-finger pan. The camera keeps the whole room between the top and
// bottom overlays (until you zoom in).

const initialOrbit = (): Orbit => ({ azimuth: Math.PI / 4, elevation: 0.62, zoom: 1, panX: 0, panY: 0 });
// Turning stops when you face the back wall (azimuth 0) or the left wall (90°):
// beyond that the outside of a wall would hide the room.
const AZIMUTH = [0, Math.PI / 2] as const;
// From almost level with the floor (walls seen straight on) to almost overhead.
const ELEVATION = [0.05, 1.4] as const;
const ZOOM = [0.8, 5] as const;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export type Insets = { top: number; bottom: number };

// Inside the canvas: a room that fails to load draws nothing and reports the
// error, while the canvas (and the other room) keeps working.
class ModelBoundary extends Component<
  { children: ReactNode; onError: (message: string) => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error.message);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function OrbitCamera({
  orbit,
  room,
  insets,
  metresPerPixelRef,
}: {
  orbit: RefObject<Orbit>;
  room: RoomDefinition;
  insets: Insets;
  /** written each frame, so two-finger drags move the view by the right amount */
  metresPerPixelRef: RefObject<number>;
}) {
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => invalidate(), [size.width, size.height, insets.top, insets.bottom, room, invalidate]);
  useFrame(({ camera }) => {
    if (size.width > 0 && size.height > 0) {
      metresPerPixelRef.current = fitOrbitCamera(camera as OrthographicCamera, room.bounds, orbit.current, {
        width: size.width,
        height: size.height,
        top: insets.top,
        bottom: insets.bottom,
      });
    }
  });
  return null;
}

// Hands Fiber's invalidate() to the gesture handlers outside the canvas, and
// applies the room's exposure.
function CanvasBridge({
  exposure,
  onReady,
}: {
  exposure: number;
  onReady: (invalidate: (() => void) | null) => void;
}) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    onReady(invalidate);
    return () => onReady(null);
  }, [invalidate, onReady]);
  useEffect(() => invalidate(), [exposure, invalidate]);
  useFrame(({ gl }) => {
    if (gl.toneMappingExposure !== exposure) gl.toneMappingExposure = exposure;
  });
  return null;
}

export function RoomViewport({
  room,
  active,
  interactive,
  insets,
  resetSignal,
  onLoaded,
  background,
  dark = false,
}: {
  room: RoomDefinition;
  /** false while the tab is hidden or the app is in the background */
  active: boolean;
  /** false while the room is locked or still loading */
  interactive: boolean;
  insets: Insets;
  /** change it to bring the camera back to the starting view */
  resetSignal: number;
  onLoaded: (roomId: string) => void;
  /** colour behind the room: the app theme's background */
  background: string;
  /** app theme; a room with night lighting uses it in dark mode */
  dark?: boolean;
}) {
  const orbit = useRef(initialOrbit());
  const metresPerPixelRef = useRef(0.01);
  const invalidate = useRef<(() => void) | null>(null);
  const previous = useRef({ count: 0, x: 0, y: 0, distance: 0 });

  // Every room, and every reset, starts from the same corner view.
  useEffect(() => {
    orbit.current = initialOrbit();
    invalidate.current?.();
  }, [room.id, resetSignal]);

  // The canvas only draws on demand: draw again when the theme changes.
  useEffect(() => {
    invalidate.current?.();
  }, [background, dark]);

  const onCanvasReady = useCallback((fn: (() => void) | null) => {
    invalidate.current = fn;
  }, []);
  const handleLoaded = useCallback(() => onLoaded(room.id), [onLoaded, room.id]);
  const [error, setError] = useState<{ roomId: string; message: string } | null>(null);
  const handleError = useCallback((message: string) => setError({ roomId: room.id, message }), [room.id]);

  const gestures = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          previous.current.count = 0;
        },
        onPanResponderMove: ({ nativeEvent: { touches } }) => {
          const count = touches.length;
          if (!count) return;
          // One finger: where it is. Two: the point between them, and how far apart they are.
          const [first, second] = touches;
          const x = count >= 2 ? (first.pageX + second.pageX) / 2 : first.pageX;
          const y = count >= 2 ? (first.pageY + second.pageY) / 2 : first.pageY;
          const distance = count >= 2 ? Math.hypot(first.pageX - second.pageX, first.pageY - second.pageY) : 0;
          const old = previous.current;
          if (count === old.count) {
            const view = orbit.current;
            if (count === 1) {
              view.azimuth = clamp(view.azimuth - (x - old.x) * 0.008, ...AZIMUTH);
              view.elevation = clamp(view.elevation + (y - old.y) * 0.006, ...ELEVATION);
            } else {
              if (old.distance > 0) view.zoom = clamp((view.zoom * distance) / old.distance, ...ZOOM);
              // Both fingers moving together slide the room with them.
              view.panX = (view.panX ?? 0) - (x - old.x) * metresPerPixelRef.current;
              view.panY = (view.panY ?? 0) + (y - old.y) * metresPerPixelRef.current;
            }
            invalidate.current?.();
          }
          previous.current = { count, x, y, distance };
        },
        onPanResponderRelease: () => {
          previous.current.count = 0;
        },
        onPanResponderTerminate: () => {
          previous.current.count = 0;
        },
      }),
    []
  );

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: background }]}>
      {/* Draw only when the view changes, and never while the tab is hidden. */}
      <Canvas
        frameloop={active ? 'demand' : 'never'}
        orthographic
        // manual: the frame is set in metres by OrbitCamera, not from the screen size.
        camera={{ position: [8, 8, 8], near: 0.1, far: 60, manual: true }}
        gl={{ antialias: false, alpha: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.outputColorSpace = SRGBColorSpace;
          // Expo GL may not expose this optional browser extension.
          const forceContextLoss = gl.forceContextLoss.bind(gl);
          gl.forceContextLoss = () => {
            if (gl.extensions.has('WEBGL_lose_context')) forceContextLoss();
          };
        }}
      >
        <CanvasBridge exposure={lightingFor(room, dark).exposure} onReady={onCanvasReady} />
        <OrbitCamera orbit={orbit} room={room} insets={insets} metresPerPixelRef={metresPerPixelRef} />
        <RoomLights room={room} on background={background} dark={dark} />
        <ModelBoundary key={room.id} onError={handleError}>
          <Suspense fallback={null}>
            <RoomModel room={room} dark={dark} onLoaded={handleLoaded} />
          </Suspense>
        </ModelBoundary>
      </Canvas>
      {error?.roomId === room.id && (
        <View style={[StyleSheet.absoluteFill, styles.error]} pointerEvents="none">
          <Text style={styles.errorText}>The room could not be loaded: {error.message}</Text>
        </View>
      )}
      {interactive && (
        <View
          style={StyleSheet.absoluteFill}
          {...gestures.panHandlers}
          accessibilityLabel="Drag with one finger to turn the room, pinch to zoom, drag with two fingers to move"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  error: {
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: '#ff6b6b',
    textAlign: 'center',
  },
});

/* PanResponder only reads refs inside its callbacks. */
/* eslint-disable react-hooks/refs */
import { Canvas, useFrame, useThree } from '@react-three/fiber/native';
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { ACESFilmicToneMapping, SRGBColorSpace, type OrthographicCamera } from 'three';

import { RoomLights, RoomModel } from './RoomScene';
import { fitOrbitCamera, type Orbit } from './rooms/fitCamera';
import type { RoomDefinition } from './rooms/types';

// The 3D room filling the screen: orthographic corner view, one-finger orbit,
// pinch zoom. The camera keeps the whole room between the top and bottom overlays.

const initialOrbit = (): Orbit => ({ azimuth: Math.PI / 4, elevation: 0.62, zoom: 1 });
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

function OrbitCamera({ orbit, room, insets }: { orbit: RefObject<Orbit>; room: RoomDefinition; insets: Insets }) {
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => invalidate(), [size.width, size.height, insets.top, insets.bottom, room, invalidate]);
  useFrame(({ camera }) => {
    if (size.width > 0 && size.height > 0) {
      fitOrbitCamera(camera as OrthographicCamera, room.bounds, orbit.current, {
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
}) {
  const orbit = useRef(initialOrbit());
  const invalidate = useRef<(() => void) | null>(null);
  const previous = useRef({ count: 0, x: 0, y: 0, distance: 0 });

  // Every room, and every reset, starts from the same corner view.
  useEffect(() => {
    orbit.current = initialOrbit();
    invalidate.current?.();
  }, [room.id, resetSignal]);

  // The canvas only draws on demand: draw again when the theme changes colour.
  useEffect(() => {
    invalidate.current?.();
  }, [background]);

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
          const { pageX: x, pageY: y } = touches[0];
          const distance = count >= 2 ? Math.hypot(x - touches[1].pageX, y - touches[1].pageY) : 0;
          const old = previous.current;
          if (count === old.count) {
            if (count === 1) {
              // Stay on the open side of the room: the two walls hide the rest.
              orbit.current.azimuth = clamp(orbit.current.azimuth - (x - old.x) * 0.008, 0.12, 1.45);
              orbit.current.elevation = clamp(orbit.current.elevation + (y - old.y) * 0.006, 0.25, 1.15);
            } else if (old.distance > 0) {
              orbit.current.zoom = clamp((orbit.current.zoom * distance) / old.distance, 0.8, 2.4);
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
        <CanvasBridge exposure={room.lighting.exposure} onReady={onCanvasReady} />
        <OrbitCamera orbit={orbit} room={room} insets={insets} />
        <RoomLights room={room} on background={background} />
        <ModelBoundary key={room.id} onError={handleError}>
          <Suspense fallback={null}>
            <RoomModel room={room} onLoaded={handleLoaded} />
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
          accessibilityLabel="Drag with one finger to turn the room, pinch to zoom"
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

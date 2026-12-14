/* R3F JSX uses Three.js properties, and PanResponder only reads refs in event callbacks. */
/* eslint-disable react/no-unknown-property, react-hooks/refs */
import { useAppContext } from '@/providers/AppProvider';
import { ThemeButton } from '@/components/social/ThemeButton';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber/native';
import { useIsFocused } from 'expo-router';
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { AppState, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ACESFilmicToneMapping, Mesh, OrthographicCamera, SRGBColorSpace } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Metro static assets require a literal require() on native.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ROOM: string = require('../../../assets/models/test/lighting_test_room.glb');
type Orbit = { azimuth: number; elevation: number; zoom: number };
const initialOrbit = (): Orbit => ({ azimuth: Math.PI / 4, elevation: .62, zoom: 1 });
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

class RenderBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state: { error: string | null } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error: error.message }; }
  render() {
    return this.state.error ? <View style={styles.error}><Text style={styles.text}>模型／GL 載入失敗：{this.state.error}</Text><Text style={styles.text}>請確認 Expo Go 與 SDK 58 相容，重新啟動測試分頁。</Text></View> : this.props.children;
  }
}

function Room({ onLoaded }: { onLoaded: () => void }) {
  // Native Fiber patches FileLoader to resolve Metro's numeric asset ID via expo-asset.
  const gltf = useLoader(GLTFLoader, ROOM);
  const scene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return clone;
  }, [gltf.scene]);
  useEffect(() => { onLoaded(); }, [onLoaded]);
  return <primitive object={scene} dispose={null} />;
}

function CameraAndMeter({ orbit, onFps }: { orbit: RefObject<Orbit>; onFps: (fps: number) => void }) {
  const { size } = useThree();
  const meter = useRef({ elapsed: 0, frames: 0 });
  useFrame(({ camera }, delta) => {
    const { azimuth, elevation, zoom } = orbit.current;
    const radius = 12;
    camera.position.set(radius * Math.sin(azimuth) * Math.cos(elevation), 1 + radius * Math.sin(elevation), radius * Math.cos(azimuth) * Math.cos(elevation));
    camera.lookAt(0, 1, 0);
    const ortho = camera as OrthographicCamera;
    const nextZoom = Math.min(size.width, size.height) / 8.8 * zoom;
    if (ortho.zoom !== nextZoom) { ortho.zoom = nextZoom; ortho.updateProjectionMatrix(); }
    meter.current.elapsed += delta;
    meter.current.frames++;
    if (meter.current.elapsed >= 1) {
      onFps(Math.round(meter.current.frames / meter.current.elapsed));
      meter.current = { elapsed: 0, frames: 0 };
    }
  });
  return null;
}

function Lighting({ night, shadows }: { night: boolean; shadows: boolean }) {
  const { scene } = useThree();
  useEffect(() => {
    scene.traverse((object) => {
      if (object instanceof Mesh) {
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => { material.needsUpdate = true; });
      }
    });
  }, [scene, shadows]);
  return <>
    <color attach="background" args={[night ? '#151e30' : '#ddd7ca']} />
    <hemisphereLight args={[night ? '#8aa9e8' : '#dceaff', '#776249', night ? .18 : 1.1]} />
    {/* glTF window is at z=-2.6. Light travels through it towards +Z and down. */}
    {!night && <directionalLight position={[-1.2, 6.4, -8]} intensity={3} color="#fff0d4" castShadow={shadows}
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-4.5} shadow-camera-right={4.5}
      shadow-camera-top={4.5} shadow-camera-bottom={-4.5} shadow-camera-near={.5} shadow-camera-far={22}
      shadow-bias={-.00015} shadow-normalBias={.012} />}
    {night && <spotLight position={[1.7, 2.27, -1.3]} intensity={32} color="#ffbf70"
      angle={.95} penumbra={.45} decay={2} distance={9} castShadow={shadows}
      shadow-mapSize={[1024, 1024]} shadow-camera-near={.1} shadow-camera-far={10}
      shadow-bias={-.00015} shadow-normalBias={.012} />}
  </>;
}

export default function LightingTestScreen() {
  const theme = useAppContext();
  const social = theme.styles;
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [night, setNight] = useState(false);
  const [shadows, setShadows] = useState(true);
  const [fps, setFps] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const orbit = useRef(initialOrbit());
  const previous = useRef({ count: 0, x: 0, y: 0, distance: 0 });
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);
  const gestures = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { previous.current.count = 0; },
    onPanResponderMove: ({ nativeEvent: { touches } }) => {
      const count = touches.length;
      if (!count) return;
      const { pageX: x, pageY: y } = touches[0];
      const distance = count >= 2 ? Math.hypot(x - touches[1].pageX, y - touches[1].pageY) : 0;
      const old = previous.current;
      if (count === old.count) {
        if (count === 1) {
          orbit.current.azimuth -= (x - old.x) * .008;
          orbit.current.elevation = clamp(orbit.current.elevation + (y - old.y) * .006, .2, 1.25);
        } else if (old.distance > 0) {
          orbit.current.zoom = clamp(orbit.current.zoom * distance / old.distance, .65, 2.4);
        }
      }
      previous.current = { count, x, y, distance };
    },
    onPanResponderRelease: () => { previous.current.count = 0; },
    onPanResponderTerminate: () => { previous.current.count = 0; },
  }), []);
  return <SafeAreaView style={social.container} edges={['top', 'left', 'right']}>
    <View style={styles.header}>
      <View style={social.headingRow}><Text style={[social.title, social.headingText]}>GenreRoom</Text><ThemeButton {...theme} /></View>
      <Text style={[social.subtitle, { marginBottom: 0 }]}>{loaded ? 'GLB 已載入 · 3,100 triangles' : '正在載入 GLB…'} · {fps || '—'} FPS</Text>
    </View>
    <View style={styles.viewport}>
      {/* Keep the context while switching tabs; stop all frame work when hidden. */}
      <RenderBoundary><Canvas frameloop={focused && active ? 'always' : 'never'} orthographic camera={{ position: [8, 8, 8], near: .1, far: 60 }}
        shadows={shadows ? "percentage" : false} gl={{ antialias: false, alpha: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.toneMappingExposure = 1;
          gl.outputColorSpace = SRGBColorSpace;
          // R3F disposes GPU resources before requesting context loss. Expo GL
          // may not expose this optional browser extension; do not request it then.
          const forceContextLoss = gl.forceContextLoss.bind(gl);
          gl.forceContextLoss = () => {
            if (gl.extensions.has('WEBGL_lose_context')) forceContextLoss();
          };
        }}>
        <CameraAndMeter orbit={orbit} onFps={setFps} />
        <Lighting night={night} shadows={shadows} />
        <Suspense fallback={null}><Room onLoaded={() => setLoaded(true)} /></Suspense>
      </Canvas></RenderBoundary>
      <View style={StyleSheet.absoluteFill} {...gestures.panHandlers} accessibilityLabel="單指拖曳旋轉，雙指縮放房間" />
    </View>
    <View style={styles.controls}>
      <Pressable accessibilityRole="button" onPress={() => setNight(!night)} style={[social.publishButton, styles.controlButton]}><Text style={social.publishButtonText}>{night ? '夜晚 → 白天' : '白天 → 夜晚'}</Text></Pressable>
      <Pressable accessibilityRole="switch" accessibilityState={{ checked: shadows }} onPress={() => setShadows(!shadows)} style={[social.publishButton, styles.controlButton]}><Text style={social.publishButtonText}>陰影 {shadows ? '開' : '關'}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => { orbit.current = initialOrbit(); }} style={[social.publishButton, styles.controlButton]}><Text style={social.publishButtonText}>重設視角</Text></Pressable>
    </View>
    <Text style={[styles.hint, { color: theme.colors.muted }]}>單指旋轉 · 雙指縮放 · 目標 30 FPS 以上{ '\n' }觀察窗框十字投影與球體高光；FPS 為畫面迴圈估計值。</Text>
  </SafeAreaView>;
}

const styles = StyleSheet.create({

  header: { paddingHorizontal: 22, paddingTop: 22, paddingBottom: 12 },


  viewport: { flex: 1, minHeight: 240 },
  controls: { flexDirection: 'row', gap: 8, padding: 12, justifyContent: 'center', flexWrap: 'wrap' },
  controlButton: { minHeight: 44, justifyContent: 'center' },

  hint: { textAlign: 'center', paddingHorizontal: 12, paddingBottom: 16, fontSize: 12, lineHeight: 19 },
  error: { padding: 24 },
  text: { color: '#9c302b', marginBottom: 12 },
});


/* R3F JSX uses Three.js properties, and PanResponder only reads refs in event callbacks. */
/* eslint-disable react/no-unknown-property, react-hooks/refs */
import { ThemeButton } from '@/components/social/ThemeButton';
import { useAppContext } from '@/providers/AppProvider';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber/native';
import { useIsFocused } from 'expo-router';
import type { ReactNode, RefObject } from 'react';
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  Dimensions,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ACESFilmicToneMapping,
  Mesh,
  OrthographicCamera,
  SRGBColorSpace,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { supabase } from '../../../lib/supabase';

// Metro static assets require a literal require() on native.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ROOM: string = require('../../../assets/models/test/lighting_test_room.glb');

type Orbit = {
  azimuth: number;
  elevation: number;
  zoom: number;
};

type ArtistUnlock = {
  name: string;
  seconds: number;
  unlocked: boolean;
};

type GenreUnlock = {
  name: string;
  seconds: number;
  unlocked: boolean;
};  

const UNLOCK_SECONDS = 10 * 60 * 60;

const initialOrbit = (): Orbit => ({
  azimuth: Math.PI / 4,
  elevation: 0.62,
  zoom: 1,
});

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

class RenderBoundary extends Component<
  { children: ReactNode },
  { error: string | null }
> {
  state: { error: string | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }

  render() {
    return this.state.error ? (
      <View style={styles.error}>
        <Text style={styles.text}>
          模型／GL 載入失敗：{this.state.error}
        </Text>
        <Text style={styles.text}>
          請確認 Expo Go 與 SDK 58 相容，重新啟動測試分頁。
        </Text>
      </View>
    ) : (
      this.props.children
    );
  }
}

function Room({ onLoaded }: { onLoaded: () => void }) {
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

  useEffect(() => {
    onLoaded();
  }, [onLoaded]);

  return <primitive object={scene} dispose={null} />;
}

function CameraAndMeter({
  orbit,
  onFps,
}: {
  orbit: RefObject<Orbit>;
  onFps: (fps: number) => void;
}) {
  const { size } = useThree();
  const meter = useRef({ elapsed: 0, frames: 0 });

  useFrame(({ camera }, delta) => {
    const { azimuth, elevation, zoom } = orbit.current;
    const radius = 12;

    camera.position.set(
      radius * Math.sin(azimuth) * Math.cos(elevation),
      1 + radius * Math.sin(elevation),
      radius * Math.cos(azimuth) * Math.cos(elevation),
    );

    camera.lookAt(0, 1, 0);

    const ortho = camera as OrthographicCamera;
    const nextZoom = Math.min(size.width, size.height) / 8.8 * zoom;

    if (ortho.zoom !== nextZoom) {
      ortho.zoom = nextZoom;
      ortho.updateProjectionMatrix();
    }

    meter.current.elapsed += delta;
    meter.current.frames++;

    if (meter.current.elapsed >= 1) {
      onFps(Math.round(meter.current.frames / meter.current.elapsed));
      meter.current = { elapsed: 0, frames: 0 };
    }
  });

  return null;
}

function Lighting({
  night,
  shadows,
}: {
  night: boolean;
  shadows: boolean;
}) {
  const { scene } = useThree();

  useEffect(() => {
    scene.traverse((object) => {
      if (object instanceof Mesh) {
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          material.needsUpdate = true;
        });
      }
    });
  }, [scene, shadows]);

  return (
    <>
      <color attach="background" args={[night ? '#151e30' : '#ddd7ca']} />

      <hemisphereLight
        args={[
          night ? '#8aa9e8' : '#dceaff',
          '#776249',
          night ? 0.18 : 1.1,
        ]}
      />

      {!night && (
        <directionalLight
          position={[-1.2, 6.4, -8]}
          intensity={3}
          color="#fff0d4"
          castShadow={shadows}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-4.5}
          shadow-camera-right={4.5}
          shadow-camera-top={4.5}
          shadow-camera-bottom={-4.5}
          shadow-camera-near={0.5}
          shadow-camera-far={22}
          shadow-bias={-0.00015}
          shadow-normalBias={0.012}
        />
      )}

      {night && (
        <spotLight
          position={[1.7, 2.27, -1.3]}
          intensity={32}
          color="#ffbf70"
          angle={0.95}
          penumbra={0.45}
          decay={2}
          distance={9}
          castShadow={shadows}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-near={0.1}
          shadow-camera-far={10}
          shadow-bias={-0.00015}
          shadow-normalBias={0.012}
        />
      )}
    </>
  );
}

export default function LightingTestScreen() {
  const theme = useAppContext();
  const social = theme.styles;
  const focused = useIsFocused();

  const [active, setActive] = useState(
    AppState.currentState === 'active',
  );
  const [night, setNight] = useState(false);
  const [shadows, setShadows] = useState(true);
  const [fps, setFps] = useState(0);
  const [loaded, setLoaded] = useState(false);

  const [unlocks, setUnlocks] = useState<ArtistUnlock[]>([]);
  const [genreUnlocks, setGenreUnlocks] = useState<GenreUnlock[]>([]);
  const [unlockLoading, setUnlockLoading] = useState(true);
  // 載入藝人聆聽時間與解鎖進度
  useEffect(() => {
    const loadUnlocks = async () => {
      try {
        setUnlockLoading(true);

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        if (!user) {
          setUnlocks([]);
          setGenreUnlocks([]);
          return;
        }

        const { data, error } = await supabase
          .from('spotify_listening_sessions')
          .select('artist_name, listened_seconds')
          .eq('user_id', user.id);

        if (error) throw error;

        
const artistMap = new Map<string, ArtistUnlock>();

(data ?? []).forEach((item) => {
  const names = item.artist_name?.split(',') ?? [];
  const seconds = Math.max(
    0,
    Number(item.listened_seconds) || 0
  );

  names.forEach((rawName) => {
    const name = rawName.trim();
    if (!name) return;

    const key = name.toLowerCase();
    const existing = artistMap.get(key);

    if (existing) {
      existing.seconds += seconds;
    } else {
      artistMap.set(key, {
        name,
        seconds,
        unlocked: false,
      });
    }
  });
});

// 藝人解鎖進度
const result = Array.from(artistMap.values())
  .map((artist) => ({
    ...artist,
    unlocked: artist.seconds >= UNLOCK_SECONDS,
  }))
  .sort((a, b) => b.seconds - a.seconds);

setUnlocks(result);

// 取得聆聽時間最高的前 30 位藝人，查詢其曲風
const topArtists = result.slice(0, 30);
const genreMap = new Map<string, number>();

for (let i = 0; i < topArtists.length; i += 3) {
  const batch = topArtists.slice(i, i + 3);

  const { data: response, error: genreError } =
    await supabase.functions.invoke('spotify-connect', {
      body: {
        action: 'artist-images',
        names: batch.map((artist) => artist.name),
      },
    });

  if (genreError) {
    console.error('取得曲風失敗：', genreError);
    continue;
  }

  const returnedArtists = response?.artists ?? [];

  returnedArtists.forEach(
    (artist: {
      name: string;
      genres?: string[];
    }) => {
      const artistStat = batch.find(
        (item) =>
          item.name.toLowerCase() === artist.name.toLowerCase()
      );

      if (!artistStat) return;

      (artist.genres ?? []).forEach((rawGenre) => {
        const genre = rawGenre.trim();
        if (!genre) return;

        const key = genre.toLowerCase();

        genreMap.set(
          key,
          (genreMap.get(key) ?? 0) + artistStat.seconds
        );
      });
    }
  );
}

// 曲風解鎖進度
const genreResult = Array.from(genreMap.entries())
  .map(([name, seconds]) => ({
    name,
    seconds,
    unlocked: seconds >= UNLOCK_SECONDS,
  }))
  .sort((a, b) => b.seconds - a.seconds);

setGenreUnlocks(genreResult);

      } catch (error) {
        console.error('載入藝人解鎖進度失敗：', error);
      } finally {
        setUnlockLoading(false);
      }
    };

    if (focused && active) {
      loadUnlocks();
    }
  }, [focused, active]);

  const orbit = useRef(initialOrbit());

  const previous = useRef({
    count: 0,
    x: 0,
    y: 0,
    distance: 0,
  });

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
    });

    return () => subscription.remove();
  }, []);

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

          const distance =
            count >= 2
              ? Math.hypot(
                  x - touches[1].pageX,
                  y - touches[1].pageY,
                )
              : 0;

          const old = previous.current;

          if (count === old.count) {
            if (count === 1) {
              orbit.current.azimuth -= (x - old.x) * 0.008;

              orbit.current.elevation = clamp(
                orbit.current.elevation + (y - old.y) * 0.006,
                0.2,
                1.25,
              );
            } else if (old.distance > 0) {
              orbit.current.zoom = clamp(
                orbit.current.zoom * distance / old.distance,
                0.65,
                2.4,
              );
            }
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
    [],
  );

  return (
    <SafeAreaView
      style={social.container}
      edges={['top', 'left', 'right']}
    >
      {/* 整個頁面一起上下滑動 */}
      <ScrollView
        style={styles.pageScroll}
        contentContainerStyle={styles.pageContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={social.headingRow}>
            <Text style={[social.title, social.headingText]}>
              GenreRoom
            </Text>
            <ThemeButton {...theme} />
          </View>

          <Text style={[social.subtitle, { marginBottom: 0 }]}>
            {loaded ? 'GLB 已載入 · 3,100 triangles' : '正在載入 GLB…'}
            {' · '}
            {fps || '—'} FPS
          </Text>
        </View>

        {/* 固定高度，避免解鎖列表壓縮房間 */}
        <View style={styles.viewport}>
          <RenderBoundary>
            <Canvas
              frameloop={focused && active ? 'always' : 'never'}
              orthographic
              camera={{
                position: [8, 8, 8],
                near: 0.1,
                far: 60,
              }}
              shadows={shadows ? 'percentage' : false}
              gl={{
                antialias: false,
                alpha: false,
              }}
              onCreated={({ gl }) => {
                gl.toneMapping = ACESFilmicToneMapping;
                gl.toneMappingExposure = 1;
                gl.outputColorSpace = SRGBColorSpace;

                const forceContextLoss = gl.forceContextLoss.bind(gl);

                gl.forceContextLoss = () => {
                  if (gl.extensions.has('WEBGL_lose_context')) {
                    forceContextLoss();
                  }
                };
              }}
            >
              <CameraAndMeter orbit={orbit} onFps={setFps} />
              <Lighting night={night} shadows={shadows} />

              <Suspense fallback={null}>
                <Room onLoaded={() => setLoaded(true)} />
              </Suspense>
            </Canvas>
          </RenderBoundary>

          <View
            style={StyleSheet.absoluteFill}
            {...gestures.panHandlers}
            accessibilityLabel="單指拖曳旋轉，雙指縮放房間"
          />
        </View>

        {/* 房間控制按鈕 */}
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setNight(!night)}
            style={[social.publishButton, styles.controlButton]}
          >
            <Text style={social.publishButtonText}>
              {night ? '夜晚 → 白天' : '白天 → 夜晚'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: shadows }}
            onPress={() => setShadows(!shadows)}
            style={[social.publishButton, styles.controlButton]}
          >
            <Text style={social.publishButtonText}>
              陰影 {shadows ? '開' : '關'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => {
              orbit.current = initialOrbit();
            }}
            style={[social.publishButton, styles.controlButton]}
          >
            <Text style={social.publishButtonText}>
              重設視角
            </Text>
          </Pressable>
        </View>

        {/* 房間解鎖進度 */}
        <View style={styles.unlockSection}>
          <Text style={styles.unlockTitle}>房間解鎖</Text>

          <Text style={styles.unlockSubtitle}>
            累積聆聽時間，解鎖專屬房間裝飾
          </Text>

          {unlockLoading ? (
            <Text style={styles.hint}>載入中...</Text>
          ) : unlocks.length === 0 ? (
            <Text style={styles.hint}>
              目前還沒有聆聽紀錄
            </Text>
          ) : (
            unlocks.map((artist) => {
              const hours = Math.floor(artist.seconds / 3600);
              const minutes = Math.floor(
                (artist.seconds % 3600) / 60,
              );

              const progress = Math.min(
                (artist.seconds / UNLOCK_SECONDS) * 100,
                100,
              );

              return (
                <View
                  key={artist.name}
                  style={styles.unlockItem}
                >
                  <View style={styles.unlockInfo}>
                    <Text style={styles.unlockName}>
                      {artist.name}
                    </Text>

                    <Text style={styles.unlockTime}>
                      {hours} 小時 {minutes} 分鐘 ·{' '}
                      {artist.unlocked ? '已解鎖' : '10 小時解鎖'}
                    </Text>
                  </View>

                  <View style={styles.progressBackground}>
                    <View
                      style={[
                        styles.progressBar,
                        { width: `${progress}%` },
                      ]}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>

<View style={styles.genreSection}>
  <Text style={styles.unlockTitle}>曲風解鎖</Text>

  <Text style={styles.unlockSubtitle}>
    累積不同曲風的聆聽時間，解鎖專屬裝飾
  </Text>

  {genreUnlocks.length === 0 ? (
    <Text style={styles.hint}>
      目前尚未取得曲風資料
    </Text>
  ) : (
    genreUnlocks.map((genre) => {
      const hours = Math.floor(genre.seconds / 3600);
      const minutes = Math.floor(
        (genre.seconds % 3600) / 60
      );

      const progress = Math.min(
        (genre.seconds / UNLOCK_SECONDS) * 100,
        100
      );

      return (
        <View key={genre.name} style={styles.unlockItem}>
          <View style={styles.unlockInfo}>
            <Text style={styles.unlockName}>
              {genre.name}
            </Text>

            <Text style={styles.unlockTime}>
              {hours} 小時 {minutes} 分鐘 ·{' '}
              {genre.unlocked ? '已解鎖' : '10 小時解鎖'}
            </Text>
          </View>

          <View style={styles.progressBackground}>
            <View
              style={[
                styles.progressBar,
                { width: `${progress}%` },
              ]}
            />
          </View>
        </View>
      );
    })
  )}
</View>

        <Text
          style={[
            styles.hint,
            { color: theme.colors.muted },
          ]}
        >
          單指旋轉 · 雙指縮放 · 目標 30 FPS 以上
          {'\n'}
          觀察窗框十字投影與球體高光；FPS 為畫面迴圈估計值。
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pageScroll: {
    flex: 1,
  },

  pageContent: {
    paddingBottom: 24,
  },

  header: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 12,
  },

  viewport: {
    height: Math.max(
      Dimensions.get('window').height * 0.58,
      360,
    ),
  },

  controls: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },

  controlButton: {
    minHeight: 44,
    justifyContent: 'center',
  },

  hint: {
    textAlign: 'center',
    paddingHorizontal: 12,
    paddingBottom: 16,
    fontSize: 12,
    lineHeight: 19,
  },

  error: {
    padding: 24,
  },

  text: {
    color: '#9c302b',
    marginBottom: 12,
  },

  unlockSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },

  unlockTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },

  unlockSubtitle: {
    fontSize: 12,
    color: '#999999',
    marginBottom: 16,
  },

  unlockItem: {
    marginBottom: 16,
  },

  unlockInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },

  unlockName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    marginRight: 8,
  },

  unlockTime: {
    fontSize: 12,
    color: '#aaaaaa',
  },

  progressBackground: {
    height: 7,
    backgroundColor: '#333333',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressBar: {
    height: 7,
    backgroundColor: '#d6b36a',
    borderRadius: 10,
  },
  genreSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#444444',
  },
});

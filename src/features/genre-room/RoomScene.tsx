/* R3F JSX uses Three.js property names. */
/* eslint-disable react/no-unknown-property */
import { useFrame, useLoader, useThree } from '@react-three/fiber/native';
import { useEffect, useMemo } from 'react';
import { AnimationMixer, Object3D, type Material, type Mesh, type MeshStandardMaterial } from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

import type { FixturePart, RoomLight, Vec3 } from './rooms/rockRoomLighting';
import type { RoomDefinition, RoomLighting } from './rooms/types';

// While something in the room moves, redraw about this often (the canvas
// otherwise draws only when the view changes).
const ANIMATION_FPS = 30;

/** The lighting for the app theme: a room may have its own for dark mode. */
export const lightingFor = (room: RoomDefinition, dark: boolean): RoomLighting =>
  dark && room.nightLighting ? room.nightLighting : room.lighting;

// Loads the room shell and every piece of furniture, placed as in the layout.
// `dark` picks the theme's version of the room: glowing materials (lighting.glow)
// and the parts named *__night / *__day.
export function RoomModel({
  room,
  dark = false,
  onLoaded,
}: {
  room: RoomDefinition;
  dark?: boolean;
  onLoaded: () => void;
}) {
  const { layout, files } = room;
  const paths = useMemo(
    () => [layout.environment.file, ...layout.items.map((item) => item.file)],
    [layout]
  );
  // Native Fiber resolves Metro asset ids through expo-asset.
  const gltfs = useLoader(GLTFLoader, paths.map((path) => files[path]) as unknown as string[]) as GLTF[];

  const { objects, mixers } = useMemo(() => {
    const shell = gltfs[0].scene.clone(true);
    shell.position.set(...layout.environment.position);
    const mixers: AnimationMixer[] = [];
    const furniture = layout.items.map((item, index) => {
      const gltf = gltfs[index + 1];
      const object = gltf.scene.clone(true);
      object.position.set(...item.position);
      object.rotation.y = item.rotationY;
      object.scale.setScalar(item.scale);
      // Animations stored in the model (e.g. the J-pop room's spinning record) loop forever.
      if (gltf.animations.length > 0) {
        const mixer = new AnimationMixer(object);
        for (const clip of gltf.animations) mixer.clipAction(clip).play();
        mixers.push(mixer);
      }
      return object;
    });
    return { objects: [shell, ...furniture], mixers };
  }, [gltfs, layout]);

  useEffect(() => {
    onLoaded();
  }, [onLoaded]);

  const invalidate = useThree((state) => state.invalidate);
  const glow = lightingFor(room, dark).glow;
  useEffect(() => {
    for (const root of objects) {
      root.traverse((node) => {
        if (node.name.endsWith('__night')) node.visible = dark;
        else if (node.name.endsWith('__day')) node.visible = !dark;
        if (!glow || !(node as Mesh).isMesh) return;
        for (const material of ([] as Material[]).concat((node as Mesh).material)) {
          const prefix = Object.keys(glow).find((key) => material.name.startsWith(key));
          if (prefix !== undefined && 'emissiveIntensity' in material) {
            (material as MeshStandardMaterial).emissiveIntensity = glow[prefix];
          }
        }
      });
    }
    invalidate();
  }, [objects, dark, glow, invalidate]);

  useFrame((_, delta) => {
    // After a pause (tab hidden), skip ahead instead of jumping a long way.
    for (const mixer of mixers) mixer.update(Math.min(delta, 0.1));
  });
  useEffect(() => {
    if (mixers.length === 0) return;
    const timer = setInterval(() => invalidate(), 1000 / ANIMATION_FPS);
    return () => clearInterval(timer);
  }, [mixers, invalidate]);

  return (
    <>
      {objects.map((object, index) => (
        <primitive key={index} object={object} dispose={null} />
      ))}
    </>
  );
}

function resolvePosition(light: RoomLight, room: RoomDefinition): Vec3 {
  if (light.kind === 'point' && light.attachTo) {
    const anchor = room.layout.items.find((item) => item.instanceId === light.attachTo);
    if (anchor) {
      return [
        anchor.position[0] + light.position[0],
        anchor.position[1] + light.position[1],
        anchor.position[2] + light.position[2],
      ];
    }
  }
  return light.position;
}

function DirectionalLight({ light }: { light: Extract<RoomLight, { kind: 'directional' }> }) {
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.set(...light.target);
    return object;
  }, [light.target]);

  return (
    <>
      <primitive object={target} />
      <directionalLight position={light.position} target={target} color={light.color} intensity={light.intensity} />
    </>
  );
}

function SpotLight({ light }: { light: Extract<RoomLight, { kind: 'spot' }> }) {
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.set(...light.target);
    return object;
  }, [light.target]);

  return (
    <>
      <primitive object={target} />
      <spotLight
        position={light.position}
        target={target}
        color={light.color}
        intensity={light.intensity}
        distance={light.distance}
        angle={light.angle}
        penumbra={light.penumbra}
        decay={2}
      />
    </>
  );
}

// Every light comes from a lamp in the room (or the sky); `on` switches them all.
// `background` replaces the room's own backdrop colour (GenreRoom passes the
// app theme's background so the room sits on the same colour as other tabs).
// `dark` picks the room's dark-mode lighting when it has one.
export function RoomLights({
  room,
  on,
  background,
  dark = false,
}: {
  room: RoomDefinition;
  on: boolean;
  background?: string;
  dark?: boolean;
}) {
  const lighting = lightingFor(room, dark);
  return (
    <>
      <color attach="background" args={[background ?? lighting.background]} />
      <hemisphereLight
        args={[lighting.hemisphere.sky, lighting.hemisphere.ground, lighting.hemisphere.intensity]}
      />
      {on &&
        lighting.lights.map((light) =>
          light.kind === 'spot' ? (
            <SpotLight key={light.id} light={light} />
          ) : light.kind === 'directional' ? (
            <DirectionalLight key={light.id} light={light} />
          ) : (
            <pointLight
              key={light.id}
              position={resolvePosition(light, room)}
              color={light.color}
              intensity={light.intensity}
              distance={light.distance}
              decay={2}
            />
          )
        )}
      {lighting.fixtures.map((part, index) => (
        <Fixture key={index} part={part} on={on} />
      ))}
    </>
  );
}

function Fixture({ part, on }: { part: FixturePart; on: boolean }) {
  return (
    <mesh position={part.position} rotation={part.rotation ?? [0, 0, 0]}>
      {part.shape === 'sphere' && <sphereGeometry args={[part.size[0], 20, 14]} />}
      {part.shape === 'box' && <boxGeometry args={[part.size[0], part.size[1], part.size[2]]} />}
      {part.shape === 'cylinder' && (
        <cylinderGeometry args={[part.size[0], part.size[1], part.size[2], 16]} />
      )}
      <meshStandardMaterial
        color={part.color}
        emissive={part.emissive ?? '#000000'}
        emissiveIntensity={on ? (part.emissiveIntensity ?? 0) : 0}
        roughness={0.8}
      />
    </mesh>
  );
}

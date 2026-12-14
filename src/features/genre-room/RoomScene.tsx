/* R3F JSX uses Three.js property names. */
/* eslint-disable react/no-unknown-property */
import { useLoader } from '@react-three/fiber/native';
import { useEffect, useMemo } from 'react';
import { Object3D } from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

import type { FixturePart, RoomLight, Vec3 } from './rooms/rockRoomLighting';
import type { RoomDefinition } from './rooms/types';

// Loads the room shell and every piece of furniture, placed as in the layout.
export function RoomModel({ room, onLoaded }: { room: RoomDefinition; onLoaded: () => void }) {
  const { layout, files } = room;
  const paths = useMemo(
    () => [layout.environment.file, ...layout.items.map((item) => item.file)],
    [layout]
  );
  // Native Fiber resolves Metro asset ids through expo-asset.
  const gltfs = useLoader(GLTFLoader, paths.map((path) => files[path]) as unknown as string[]) as GLTF[];

  const objects = useMemo(() => {
    const shell = gltfs[0].scene.clone(true);
    shell.position.set(...layout.environment.position);
    const furniture = layout.items.map((item, index) => {
      const object = gltfs[index + 1].scene.clone(true);
      object.position.set(...item.position);
      object.rotation.y = item.rotationY;
      object.scale.setScalar(item.scale);
      return object;
    });
    return [shell, ...furniture];
  }, [gltfs, layout]);

  useEffect(() => {
    onLoaded();
  }, [onLoaded]);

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

// Every light comes from a lamp in the room; `on` switches them all.
// `background` replaces the room's own backdrop colour (GenreRoom passes the
// app theme's background so the room sits on the same colour as other tabs).
export function RoomLights({
  room,
  on,
  background,
}: {
  room: RoomDefinition;
  on: boolean;
  background?: string;
}) {
  const { lighting } = room;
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

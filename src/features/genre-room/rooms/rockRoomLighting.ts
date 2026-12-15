// Lighting for the band room (Rock Room), matched to the teammate's design
// image 聽團design.png: a dark, moody room lit only by its own lamps.
// Plain data (no React, no assets) so it can be shared with previews.
//
// Coordinates are three.js / glTF metres (see rock_room_layout.json):
// +Y up, floor at y = 0, left wall at x = -1.83, back wall at z = -1.83.

export type Vec3 = [number, number, number];

export type RoomLight =
  | {
      kind: 'point';
      id: string;
      /** placed relative to this layout item (instanceId) when set */
      attachTo?: string;
      position: Vec3;
      color: string;
      /** candela (three.js physical units) */
      intensity: number;
      /** metres; the light fades to zero here */
      distance: number;
    }
  | {
      kind: 'spot';
      id: string;
      position: Vec3;
      target: Vec3;
      color: string;
      intensity: number;
      distance: number;
      /** half-angle of the cone, radians */
      angle: number;
      penumbra: number;
    }
  | {
      /** sunlight or moonlight: parallel rays from `position` towards `target` */
      kind: 'directional';
      id: string;
      position: Vec3;
      target: Vec3;
      color: string;
      /** lux (three.js physical units) */
      intensity: number;
    };

export type FixturePart = {
  shape: 'sphere' | 'box' | 'cylinder';
  position: Vec3;
  /** sphere: [radius]; box: [w, h, d]; cylinder: [radiusTop, radiusBottom, height] */
  size: number[];
  rotation?: Vec3;
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
};

// Colour temperatures used below (approximate sRGB):
// 2300 K #ffad47 · 2700 K #ffbf7a · 3000 K #ffcf8f · 3500 K #ffdcb0 · 7500 K #a9c4ff
//
// Positions come from the lamps in the teammate's assembled scene
// (Rock_Room_test1.blend); intensities are tuned by eye to the design image.
const TRACK_SPOT = { color: '#ffdcb0', intensity: 9, distance: 3.5, angle: 0.43, penumbra: 0.55 } as const;
const trackSpot = (id: string, x: number): RoomLight => ({
  kind: 'spot',
  id,
  // The four heads of track_light.glb, tilted 11° away from the back wall.
  position: [x, 2.387, -1.768],
  target: [x, 0.915, -1.478],
  ...TRACK_SPOT,
});

export const ROCK_ROOM_LIGHTING = {
  background: '#231b2c',
  exposure: 1,
  // Very low skylight so the corners don't go pitch black.
  hemisphere: { sky: '#4a3f63', ground: '#1d1610', intensity: 0.7 },
  lights: [
    // Floor lamp beside the monitor (lamp.glb). Position is added to the
    // lamp's own placement from rock_room_layout.json.
    { kind: 'point', id: 'floor-lamp', attachTo: 'lamp-1', position: [0, 0.5, 0], color: '#ffad47', intensity: 3.5, distance: 3 },
    // Paper lantern near the back corner (paper_lantern.glb): the main warm light.
    { kind: 'point', id: 'paper-lantern', position: [-1.148, 2.04, -1.225], color: '#ffbf7a', intensity: 10, distance: 5.5 },
    // Glass pendant over the lounge chair (glass_pendant.glb).
    { kind: 'point', id: 'glass-pendant', position: [-1.5, 2.2, 1.691], color: '#ffcf8f', intensity: 7, distance: 3 },
    // Four-head track light on the back wall (track_light.glb).
    trackSpot('track-spot-1', -0.509),
    trackSpot('track-spot-2', -0.184),
    trackSpot('track-spot-3', 0.146),
    trackSpot('track-spot-4', 0.471),
    // Magenta glow from the RGB PC and a cool glow from the monitor.
    { kind: 'point', id: 'pc-glow', position: [0.24, 0.35, -1.22], color: '#d45cff', intensity: 0.8, distance: 1.8 },
    { kind: 'point', id: 'monitor-glow', position: [1.16, 0.55, -1.2], color: '#a9c4ff', intensity: 0.8, distance: 1.8 },
  ] satisfies RoomLight[],
  // Every lamp is modelled now, so no stand-in fixtures are drawn.
  fixtures: [] as FixturePart[],
};

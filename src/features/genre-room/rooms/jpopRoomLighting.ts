// Lighting for the J-pop room, matched to the concept: a lazy afternoon in light
// mode (sun through the left-wall window) and a warm night in dark mode (lamps,
// candles and string lights). Positions are the glowing parts of the furniture,
// in three.js metres as in jpop_room_layout.json (left wall x = -2, back wall z = -2).
import type { FixturePart, RoomLight } from './rockRoomLighting';
import type { RoomLighting } from './types';

// Where the sun (and at night the moon) comes in: through the window on the left wall.
const SKY: Pick<Extract<RoomLight, { kind: 'directional' }>, 'position' | 'target'> = {
  position: [-7, 4.6, -1.5],
  target: [0, 0, 0.3],
};
// A soft fill from the viewer's side so the walls read warm, not grey.
const FILL: Pick<Extract<RoomLight, { kind: 'directional' }>, 'position' | 'target'> = {
  position: [6, 5, 8],
  target: [0, 0, 0],
};

export const JPOP_ROOM_LIGHTING: RoomLighting = {
  background: '#f6f4fb',
  exposure: 1,
  hemisphere: { sky: '#fff3e2', ground: '#e0cbb0', intensity: 1.35 },
  lights: [
    { kind: 'directional', id: 'afternoon-sun', ...SKY, color: '#ffc98f', intensity: 3.4 },
    { kind: 'directional', id: 'warm-fill', ...FILL, color: '#ffe4c4', intensity: 0.55 },
  ] satisfies RoomLight[],
  fixtures: [] as FixturePart[],
  // Lamps are off in the afternoon; the string-light bulbs keep a faint glow.
  glow: {
    Glow_TableLamp: 0.05,
    Glow_FloorLamp: 0.04,
    Glow_MushroomLamp: 0.05,
    Glow_StringBulb: 0.25,
    Glow_KeyboardScreen: 0.1,
    Glow_PictureLight: 0,
    Glow_CandleFlame: 0,
  },
};

export const JPOP_ROOM_NIGHT_LIGHTING: RoomLighting = {
  background: '#000000',
  exposure: 1.25,
  hemisphere: { sky: '#3b3352', ground: '#24170f', intensity: 0.55 },
  lights: [
    { kind: 'directional', id: 'moonlight', ...SKY, color: '#8ea4ff', intensity: 0.45 },
    { kind: 'directional', id: 'warm-fill', ...FILL, color: '#ffb27a', intensity: 0.32 },
    // Paper floor lamp by the window (jpop_floor_lamp.glb): the main light.
    { kind: 'point', id: 'floor-lamp', position: [-1.78, 1.45, -0.98], color: '#ffb466', intensity: 3.4, distance: 5.5 },
    // Table lamp on the credenza and the mushroom lamp on the liquor cabinet.
    { kind: 'point', id: 'table-lamp', position: [1.152, 0.78, -1.74], color: '#ffbd73', intensity: 2.2, distance: 3.2 },
    { kind: 'point', id: 'mushroom-lamp', position: [-0.5, 1.12, -1.8], color: '#ffb466', intensity: 1.8, distance: 3 },
    // The three scented candles on the coffee table, as one light.
    { kind: 'point', id: 'candles', position: [0.33, 0.46, 0.17], color: '#ffae55', intensity: 2.2, distance: 2.6 },
    // String lights along the back and the left wall, one light per strand.
    { kind: 'point', id: 'string-back', position: [0, 2.35, -1.7], color: '#ffbf75', intensity: 2.4, distance: 4 },
    { kind: 'point', id: 'string-left', position: [-1.7, 2.4, 0], color: '#ffbf75', intensity: 2.4, distance: 4 },
    // Brass picture light over the album wall.
    {
      kind: 'spot',
      id: 'picture-light',
      position: [0.6, 2.0, -1.88],
      target: [0.6, 1.58, -2],
      color: '#ffcf8a',
      intensity: 2.5,
      distance: 1.6,
      angle: 0.7,
      penumbra: 0.6,
    },
  ] satisfies RoomLight[],
  fixtures: [] as FixturePart[],
  glow: {
    Glow_TableLamp: 1.6,
    Glow_FloorLamp: 1.5,
    Glow_MushroomLamp: 1.8,
    Glow_StringBulb: 2.6,
    Glow_KeyboardScreen: 0.8,
    Glow_PictureLight: 0.6,
    Glow_CandleFlame: 2.5,
  },
};

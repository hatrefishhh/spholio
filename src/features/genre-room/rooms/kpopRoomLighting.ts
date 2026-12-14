// Lighting for the K-pop room, matched to the teammate's design image
// kpop_Room.png: a soft pink bedroom lit by its lamps and LED strips.
// Light positions are the glowing parts of the furniture (lamp shades, LED
// strip, light stick), in three.js metres as in kpop_room_layout.json.
import type { FixturePart, RoomLight } from './rockRoomLighting';

export const KPOP_ROOM_LIGHTING = {
  background: '#2a1838',
  exposure: 1,
  // Brighter, pinker skylight than the band room: the design is a light room.
  hemisphere: { sky: '#f2d9ee', ground: '#3b2733', intensity: 1.15 },
  lights: [
    // Soft ceiling glow so the whole room reads, as in the design image.
    { kind: 'point', id: 'ceiling-glow', position: [0, 2.6, 0], color: '#ffe6f2', intensity: 6, distance: 7 },
    // Desk lamp, record cabinet lamp and bedside lamp (warm 2700 K).
    { kind: 'point', id: 'desk-lamp', position: [-1.68, 1.0, -0.5], color: '#ffcf8f', intensity: 3.5, distance: 3 },
    { kind: 'point', id: 'record-lamp', position: [0.99, 1.0, -1.74], color: '#ffcf8f', intensity: 3, distance: 3 },
    { kind: 'point', id: 'bedside-lamp', position: [0.18, 0.72, 1.52], color: '#ffbf7a', intensity: 2.2, distance: 3 },
    // LED strip under the record cabinet and the pink glow of the light stick.
    { kind: 'point', id: 'cabinet-led', position: [0.48, 0.4, -1.4], color: '#ffad47', intensity: 1.5, distance: 1.6 },
    { kind: 'point', id: 'light-stick', position: [-0.16, 1.43, -1.5], color: '#ff9fb0', intensity: 0.8, distance: 1.4 },
  ] satisfies RoomLight[],
  fixtures: [] as FixturePart[],
};

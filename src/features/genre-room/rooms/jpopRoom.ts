/* Metro bundles static assets only through literal require() calls. */
/* eslint-disable @typescript-eslint/no-require-imports */
import layout from '../../../../assets/models/jpop_room_layout.json';
import { JPOP_ROOM_LIGHTING, JPOP_ROOM_NIGHT_LIGHTING } from './jpopRoomLighting';
import type { RoomDefinition } from './types';

const files: Record<string, number> = {
  'environment/jpop_room_base.glb': require('../../../../assets/models/environment/jpop_room_base.glb'),
  'furniture/jpop_credenza.glb': require('../../../../assets/models/furniture/jpop_credenza.glb'),
  'furniture/jpop_turntable.glb': require('../../../../assets/models/furniture/jpop_turntable.glb'),
  'furniture/jpop_table_lamp.glb': require('../../../../assets/models/furniture/jpop_table_lamp.glb'),
  'furniture/jpop_liquor_cabinet.glb': require('../../../../assets/models/furniture/jpop_liquor_cabinet.glb'),
  'furniture/jpop_coffee_table.glb': require('../../../../assets/models/furniture/jpop_coffee_table.glb'),
  'furniture/jpop_rug.glb': require('../../../../assets/models/furniture/jpop_rug.glb'),
  'furniture/jpop_beanbag.glb': require('../../../../assets/models/furniture/jpop_beanbag.glb'),
  'furniture/jpop_floor_lamp.glb': require('../../../../assets/models/furniture/jpop_floor_lamp.glb'),
  'furniture/jpop_tower_speaker.glb': require('../../../../assets/models/furniture/jpop_tower_speaker.glb'),
  'furniture/jpop_keyboard.glb': require('../../../../assets/models/furniture/jpop_keyboard.glb'),
  'furniture/jpop_guitar.glb': require('../../../../assets/models/furniture/jpop_guitar.glb'),
  'furniture/jpop_poster.glb': require('../../../../assets/models/furniture/jpop_poster.glb'),
  'furniture/jpop_gallery_wall.glb': require('../../../../assets/models/furniture/jpop_gallery_wall.glb'),
  'furniture/jpop_album_frame.glb': require('../../../../assets/models/furniture/jpop_album_frame.glb'),
  'furniture/jpop_left_frames.glb': require('../../../../assets/models/furniture/jpop_left_frames.glb'),
  'furniture/jpop_martian_plush.glb': require('../../../../assets/models/furniture/jpop_martian_plush.glb'),
};

export const JPOP_ROOM: RoomDefinition = {
  id: 'jpop_room',
  name: 'J-pop Room',
  layout: layout as unknown as RoomDefinition['layout'],
  files,
  // Light mode: a lazy afternoon; dark mode: a warm night (see jpopRoomLighting.ts).
  lighting: JPOP_ROOM_LIGHTING,
  nightLighting: JPOP_ROOM_NIGHT_LIGHTING,
  // Walls and floor of jpop_room_base.glb: 4 m square, walls 2.75 m high, 12 cm thick.
  bounds: { min: [-2.12, -0.12, -2.12], max: [2, 2.75, 2] },
};

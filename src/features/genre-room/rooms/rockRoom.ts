/* Metro bundles static assets only through literal require() calls. */
/* eslint-disable @typescript-eslint/no-require-imports */
import layout from '../../../../assets/models/rock_room_layout.json';
import { ROCK_ROOM_LIGHTING } from './rockRoomLighting';
import type { RoomDefinition } from './types';

const files: Record<string, number> = {
  'environment/rock_room_base.glb': require('../../../../assets/models/environment/rock_room_base.glb'),
  'furniture/boombox.glb': require('../../../../assets/models/furniture/boombox.glb'),
  'furniture/keyboard_desk.glb': require('../../../../assets/models/furniture/keyboard_desk.glb'),
  'furniture/keyboard.glb': require('../../../../assets/models/furniture/keyboard.glb'),
  'furniture/keyboard_chair.glb': require('../../../../assets/models/furniture/keyboard_chair.glb'),
  'furniture/rgb_pc.glb': require('../../../../assets/models/furniture/rgb_pc.glb'),
  'furniture/computer_monitor.glb': require('../../../../assets/models/furniture/computer_monitor.glb'),
  'furniture/monitor_stand.glb': require('../../../../assets/models/furniture/monitor_stand.glb'),
  'furniture/v_guitar.glb': require('../../../../assets/models/furniture/v_guitar.glb'),
  'furniture/rug.glb': require('../../../../assets/models/furniture/rug.glb'),
  'furniture/lounge_chair.glb': require('../../../../assets/models/furniture/lounge_chair.glb'),
  'furniture/lamp.glb': require('../../../../assets/models/furniture/lamp.glb'),
  'furniture/piano_table_trio.glb': require('../../../../assets/models/furniture/piano_table_trio.glb'),
  'furniture/glass_pendant.glb': require('../../../../assets/models/furniture/glass_pendant.glb'),
  'furniture/paper_lantern.glb': require('../../../../assets/models/furniture/paper_lantern.glb'),
  'furniture/track_light.glb': require('../../../../assets/models/furniture/track_light.glb'),
  'furniture/pc_speaker.glb': require('../../../../assets/models/furniture/pc_speaker.glb'),
  'furniture/ipad.glb': require('../../../../assets/models/furniture/ipad.glb'),
  'furniture/headphone.glb': require('../../../../assets/models/furniture/headphone.glb'),
  'furniture/rock_wall_decor.glb': require('../../../../assets/models/furniture/rock_wall_decor.glb'),
  'furniture/beanbag.glb': require('../../../../assets/models/furniture/beanbag.glb'),
  'furniture/corner_trio.glb': require('../../../../assets/models/furniture/corner_trio.glb'),
  'furniture/album_frame.glb': require('../../../../assets/models/furniture/album_frame.glb'),
  'furniture/poster_1.glb': require('../../../../assets/models/furniture/poster_1.glb'),
  'furniture/poster_2.glb': require('../../../../assets/models/furniture/poster_2.glb'),
  'furniture/poster_3.glb': require('../../../../assets/models/furniture/poster_3.glb'),
  'furniture/towel_1.glb': require('../../../../assets/models/furniture/towel_1.glb'),
  'furniture/towel_2.glb': require('../../../../assets/models/furniture/towel_2.glb'),
  'furniture/towel_3.glb': require('../../../../assets/models/furniture/towel_3.glb'),
};

export const ROCK_ROOM: RoomDefinition = {
  id: 'rock_room',
  name: 'Band Room',
  layout: layout as unknown as RoomDefinition['layout'],
  files,
  lighting: ROCK_ROOM_LIGHTING,
  // Walls and floor of rock_room_base.glb: 4 m square, walls 2.8 m high.
  bounds: { min: [-2, -0.15, -2], max: [2, 2.8, 2] },
};

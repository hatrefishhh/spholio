/* Metro bundles static assets only through literal require() calls. */
/* eslint-disable @typescript-eslint/no-require-imports */
import layout from '../../../../assets/models/kpop_room_layout.json';
import { KPOP_ROOM_LIGHTING } from './kpopRoomLighting';
import type { RoomDefinition } from './types';

const files: Record<string, number> = {
  'environment/kpop_room_base.glb': require('../../../../assets/models/environment/kpop_room_base.glb'),
  'furniture/kpop_album_cabinet.glb': require('../../../../assets/models/furniture/kpop_album_cabinet.glb'),
  'furniture/kpop_record_cabinet.glb': require('../../../../assets/models/furniture/kpop_record_cabinet.glb'),
  'furniture/kpop_record_player.glb': require('../../../../assets/models/furniture/kpop_record_player.glb'),
  'furniture/kpop_twice_frame.glb': require('../../../../assets/models/furniture/kpop_twice_frame.glb'),
  'furniture/kpop_bts_frame.glb': require('../../../../assets/models/furniture/kpop_bts_frame.glb'),
  'furniture/kpop_desk.glb': require('../../../../assets/models/furniture/kpop_desk.glb'),
  'furniture/kpop_chair.glb': require('../../../../assets/models/furniture/kpop_chair.glb'),
  'furniture/kpop_bts_poster.glb': require('../../../../assets/models/furniture/kpop_bts_poster.glb'),
  'furniture/kpop_twice_poster.glb': require('../../../../assets/models/furniture/kpop_twice_poster.glb'),
  'furniture/kpop_bed.glb': require('../../../../assets/models/furniture/kpop_bed.glb'),
  'furniture/kpop_rug.glb': require('../../../../assets/models/furniture/kpop_rug.glb'),
  'furniture/kpop_pouf.glb': require('../../../../assets/models/furniture/kpop_pouf.glb'),
  'furniture/kpop_lamp_table.glb': require('../../../../assets/models/furniture/kpop_lamp_table.glb'),
  'furniture/kpop_book_table.glb': require('../../../../assets/models/furniture/kpop_book_table.glb'),
};

export const KPOP_ROOM: RoomDefinition = {
  id: 'kpop_room',
  name: 'K-pop Room',
  layout: layout as unknown as RoomDefinition['layout'],
  files,
  lighting: KPOP_ROOM_LIGHTING,
  // Walls and floor of kpop_room_base.glb (door included).
  bounds: { min: [-2.23, -0.09, -2.02], max: [2.16, 2.71, 1.95] },
};

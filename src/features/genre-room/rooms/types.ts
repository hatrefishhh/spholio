import type { Bounds } from './fitCamera';
import type { FixturePart, RoomLight } from './rockRoomLighting';

export type RoomLayoutItem = {
  instanceId: string;
  assetId: string;
  file: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
};

export type RoomLayout = {
  roomId: string;
  environment: { assetId: string; file: string; position: [number, number, number] };
  items: RoomLayoutItem[];
};

export type RoomLighting = {
  background: string;
  exposure: number;
  hemisphere: { sky: string; ground: string; intensity: number };
  lights: RoomLight[];
  fixtures: FixturePart[];
};

export type RoomDefinition = {
  id: string;
  name: string;
  layout: RoomLayout;
  /** layout file path -> Metro asset id */
  files: Record<string, number>;
  lighting: RoomLighting;
  /** The room's box in metres; the camera keeps all of it in view. */
  bounds: Bounds;
};

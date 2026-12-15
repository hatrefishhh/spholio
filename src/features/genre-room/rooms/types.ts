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
  /**
   * Emissive intensity of glowing materials, by material-name prefix
   * (e.g. Glow_FloorLamp: lamp shades are lit at night, not in the afternoon).
   */
  glow?: Record<string, number>;
};

export type RoomDefinition = {
  id: string;
  name: string;
  layout: RoomLayout;
  /** layout file path -> Metro asset id */
  files: Record<string, number>;
  lighting: RoomLighting;
  /**
   * Lighting in dark mode; `lighting` is then the light-mode one. In the models,
   * nodes named *__night show only in dark mode and *__day only in light mode.
   */
  nightLighting?: RoomLighting;
  /** The room's box in metres; the camera keeps all of it in view. */
  bounds: Bounds;
};

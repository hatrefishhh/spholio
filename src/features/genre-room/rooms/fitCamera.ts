import { Vector3, type OrthographicCamera } from 'three';

import type { Vec3 } from './rockRoomLighting';

export type Orbit = {
  azimuth: number;
  elevation: number;
  zoom: number;
  /** Sideways and upward shift of the view, in metres along the camera's own axes
   * (for looking around when zoomed in). fitOrbitCamera keeps it inside the room. */
  panX?: number;
  panY?: number;
};
export type Bounds = { min: Vec3; max: Vec3 };
/** Canvas size in pixels, and how much of its top and bottom is covered by overlays. */
export type View = { width: number; height: number; top?: number; bottom?: number };

const corner = new Vector3();
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Puts the orthographic camera on its orbit around the room and sizes the view in
 * metres so the room's whole box fits the part of the screen between the top and
 * bottom overlays, centred there, at any angle, with `margin` to spare.
 * `zoom` above 1 moves in from that fit, and `panX`/`panY` then slide the view; the
 * pan is limited (and written back to `orbit`) so the room's box always fills the
 * view: at the zoom where the whole room fits, there is nothing to pan.
 * Only ratios of the pixel sizes are used, so the result does not depend on how
 * the platform measures pixels. Returns the size of one pixel in metres.
 */
export function fitOrbitCamera(
  camera: OrthographicCamera,
  bounds: Bounds,
  orbit: Orbit,
  view: View,
  margin = 1.08
) {
  const { min, max } = bounds;
  const cx = (min[0] + max[0]) / 2;
  const cy = (min[1] + max[1]) / 2;
  const cz = (min[2] + max[2]) / 2;
  const radius = 12;
  const { azimuth, elevation, zoom } = orbit;
  camera.position.set(
    cx + radius * Math.sin(azimuth) * Math.cos(elevation),
    cy + radius * Math.sin(elevation),
    cz + radius * Math.cos(azimuth) * Math.cos(elevation)
  );
  camera.lookAt(cx, cy, cz);
  camera.updateMatrixWorld();

  // The box is centred on the point the camera looks at, so its outline on screen
  // is centred too: half its width and height are enough.
  let halfWidth = 0;
  let halfHeight = 0;
  for (let i = 0; i < 8; i += 1) {
    corner
      .set(i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2])
      .applyMatrix4(camera.matrixWorldInverse);
    halfWidth = Math.max(halfWidth, Math.abs(corner.x));
    halfHeight = Math.max(halfHeight, Math.abs(corner.y));
  }

  const top = Math.max(0, view.top ?? 0);
  const bottom = Math.max(0, view.bottom ?? 0);
  const innerHeight = Math.max(1, view.height - top - bottom);
  const innerAspect = view.width / innerHeight;
  // Half the inner height in metres, then metres per pixel.
  const half = (Math.max(halfHeight, halfWidth / innerAspect) * margin) / zoom;
  const perPixel = (2 * half) / innerHeight;
  camera.left = (-view.width / 2) * perPixel;
  camera.right = (view.width / 2) * perPixel;
  camera.top = half + top * perPixel;
  camera.bottom = -(half + bottom * perPixel);
  camera.zoom = 1;
  camera.updateProjectionMatrix();

  const maxPanX = Math.max(0, halfWidth * margin - (view.width / 2) * perPixel);
  const maxPanY = Math.max(0, halfHeight * margin - half);
  orbit.panX = clamp(orbit.panX ?? 0, -maxPanX, maxPanX);
  orbit.panY = clamp(orbit.panY ?? 0, -maxPanY, maxPanY);
  camera.translateX(orbit.panX);
  camera.translateY(orbit.panY);
  camera.updateMatrixWorld();
  return perPixel;
}

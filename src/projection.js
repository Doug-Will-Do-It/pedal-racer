// Projection: the maths behind the first-person view.
//
// The game is drawn like a classic arcade racer. The camera sits at the
// Rider's eyes, a little above the road, looking straight down the track. A
// thing "ahead" units in front of the camera and "side" units to the side
// lands on the screen at:
//
//   scale = FOCAL / ahead            (how big it looks: halves when twice as far)
//   x     = (side - camera.x) * scale  (pixels from the middle of the screen)
//   y     = HORIZON_Y + camera.height * scale
//
// Far things crowd up toward the horizon; near things spread out at the bottom.
// All values are in pixels on the game's pixel grid (180 pixels tall) and in
// track units (the same units the race rules use).

/** The horizon line, in grid pixels from the top. */
export const HORIZON_Y = 72;
/** How high the Rider's eyes are above the road, in track units. */
export const CAMERA_HEIGHT = 24;
/** The zoom of the view: bigger means a narrower, more zoomed-in view. */
export const FOCAL = 120;
/**
 * The camera sits this far behind the Bike's front wheel. The race rules count
 * an Obstacle as hit when it reaches the front wheel, so the hit happens right
 * at the bottom of the screen, under the handlebars.
 */
export const CAMERA_BEHIND = 30;
/** How far ahead the view reaches. Things beyond this aren't drawn. */
export const DRAW_DISTANCE = 1800;
/** How wide one Lane is, in track units. The road is three Lanes wide. */
export const LANE_WIDTH = 36;
export const ROAD_HALF_WIDTH = LANE_WIDTH * 1.5;

/** The sideways position of a Lane's middle (Lane 0 left, 1 middle, 2 right). */
export function laneX(lane) {
  return (lane - 1) * LANE_WIDTH;
}

/**
 * Where something lands on the screen. camera = { x, height }.
 * Returns { x, y, scale }, x measured from the middle of the screen, or null
 * when the thing is at or behind the camera.
 */
export function project(ahead, side, camera) {
  if (ahead <= 0) return null;
  const scale = FOCAL / ahead;
  return { x: (side - camera.x) * scale, y: HORIZON_Y + camera.height * scale, scale };
}

/** How far ahead the road is at a screen row below the horizon. */
export function distanceAtRow(y, cameraHeight) {
  return (cameraHeight * FOCAL) / (y - HORIZON_Y);
}

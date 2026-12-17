// Camera: where the Rider's eyes are for this frame of the first-person view.
//
// It follows the drawn Lane sideways, lifts with the Rider's jump over a
// Ramp (so the whole view bounces up into the air and back down), and shakes
// gently from side to side during a Wobble. A Wobble is never a crash.

import { jumpHeight, isWobbling } from "./race.js";
import { CAMERA_HEIGHT, laneX } from "./projection.js";

/** How much the camera rises per unit of jump height. */
export const JUMP_CAMERA_LIFT = 1.2;
/** The most the camera shakes sideways during a Wobble, in track units. */
export const WOBBLE_SHAKE = 3;

/** The camera { x, height } for this moment of the Race. */
export function cameraFor(race, displayLane) {
  const shake = isWobbling(race) ? Math.sin(race.wobbleLeft * 40) * WOBBLE_SHAKE : 0;
  return {
    x: laneX(displayLane) + shake,
    height: CAMERA_HEIGHT + jumpHeight(race) * JUMP_CAMERA_LIFT,
  };
}

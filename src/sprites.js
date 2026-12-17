// Sprites: everything standing on or beside the track that the first-person
// view draws, worked out from the Race.
//
// Each sprite is { kind, ahead, side }:
//   kind  - "ramp", "puddle", "hay", "finish" or "tree"
//   ahead - distance in front of the camera, in track units
//   side  - sideways position (see laneX in projection.js); 0 is the road's middle
//
// The list holds only what's in view and is ordered far to near, so drawing it
// in order puts nearer things on top of farther ones.

import { CAMERA_BEHIND, DRAW_DISTANCE, laneX } from "./projection.js";
import { treesAhead } from "./scenery.js";

// Closer than this, a sprite is under the handlebars and too big to bother with.
const NEAREST = 4;

/** The sprites in view for this moment of the Race. */
export function spritesAhead(race) {
  // Something at track distance d is this far in front of the camera.
  const aheadOf = (d) => d - race.distance + CAMERA_BEHIND;
  const list = [
    ...race.track.ramps.map((ramp) => ({ kind: "ramp", ahead: aheadOf(ramp.distance), side: 0 })),
    ...(race.track.obstacles ?? []).map((o) => ({ kind: o.kind, ahead: aheadOf(o.distance), side: laneX(o.lane) })),
    { kind: "finish", ahead: aheadOf(race.track.length), side: 0 },
  ].filter((s) => s.ahead > NEAREST && s.ahead <= DRAW_DISTANCE);
  return [...list, ...treesAhead(race.distance)].sort((a, b) => b.ahead - a.ahead);
}

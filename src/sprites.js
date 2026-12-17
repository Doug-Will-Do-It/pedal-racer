// Sprites: everything standing on or beside the track that the first-person
// view draws, worked out from the Race.
//
// Each sprite is { kind, ahead, side }:
//   kind  - "ramp", "puddle", "hay", "finish", "tree" or "rival" (the Computer racer)
//   ahead - distance in front of the camera, in track units
//   side  - sideways position (see laneX in projection.js); 0 is the road's middle
//   lift  - (the Computer racer only) how high it is in the air from a jump
//
// The list holds only what's in view and is ordered far to near, so drawing it
// in order puts nearer things on top of farther ones.

import { CAMERA_BEHIND, DRAW_DISTANCE, laneX } from "./projection.js";
import { jumpHeight } from "./race.js";
import { treesAhead } from "./scenery.js";

// Closer than this, a sprite is under the handlebars and too big to bother with.
const NEAREST = 4;

/**
 * The sprites in view for this moment of the Race. options.rivalLane is the
 * (possibly in-between) Lane the Computer racer is drawn in, which slides
 * smoothly like the Rider's; it defaults to the Computer racer's real Lane.
 */
export function spritesAhead(race, options = {}) {
  // Something at track distance d is this far in front of the camera.
  const aheadOf = (d) => d - race.distance + CAMERA_BEHIND;
  const list = [
    ...race.track.ramps.map((ramp) => ({ kind: "ramp", ahead: aheadOf(ramp.distance), side: 0 })),
    ...(race.track.obstacles ?? []).map((o) => ({ kind: o.kind, ahead: aheadOf(o.distance), side: laneX(o.lane) })),
    { kind: "finish", ahead: aheadOf(race.track.length), side: 0 },
    // The Computer racer only while it's in front of the Bike's front wheel.
    ...(race.rival && race.rival.distance > race.distance
      ? [{
          kind: "rival",
          ahead: aheadOf(race.rival.distance),
          side: laneX(options.rivalLane ?? race.rival.lane),
          lift: jumpHeight(race.rival),
        }]
      : []),
  ].filter((s) => s.ahead > NEAREST && s.ahead <= DRAW_DISTANCE);
  return [...list, ...treesAhead(race.distance)].sort((a, b) => b.ahead - a.ahead);
}

// Tracks: what's on the track in each mode, and how long it is.
//
// Lengths are tuned so a Race takes about 1 to 2 minutes:
//  - Little Rider: 15000 units is 100 seconds just cruising, 50 seconds flat out.
//  - Big Rider: 18000 units is about 90 seconds at two-thirds effort, 60 flat out.
// One track unit is one pixel on the game's pixel grid.
//
// Little Rider has Ramps only. Big Rider adds Obstacles (puddles and hay
// bales) between the Ramps, one at a time, so there's always a free Lane.

const LENGTHS = { little: 15000, big: 18000 };
// ?track=short in the address: a 10-second track for quick checks.
const SHORT_LENGTH = 3000;

// Gaps between Ramps repeat in this pattern, so they don't feel too regular.
const RAMP_GAPS = [900, 1200, 1000, 1400, 1100];
const FIRST_RAMP = 700; // a little run-up before the first Ramp
const CLEAR_BEFORE_FINISH = 400; // no Ramps right at the finish line

// Obstacles go part-way between two Ramps, in this repeating pattern of Lanes.
const OBSTACLE_LANES = [1, 0, 2, 2, 1, 0, 1, 2];
const KINDS = ["puddle", "hay"];

/**
 * Build the track for a mode: "little" or "big". Always the same track.
 * options.short makes a short track for testing (?track=short).
 */
export function buildTrack(mode, options = {}) {
  const length = options.short ? SHORT_LENGTH : LENGTHS[mode];
  const ramps = [];
  let at = FIRST_RAMP;
  for (let i = 0; at < length - CLEAR_BEFORE_FINISH; i++) {
    ramps.push({ distance: at });
    at += RAMP_GAPS[i % RAMP_GAPS.length];
  }

  const obstacles = [];
  if (mode === "big") {
    let n = 0;
    for (let i = 0; i < ramps.length - 1; i++) {
      const gap = ramps[i + 1].distance - ramps[i].distance;
      // One Obstacle a bit under halfway to the next Ramp...
      obstacles.push(makeObstacle(ramps[i].distance + Math.round(gap * 0.45), n++));
      // ...and a second one in the longer gaps.
      if (gap >= 1100) obstacles.push(makeObstacle(ramps[i].distance + Math.round(gap * 0.75), n++));
    }
  }
  return { length, ramps, obstacles };
}

function makeObstacle(distance, n) {
  return {
    distance,
    lane: OBSTACLE_LANES[n % OBSTACLE_LANES.length],
    kind: KINDS[n % KINDS.length],
  };
}

// Tracks: what's on the track in each mode, and how long it is.
//
// Lengths are tuned so a Race takes about 1 to 2 minutes:
//  - Little Rider: 15000 units is 100 seconds just cruising, 50 seconds flat out.
//  - Big Rider: 18000 units is about 90 seconds at two-thirds effort, 60 flat out.
// One track unit is one pixel on the game's pixel grid.

const LENGTHS = { little: 15000, big: 18000 };

// Gaps between Ramps repeat in this pattern, so they don't feel too regular.
const RAMP_GAPS = [900, 1200, 1000, 1400, 1100];
const FIRST_RAMP = 700; // a little run-up before the first Ramp
const CLEAR_BEFORE_FINISH = 400; // no Ramps right at the finish line

/** Build the track for a mode: "little" or "big". Always the same track. */
export function buildTrack(mode) {
  const length = LENGTHS[mode];
  const ramps = [];
  let at = FIRST_RAMP;
  for (let i = 0; at < length - CLEAR_BEFORE_FINISH; i++) {
    ramps.push({ distance: at });
    at += RAMP_GAPS[i % RAMP_GAPS.length];
  }
  return { length, ramps };
}

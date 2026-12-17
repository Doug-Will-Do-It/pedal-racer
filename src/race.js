// Race rules: the pure logic of a Race.
//
// "Pure" means this file never touches the page, the keyboard or Bluetooth.
// It only takes the current Race state and returns the next one, so it is
// easy to test with `node --test`.
//
// A Race state is a plain object:
//   { speed, distance, lane }
//   speed    - how fast the Rider is moving, in track units per second
//   distance - how far the Rider has travelled along the track
//   lane     - which of the three Lanes the Rider is in: 0 (far), 1 (middle), 2 (near)
//   paused   - true while the Race is on hold (for example, the Bike disconnected)

// How quickly the Rider speeds up while pedaling (track units per second, per second).
export const PEDAL_ACCELERATION = 150;
// The fastest the Rider can go by pedaling (track units per second).
export const TOP_SPEED = 300;
// How quickly the Rider slows down when not pedaling (track units per second, per second).
export const COAST_DECELERATION = 200;
// The track has three Lanes, numbered 0, 1 and 2.
export const LANE_COUNT = 3;

/** A new Race: the Rider waits at the start, not moving. */
export function createRace() {
  return { speed: 0, distance: 0, lane: 1, paused: false };
}

/** Put the Race on hold: nothing moves until it's resumed. */
export function pauseRace(race) {
  return { ...race, paused: true };
}

/** Carry on from exactly where the Race was paused. */
export function resumeRace(race) {
  return { ...race, paused: false };
}

/**
 * Move the Race forward by `dt` seconds.
 * `input` says what the Rider is doing: { pedal }, where pedal is the pedal
 * effort from 0 (not pedaling) to 1 (pedaling as hard as counts), and
 * laneChange is -1 (move a Lane left), +1 (move a Lane right) or 0.
 * Returns a NEW state and never changes the old one.
 */
export function stepRace(race, input, dt) {
  if (race.paused) return race;

  // The speed the Rider is heading for: harder pedaling means faster.
  const effort = Math.min(Math.max(input.pedal ?? 0, 0), 1);
  const targetSpeed = effort * TOP_SPEED;

  // Speed up or slow down smoothly toward that speed, never overshooting it.
  let speed = race.speed;
  if (speed < targetSpeed) {
    speed = Math.min(speed + PEDAL_ACCELERATION * dt, targetSpeed);
  } else {
    speed = Math.max(speed - COAST_DECELERATION * dt, targetSpeed);
  }
  const distance = race.distance + speed * dt;

  // Move one Lane, but never off the edge of the track.
  const wanted = race.lane + (input.laneChange ?? 0);
  const lane = Math.min(Math.max(wanted, 0), LANE_COUNT - 1);

  return { ...race, speed, distance, lane };
}

// Race rules: the pure logic of a Race.
//
// "Pure" means this file never touches the page, the keyboard or Bluetooth.
// It only takes the current Race state and returns the next one, so it is
// easy to test with `node --test`.
//
// A Race state is a plain object:
//   { speed, distance }
//   speed    - how fast the Rider is moving, in track units per second
//   distance - how far the Rider has travelled along the track

// How quickly the Rider speeds up while pedaling (track units per second, per second).
export const PEDAL_ACCELERATION = 150;
// The fastest the Rider can go by pedaling (track units per second).
export const TOP_SPEED = 300;
// How quickly the Rider slows down when not pedaling (track units per second, per second).
export const COAST_DECELERATION = 200;

/** A new Race: the Rider waits at the start, not moving. */
export function createRace() {
  return { speed: 0, distance: 0 };
}

/**
 * Move the Race forward by `dt` seconds.
 * `input` says what the Rider is doing: { pedal }, where pedal is the pedal
 * effort from 0 (not pedaling) to 1 (pedaling as hard as counts).
 * Returns a NEW state and never changes the old one.
 */
export function stepRace(race, input, dt) {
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
  return { speed, distance };
}

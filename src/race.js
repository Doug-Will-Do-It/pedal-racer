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

/** A new Race: the Rider waits at the start, not moving. */
export function createRace() {
  return { speed: 0, distance: 0 };
}

// How quickly the Rider speeds up while pedaling (track units per second, per second).
export const PEDAL_ACCELERATION = 150;
// The fastest the Rider can go by pedaling (track units per second).
export const TOP_SPEED = 300;
// How quickly the Rider slows down when not pedaling (track units per second, per second).
export const COAST_DECELERATION = 200;

/**
 * Move the Race forward by `dt` seconds.
 * `input` says what the Rider is doing: { pedaling: true or false }.
 * Returns a NEW state and never changes the old one.
 */
export function stepRace(race, input, dt) {
  let speed = race.speed;
  if (input.pedaling) {
    speed = Math.min(speed + PEDAL_ACCELERATION * dt, TOP_SPEED);
  } else {
    speed = Math.max(speed - COAST_DECELERATION * dt, 0);
  }
  const distance = race.distance + speed * dt;
  return { speed, distance };
}

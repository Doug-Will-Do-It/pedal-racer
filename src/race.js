// Race rules: the pure logic of a Race.
//
// "Pure" means this file never touches the page, the keyboard or Bluetooth.
// It only takes the current Race state and returns the next one, so it is
// easy to test with `node --test`.
//
// A Race state is a plain object:
//   mode     - "little" (Little Rider mode) or "big" (Big Rider mode)
//   track    - the track being raced: { length, ramps: [{ distance }],
//              obstacles: [{ distance, lane, kind }] }, both sorted by distance
//   speed    - how fast the Rider is moving, in track units per second
//   distance - how far the Rider has travelled along the track
//   lane     - which of the three Lanes the Rider is in: 0 (far), 1 (middle), 2 (near)
//   jump     - null on the ground, or { elapsed } seconds into a jump off a Ramp
//   boostLeft - seconds of Boost left (0 when not boosting)
//   wobbleLeft - seconds of Wobble left after hitting an Obstacle (0 when not wobbling)
//   nextObstacle - index of the next Obstacle ahead of the Rider
//   nextRamp - index of the next Ramp ahead of the Rider
//   paused   - true while the Race is on hold (for example, the Bike disconnected)
//   finished - true once the Rider reaches the end of the track

// How quickly the Rider speeds up while pedaling (track units per second, per second).
export const PEDAL_ACCELERATION = 150;
// The fastest the Rider can go by pedaling (track units per second).
export const TOP_SPEED = 300;
// How quickly the Rider slows down when pedaling less (track units per second, per second).
export const COAST_DECELERATION = 200;
// In Little Rider mode the Rider rolls along at this medium pace without pedaling,
// because little legs can't always reach the pedals.
export const LITTLE_RIDER_CRUISE_SPEED = 150;
// The track has three Lanes, numbered 0, 1 and 2.
export const LANE_COUNT = 3;
// A jump off a Ramp lasts this long (seconds) and goes this high (track units).
export const JUMP_SECONDS = 0.9;
export const JUMP_HEIGHT = 26;
// A Boost lasts this long (seconds) and adds this much speed on top.
export const BOOST_SECONDS = 1.5;
export const BOOST_EXTRA_SPEED = 120;
// While boosting, the Rider speeds up this quickly (units per second, per second).
const BOOST_ACCELERATION = 400;
// Hitting an Obstacle: the Rider wobbles for this long (seconds), their speed
// drops to WOBBLE_HIT_SPEED of what it was, and they can only go at
// WOBBLE_SPEED_LIMIT of normal until the Wobble is over. Never a crash.
export const WOBBLE_SECONDS = 1;
const WOBBLE_HIT_SPEED = 0.4;
const WOBBLE_SPEED_LIMIT = 0.5;

// A track that never ends and has nothing on it (handy for tests).
const OPEN_TRACK = { length: Infinity, ramps: [], obstacles: [] };

/** A new Race: the Rider waits at the start, in the middle Lane, not moving. */
export function createRace(mode = "big", track = OPEN_TRACK) {
  return {
    mode,
    track,
    speed: 0,
    distance: 0,
    lane: 1,
    jump: null,
    boostLeft: 0,
    wobbleLeft: 0,
    nextRamp: 0,
    nextObstacle: 0,
    paused: false,
    finished: false,
  };
}

/** Put the Race on hold: nothing moves until it's resumed. */
export function pauseRace(race) {
  return { ...race, paused: true };
}

/** Carry on from exactly where the Race was paused. */
export function resumeRace(race) {
  return { ...race, paused: false };
}

/** True while a Boost is going. */
export function isBoosting(race) {
  return race.boostLeft > 0;
}

/** True while the Rider is wobbling after hitting an Obstacle. */
export function isWobbling(race) {
  return race.wobbleLeft > 0;
}

/** How high the Rider is off the ground right now (0 when not jumping). */
export function jumpHeight(race) {
  if (!race.jump) return 0;
  const progress = race.jump.elapsed / JUMP_SECONDS; // 0 at take-off, 1 at landing
  return Math.sin(Math.PI * progress) * JUMP_HEIGHT;
}

// The speed the Rider is heading for, given how hard they pedal (0 to 1).
function targetSpeedFor(mode, effort) {
  if (mode === "little") {
    // Little Rider: cruise on its own, and pedaling adds speed on top.
    return LITTLE_RIDER_CRUISE_SPEED + effort * (TOP_SPEED - LITTLE_RIDER_CRUISE_SPEED);
  }
  // Big Rider: pedaling sets the speed; no pedaling means stopping.
  return effort * TOP_SPEED;
}

/**
 * Move the Race forward by `dt` seconds.
 * `input` says what the Rider is doing: { pedal, laneChange }, where pedal is
 * the pedal effort from 0 (not pedaling) to 1 (pedaling as hard as counts), and
 * laneChange is -1 (move a Lane left), +1 (move a Lane right) or 0, and
 * boost is true at the moment the green button (or spacebar) is pressed.
 * Returns a NEW state and never changes the old one.
 */
export function stepRace(race, input, dt) {
  if (race.paused || race.finished) return race;

  // Negative effort (pedaling backwards) counts as no effort.
  const effort = Math.min(Math.max(input.pedal ?? 0, 0), 1);

  // A Boost press starts (or restarts) a Boost; otherwise it counts down.
  const boostLeft = input.boost ? BOOST_SECONDS : Math.max(race.boostLeft - dt, 0);
  const boosting = boostLeft > 0;

  let wobbleLeft = Math.max(race.wobbleLeft - dt, 0);

  let targetSpeed = targetSpeedFor(race.mode, effort);
  if (boosting) targetSpeed += BOOST_EXTRA_SPEED;
  if (wobbleLeft > 0) targetSpeed *= WOBBLE_SPEED_LIMIT;

  // Speed up or slow down smoothly toward that speed, never overshooting it.
  let speed = race.speed;
  if (speed < targetSpeed) {
    const acceleration = boosting ? BOOST_ACCELERATION : PEDAL_ACCELERATION;
    speed = Math.min(speed + acceleration * dt, targetSpeed);
  } else {
    speed = Math.max(speed - COAST_DECELERATION * dt, targetSpeed);
  }
  let distance = race.distance + speed * dt;

  // Move one Lane, but never off the edge of the track.
  const wanted = race.lane + (input.laneChange ?? 0);
  const lane = Math.min(Math.max(wanted, 0), LANE_COUNT - 1);

  // Jumps: carry on an existing jump, landing when it's over.
  let jump = race.jump ? { elapsed: race.jump.elapsed + dt } : null;
  if (jump && jump.elapsed >= JUMP_SECONDS) jump = null;

  // Ramps cover every Lane. Passing one while on the ground launches a jump.
  let nextRamp = race.nextRamp;
  const ramps = race.track.ramps;
  while (nextRamp < ramps.length && ramps[nextRamp].distance <= distance) {
    if (!jump) jump = { elapsed: 0 };
    nextRamp += 1;
  }

  // Obstacles: passing one in the Rider's Lane while on the ground causes a
  // Wobble. Jumping over it is fine. Each Obstacle is only checked once.
  let nextObstacle = race.nextObstacle;
  const obstacles = race.track.obstacles ?? [];
  while (nextObstacle < obstacles.length && obstacles[nextObstacle].distance <= distance) {
    const obstacle = obstacles[nextObstacle];
    if (obstacle.lane === lane && !jump) {
      wobbleLeft = WOBBLE_SECONDS;
      speed *= WOBBLE_HIT_SPEED;
    }
    nextObstacle += 1;
  }

  // The end of the track finishes the Race.
  let finished = false;
  if (distance >= race.track.length) {
    distance = race.track.length;
    speed = 0;
    jump = null;
    finished = true;
  }

  return {
    ...race,
    speed,
    distance,
    lane,
    jump,
    boostLeft,
    wobbleLeft,
    nextRamp,
    nextObstacle,
    finished,
  };
}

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
//   rival    - the Computer racer in Big Rider mode (null in Little Rider mode):
//              { distance, speed, lane, jump, nextRamp }
//   nextRamp - index of the next Ramp ahead of the Rider
//   paused   - true while the Race is on hold (for example, the Bike disconnected)
//   finished - true once the Rider reaches the end of the track
//   firstToFinish - "rider" or "computer", whoever reached the end first
//              (always "rider" in Little Rider mode, null until someone finishes)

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

// The Computer racer is friendly. It cruises at RIVAL_SPEED, but if it gets
// more than RIVAL_WAIT_GAP ahead it slows to just under the Rider's speed (so
// it waits for a Rider who stops), and if the Rider gets well ahead it speeds
// up a little to keep the race close. It steers around Obstacles it sees
// within RIVAL_LOOK_AHEAD. It never touches the Rider.
const RIVAL_SPEED = 230;
const RIVAL_CATCH_UP_SPEED = 285;
const RIVAL_WAIT_GAP = 140; // close enough to stay on screen
const RIVAL_EASE_GAP = 40; // starts easing off once this far ahead
const RIVAL_CATCH_UP_GAP = 300;
const RIVAL_LOOK_AHEAD = 160;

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
    rival: mode === "big" ? { distance: 0, speed: 0, lane: 0, jump: null, nextRamp: 0 } : null,
    paused: false,
    finished: false,
    firstToFinish: null,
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

// Carry on a jump, landing when it's over; start one if a Ramp was passed.
// Returns { jump, nextRamp }. Ramps cover every Lane.
function updateJump(jump, nextRamp, ramps, distance, dt) {
  let next = jump ? { elapsed: jump.elapsed + dt } : null;
  if (next && next.elapsed >= JUMP_SECONDS) next = null;
  let index = nextRamp;
  while (index < ramps.length && ramps[index].distance <= distance) {
    if (!next) next = { elapsed: 0 };
    index += 1;
  }
  return { jump: next, nextRamp: index };
}

// Move speed toward target at the given rate, never overshooting.
function approach(speed, target, rate, dt) {
  if (speed < target) return Math.min(speed + rate * dt, target);
  return Math.max(speed - COAST_DECELERATION * dt, target);
}

// True if an Obstacle sits in this Lane just ahead of this distance.
function obstacleAhead(obstacles, lane, distance) {
  return obstacles.some(
    (o) => o.lane === lane && o.distance > distance - 20 && o.distance < distance + RIVAL_LOOK_AHEAD,
  );
}

// Move the Computer racer forward one step.
function stepRival(rival, rider, track, dt) {
  const gap = rival.distance - rider.distance;
  let target = RIVAL_SPEED;
  if (gap > RIVAL_EASE_GAP) {
    // Blend from cruising down to "just under the Rider" as the gap grows.
    const waitSpeed = Math.min(RIVAL_SPEED, rider.speed * 0.9);
    const ease = Math.min(1, (gap - RIVAL_EASE_GAP) / (RIVAL_WAIT_GAP - RIVAL_EASE_GAP));
    target = RIVAL_SPEED + (waitSpeed - RIVAL_SPEED) * ease;
  } else if (gap < -RIVAL_CATCH_UP_GAP) {
    target = RIVAL_CATCH_UP_SPEED;
  }

  // Unlike the Rider, the Computer racer can brake hard, so it stops in view.
  const speed = rival.speed < target
    ? Math.min(rival.speed + PEDAL_ACCELERATION * dt, target)
    : Math.max(rival.speed - 2 * COAST_DECELERATION * dt, target);
  const distance = Math.min(rival.distance + speed * dt, track.length);
  const { jump, nextRamp } = updateJump(rival.jump, rival.nextRamp, track.ramps, distance, dt);

  // Steer to a free Lane if an Obstacle is coming up in this one.
  let lane = rival.lane;
  const obstacles = track.obstacles ?? [];
  if (obstacleAhead(obstacles, lane, distance)) {
    const free = [1, 0, 2].filter((l) => !obstacleAhead(obstacles, l, distance));
    if (free.length > 0) {
      free.sort((a, b) => Math.abs(a - lane) - Math.abs(b - lane));
      lane = free[0];
    }
  }
  return { distance, speed, lane, jump, nextRamp };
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
  let speed = approach(race.speed, targetSpeed, boosting ? BOOST_ACCELERATION : PEDAL_ACCELERATION, dt);
  let distance = race.distance + speed * dt;

  // Move one Lane, but never off the edge of the track.
  const wanted = race.lane + (input.laneChange ?? 0);
  const lane = Math.min(Math.max(wanted, 0), LANE_COUNT - 1);

  // Jumps: passing a Ramp while on the ground launches one.
  let { jump, nextRamp } = updateJump(race.jump, race.nextRamp, race.track.ramps, distance, dt);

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

  const rival = race.rival ? stepRival(race.rival, { distance, speed }, race.track, dt) : null;

  // Who got there first? If both arrive on the same step, the Rider wins.
  let firstToFinish = race.firstToFinish;
  if (!firstToFinish && finished) firstToFinish = "rider";
  if (!firstToFinish && rival && rival.distance >= race.track.length) firstToFinish = "computer";

  return {
    ...race,
    rival,
    speed,
    distance,
    lane,
    jump,
    boostLeft,
    wobbleLeft,
    nextRamp,
    nextObstacle,
    finished,
    firstToFinish,
  };
}

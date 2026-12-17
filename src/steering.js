// Steering: turns the Bike's handlebar position into lane changes.
//
// The handlebars report 9 positions, from -4 (hard left) to +4 (hard right).
// Turning past a threshold gives ONE lane change. To change lanes again the
// same way, the handlebars have to come back toward the centre first, so
// holding them turned doesn't send the Rider across every Lane.
//
// Pure logic: no browser code, tested in tests/steering.test.js.

// How far the handlebars must turn (out of 4) to count as a turn.
export const TURN_THRESHOLD = 2;

/** A new steering tracker: handlebars centred. */
export function createSteering() {
  return { side: 0 }; // -1 turned left, 0 centre, +1 turned right
}

/**
 * Read one handlebar position. Returns { steering, laneChange }, where
 * laneChange is -1 (move a Lane left), +1 (move a Lane right) or 0.
 */
export function readSteering(steering, position) {
  let side = 0;
  if (position >= TURN_THRESHOLD) side = 1;
  if (position <= -TURN_THRESHOLD) side = -1;

  const laneChange = side !== 0 && side !== steering.side ? side : 0;
  return { steering: { side }, laneChange };
}

import { test } from "node:test";
import assert from "node:assert/strict";
import { createSteering, readSteering } from "../src/steering.js";

// Feed a list of handlebar positions (-4 hard left .. +4 hard right)
// and collect the lane changes that come out (-1 = left, +1 = right).
function changesFor(positions) {
  let steering = createSteering();
  const changes = [];
  for (const position of positions) {
    const result = readSteering(steering, position);
    steering = result.steering;
    if (result.laneChange !== 0) changes.push(result.laneChange);
  }
  return changes;
}

test("small wiggles near the centre don't change lanes", () => {
  assert.deepEqual(changesFor([0, 1, -1, 0, 1, 0, -1]), []);
});

test("turning the handlebars right gives one lane change right", () => {
  assert.deepEqual(changesFor([0, 1, 2, 3, 4]), [1]);
});

test("turning left gives one lane change left", () => {
  assert.deepEqual(changesFor([0, -2, -3]), [-1]);
});

test("holding the handlebars turned doesn't keep changing lanes", () => {
  assert.deepEqual(changesFor([0, 3, 3, 3, 4, 3, 2, 3]), [1]);
});

test("coming back toward the centre and turning again gives another change", () => {
  assert.deepEqual(changesFor([0, 3, 1, 3, 0, -3, -1, -3]), [1, 1, -1, -1]);
});

test("swinging straight from right to left gives a change each way", () => {
  assert.deepEqual(changesFor([0, 3, -3]), [1, -1]);
});

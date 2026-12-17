import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, stepRace, pauseRace, resumeRace } from "../src/race.js";

// Helper: run the race forward for `seconds`, in small steps like the browser does.
function run(race, input, seconds) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds - 1e-9; t += dt) race = stepRace(race, input, dt);
  return race;
}

test("a new Race starts with the Rider stopped at the start", () => {
  const race = createRace();
  assert.equal(race.speed, 0);
  assert.equal(race.distance, 0);
});

test("holding the pedal key makes the Rider speed up over time", () => {
  const start = createRace();
  const afterHalfSecond = run(start, { pedal: 1 }, 0.5);
  const afterTwoSeconds = run(start, { pedal: 1 }, 2);
  assert.ok(afterHalfSecond.speed > 0, "Rider should be moving after pedaling");
  assert.ok(
    afterTwoSeconds.speed > afterHalfSecond.speed,
    "pedaling longer should make the Rider faster",
  );
});

test("the Rider moves along the track while pedaling, and stays put when not", () => {
  const start = createRace();
  assert.equal(run(start, { pedal: 0 }, 2).distance, 0);
  assert.ok(run(start, { pedal: 1 }, 2).distance > 0);
});

test("the Rider has a top speed, however long the pedaling lasts", () => {
  const start = createRace();
  const afterTenSeconds = run(start, { pedal: 1 }, 10);
  const afterTwentySeconds = run(start, { pedal: 1 }, 20);
  assert.equal(afterTwentySeconds.speed, afterTenSeconds.speed);
});

test("letting go of the pedal key slows the Rider down and then stops them", () => {
  const moving = run(createRace(), { pedal: 1 }, 3);
  const soonAfter = run(moving, { pedal: 0 }, 0.3);
  assert.ok(soonAfter.speed < moving.speed, "Rider should slow down");
  assert.ok(soonAfter.speed > 0, "Rider should not stop instantly");

  const later = run(moving, { pedal: 0 }, 3);
  assert.equal(later.speed, 0);

  const muchLater = run(later, { pedal: 0 }, 3);
  assert.equal(muchLater.speed, 0, "speed should never go below zero");
  assert.equal(muchLater.distance, later.distance, "a stopped Rider stays put");
});

test("stepRace does not change the Race state it was given", () => {
  const start = createRace();
  stepRace(start, { pedal: 1 }, 1);
  assert.deepEqual(start, createRace());
});

test("pedaling harder makes the Rider go faster: speed follows pedal effort", () => {
  const start = createRace();
  const gentle = run(start, { pedal: 0.5 }, 10);
  const hard = run(start, { pedal: 1 }, 10);
  assert.ok(gentle.speed > 0);
  assert.ok(hard.speed > gentle.speed, "harder pedaling should settle at a higher speed");
  // Easing off from hard to gentle pedaling slows the Rider down to the gentle speed.
  const easedOff = run(hard, { pedal: 0.5 }, 10);
  assert.equal(easedOff.speed, gentle.speed);
});

test("a Race starts in the middle of three Lanes", () => {
  assert.equal(createRace().lane, 1);
});

test("a lane change moves the Rider one Lane at a time", () => {
  let race = createRace();
  race = stepRace(race, { pedal: 0, laneChange: 1 }, 1 / 60);
  assert.equal(race.lane, 2);
  race = stepRace(race, { pedal: 0, laneChange: -1 }, 1 / 60);
  race = stepRace(race, { pedal: 0, laneChange: -1 }, 1 / 60);
  assert.equal(race.lane, 0);
});

test("the Rider never leaves the top or bottom Lane", () => {
  let race = createRace();
  for (let i = 0; i < 5; i++) race = stepRace(race, { pedal: 0, laneChange: 1 }, 1 / 60);
  assert.equal(race.lane, 2);
  for (let i = 0; i < 5; i++) race = stepRace(race, { pedal: 0, laneChange: -1 }, 1 / 60);
  assert.equal(race.lane, 0);
});

test("a paused Race doesn't move, even while pedaling", () => {
  const moving = run(createRace(), { pedal: 1 }, 2);
  const paused = pauseRace(moving);
  const later = run(paused, { pedal: 1, laneChange: 1 }, 3);
  assert.equal(later.distance, paused.distance);
  assert.equal(later.lane, paused.lane);
  assert.equal(later.paused, true);
});

test("after resuming, the Race carries on from the same place", () => {
  const moving = run(createRace(), { pedal: 1 }, 2);
  const resumed = resumeRace(run(pauseRace(moving), { pedal: 1 }, 3));
  assert.equal(resumed.paused, false);
  assert.equal(resumed.distance, moving.distance);
  assert.ok(run(resumed, { pedal: 1 }, 1).distance > moving.distance);
});

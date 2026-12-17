import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, stepRace, isBoosting, TOP_SPEED, BOOST_SECONDS } from "../src/race.js";
import { greenButtonPressed } from "../src/bike-buttons.js";

function run(race, input, seconds) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds - 1e-9; t += dt) race = stepRace(race, input, dt);
  return race;
}

test("a Boost takes the Rider faster than normal top speed for a short time", () => {
  const flatOut = run(createRace("big"), { pedal: 1 }, 5);
  assert.equal(flatOut.speed, TOP_SPEED);
  const boosted = run(stepRace(flatOut, { pedal: 1, boost: true }, 1 / 60), { pedal: 1 }, 0.8);
  assert.ok(isBoosting(boosted));
  assert.ok(boosted.speed > TOP_SPEED, "faster than top speed while boosting");
});

test("after the Boost wears off, the Rider settles back to normal speed", () => {
  const flatOut = run(createRace("big"), { pedal: 1 }, 5);
  const boosted = stepRace(flatOut, { pedal: 1, boost: true }, 1 / 60);
  const later = run(boosted, { pedal: 1 }, BOOST_SECONDS + 3);
  assert.equal(isBoosting(later), false);
  assert.equal(later.speed, TOP_SPEED);
});

test("a Boost gives a burst even from a standstill in Big Rider mode, then the Rider stops again", () => {
  const still = createRace("big");
  const boosted = run(stepRace(still, { pedal: 0, boost: true }, 1 / 60), { pedal: 0 }, 0.5);
  assert.ok(boosted.speed > 0);
  const later = run(boosted, { pedal: 0 }, BOOST_SECONDS + 3);
  assert.equal(later.speed, 0);
});

test("pressing Boost again during a Boost starts it over", () => {
  let race = run(createRace("big"), { pedal: 1 }, 5);
  race = stepRace(race, { pedal: 1, boost: true }, 1 / 60);
  race = run(race, { pedal: 1 }, BOOST_SECONDS - 0.2);
  race = stepRace(race, { pedal: 1, boost: true }, 1 / 60);
  race = run(race, { pedal: 1 }, 0.5);
  assert.ok(isBoosting(race), "still boosting after the second press");
});

test("the green button counts as a Boost press only at the moment it goes down", () => {
  const up = { greenButton: false };
  const down = { greenButton: true };
  assert.equal(greenButtonPressed(null, down), true, "first reading with it held down");
  assert.equal(greenButtonPressed(up, down), true);
  assert.equal(greenButtonPressed(down, down), false, "holding it isn't another press");
  assert.equal(greenButtonPressed(down, up), false);
  assert.equal(greenButtonPressed(up, up), false);
});

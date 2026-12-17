import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, stepRace, isWobbling, TOP_SPEED } from "../src/race.js";
import { buildTrack } from "../src/tracks.js";

function run(race, input, seconds) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds - 1e-9; t += dt) race = stepRace(race, input, dt);
  return race;
}

test("the Computer racer only appears in Big Rider mode", () => {
  assert.equal(createRace("little", buildTrack("little")).rival, null);
  const big = createRace("big", buildTrack("big"));
  assert.ok(big.rival, "Big Rider has a Computer racer");
});

test("the Computer racer races along the track", () => {
  const race = run(createRace("big", buildTrack("big")), { pedal: 1 }, 5);
  assert.ok(race.rival.distance > 500);
});

test("the Computer racer never causes a Wobble or slows the Rider, even in the same Lane", () => {
  const open = { length: 100000, ramps: [], obstacles: [] };
  let race = createRace("big", open);
  for (let i = 0; i < 60 * 20; i++) {
    race = stepRace(race, { pedal: 1, laneChange: 0 }, 1 / 60);
    // Keep the Rider in whatever Lane the Computer racer is in.
    if (race.lane !== race.rival.lane) race = { ...race, lane: race.rival.lane };
    assert.equal(isWobbling(race), false);
  }
  assert.equal(race.speed, TOP_SPEED);
});

test("the Computer racer steers around Obstacles", () => {
  const track = buildTrack("big");
  let race = createRace("big", track);
  for (let i = 0; i < 60 * 90 && !race.finished; i++) {
    race = stepRace(race, { pedal: 0.8 }, 1 / 60);
    for (const obstacle of track.obstacles) {
      const onTopOfIt = Math.abs(race.rival.distance - obstacle.distance) < 12 && race.rival.jump === null;
      if (onTopOfIt) assert.notEqual(race.rival.lane, obstacle.lane, "rode into the obstacle at " + obstacle.distance);
    }
  }
});

test("the Computer racer waits for a Rider who stops, instead of racing off", () => {
  let race = run(createRace("big", buildTrack("big")), { pedal: 1 }, 3);
  race = run(race, { pedal: 0 }, 30);
  assert.ok(race.rival.distance - race.distance < 170, "stays on screen");
});

test("the Rider always reaches the finish, whether or not the Computer racer is ahead", () => {
  const track = buildTrack("big");
  let race = createRace("big", track);
  // Pedal gently: the Computer racer will be ahead at the end.
  for (let i = 0; i < 60 * 300 && !race.finished; i++) race = stepRace(race, { pedal: 0.6 }, 1 / 60);
  assert.equal(race.finished, true);
  assert.equal(race.distance, track.length);
});

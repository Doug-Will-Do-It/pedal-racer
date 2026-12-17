import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, stepRace, jumpHeight, TOP_SPEED, LITTLE_RIDER_CRUISE_SPEED } from "../src/race.js";
import { buildTrack } from "../src/tracks.js";

// Run the race forward for `seconds` in small steps, like the browser does.
function run(race, input, seconds) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds - 1e-9; t += dt) race = stepRace(race, input, dt);
  return race;
}

// A small test track with one Ramp.
const rampTrack = { length: 100000, ramps: [{ distance: 500 }] };

test("Little Rider mode moves forward at a medium pace with no pedaling", () => {
  const race = run(createRace("little", rampTrack), { pedal: 0 }, 5);
  assert.equal(race.speed, LITTLE_RIDER_CRUISE_SPEED);
  assert.ok(LITTLE_RIDER_CRUISE_SPEED > TOP_SPEED * 0.3 && LITTLE_RIDER_CRUISE_SPEED < TOP_SPEED * 0.7, "a medium pace");
});

test("in Little Rider mode, pedaling makes the Rider go faster", () => {
  const cruising = run(createRace("little", rampTrack), { pedal: 0 }, 5);
  const pedaling = run(createRace("little", rampTrack), { pedal: 1 }, 5);
  assert.ok(pedaling.speed > cruising.speed);
});

test("in Big Rider mode, the Rider moves only while pedaling and stops when pedaling stops", () => {
  const still = run(createRace("big", rampTrack), { pedal: 0 }, 3);
  assert.equal(still.distance, 0);
  const moving = run(still, { pedal: 1 }, 2);
  assert.ok(moving.speed > 0);
  const stopped = run(moving, { pedal: 0 }, 4);
  assert.equal(stopped.speed, 0);
});

test("pedaling backwards does nothing: the Bike's backwards pedaling arrives as no effort", () => {
  // The speed smoother turns backwards pedaling into a rate of 0, so the Race sees pedal: 0.
  // Here we also check a negative effort can't slow a Little Rider below cruising.
  const race = run(createRace("little", rampTrack), { pedal: -1 }, 5);
  assert.equal(race.speed, LITTLE_RIDER_CRUISE_SPEED);
});

test("riding over a Ramp launches a jump automatically, and the Rider lands again", () => {
  let race = createRace("little", rampTrack);
  assert.equal(jumpHeight(race), 0, "on the ground at the start");
  // Cruise up to just past the Ramp.
  while (race.distance < 505) race = stepRace(race, { pedal: 0 }, 1 / 60);
  assert.ok(jumpHeight(race) > 0, "in the air just after the Ramp");
  race = run(race, { pedal: 0 }, 2);
  assert.equal(jumpHeight(race), 0, "landed");
});

test("a jump goes up and comes back down smoothly", () => {
  let race = createRace("little", rampTrack);
  while (race.distance < 500) race = stepRace(race, { pedal: 0 }, 1 / 60);
  const heights = [];
  for (let i = 0; i < 60; i++) {
    race = stepRace(race, { pedal: 0 }, 1 / 60);
    heights.push(jumpHeight(race));
  }
  const peak = Math.max(...heights);
  const peakAt = heights.indexOf(peak);
  assert.ok(peak > 10, "a jump big enough to see");
  assert.ok(peakAt > 5 && peakAt < heights.findIndex((h, i) => i > peakAt && h === 0), "rises, then falls");
});

test("reaching the end of the track finishes the Race", () => {
  const shortTrack = { length: 300, ramps: [] };
  const race = run(createRace("little", shortTrack), { pedal: 1 }, 5);
  assert.equal(race.finished, true);
  assert.equal(race.distance, 300);
});

test("each mode's track takes about 1 to 2 minutes at normal play", () => {
  // Little Rider: just cruising with no pedaling at all, and pedaling hard all the way.
  const little = buildTrack("little");
  const cruiseSeconds = little.length / LITTLE_RIDER_CRUISE_SPEED;
  const fastSeconds = little.length / TOP_SPEED;
  assert.ok(cruiseSeconds <= 120, "no longer than 2 minutes when just cruising");
  assert.ok(fastSeconds >= 45, "not over too quickly when pedaling hard");

  // Big Rider: steady pedaling between two-thirds and full effort.
  const big = buildTrack("big");
  assert.ok(big.length / (TOP_SPEED * 0.66) <= 120);
  assert.ok(big.length / TOP_SPEED >= 55);
});

test("both tracks have Ramps spread along them, and none right at the start", () => {
  for (const mode of ["little", "big"]) {
    const track = buildTrack(mode);
    assert.ok(track.ramps.length >= 8, mode + " has plenty of Ramps");
    assert.ok(track.ramps[0].distance > 400, "time to get going before the first Ramp");
    assert.ok(track.ramps.at(-1).distance < track.length - 300, "no Ramp on the finish line");
  }
});

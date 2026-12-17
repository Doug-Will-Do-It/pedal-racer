import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, stepRace, isWobbling, TOP_SPEED, WOBBLE_SECONDS } from "../src/race.js";
import { buildTrack } from "../src/tracks.js";

function run(race, input, seconds) {
  const dt = 1 / 60;
  for (let t = 0; t < seconds - 1e-9; t += dt) race = stepRace(race, input, dt);
  return race;
}

// Ride until just past a distance.
function rideTo(race, input, distance) {
  while (race.distance <= distance && !race.finished) race = stepRace(race, input, 1 / 60);
  return race;
}

// A test track with a hay bale in the middle Lane (Lane 1) at 1000.
const hayTrack = { length: 100000, ramps: [], obstacles: [{ distance: 1000, lane: 1, kind: "hay" }] };

test("hitting an Obstacle makes the Rider wobble and slow down", () => {
  const before = rideTo(createRace("big", hayTrack), { pedal: 1 }, 990);
  assert.equal(before.speed, TOP_SPEED);
  const hit = rideTo(before, { pedal: 1 }, 1000);
  assert.ok(isWobbling(hit), "wobbling after the hit");
  assert.ok(hit.speed < TOP_SPEED * 0.6, "slowed right down");
});

test("after a Wobble the Rider keeps going and gets back up to speed", () => {
  const hit = rideTo(createRace("big", hayTrack), { pedal: 1 }, 1000);
  const later = run(hit, { pedal: 1 }, WOBBLE_SECONDS + 3);
  assert.equal(isWobbling(later), false);
  assert.equal(later.speed, TOP_SPEED);
  assert.equal(later.finished, false, "no crash, no game over: the Race carries on");
  assert.equal(later.paused, false);
});

test("an Obstacle in another Lane doesn't cause a Wobble", () => {
  let race = createRace("big", hayTrack);
  race = stepRace(race, { pedal: 1, laneChange: 1 }, 1 / 60); // move to Lane 2
  race = rideTo(race, { pedal: 1 }, 1100);
  assert.equal(isWobbling(race), false);
  assert.equal(race.speed, TOP_SPEED);
});

test("jumping over an Obstacle doesn't cause a Wobble", () => {
  const track = { ...hayTrack, ramps: [{ distance: 900 }] };
  const race = rideTo(createRace("big", track), { pedal: 1 }, 1050);
  assert.equal(isWobbling(race), false);
});

test("each Obstacle can only cause one Wobble", () => {
  const hit = rideTo(createRace("big", hayTrack), { pedal: 1 }, 1000);
  const wobbleLeft = hit.wobbleLeft;
  const next = stepRace(hit, { pedal: 1 }, 1 / 60);
  assert.ok(next.wobbleLeft < wobbleLeft, "the Wobble counts down instead of starting again");
});

test("Little Rider mode has no Obstacles, Big Rider mode has puddles and hay bales", () => {
  assert.deepEqual(buildTrack("little").obstacles, []);
  const kinds = new Set(buildTrack("big").obstacles.map((o) => o.kind));
  assert.deepEqual([...kinds].sort(), ["hay", "puddle"]);
});

test("Big Rider Obstacles are never next to a Ramp and always leave a free Lane", () => {
  const track = buildTrack("big");
  for (const obstacle of track.obstacles) {
    for (const ramp of track.ramps) {
      assert.ok(Math.abs(obstacle.distance - ramp.distance) >= 200, "obstacle at " + obstacle.distance + " is too close to a Ramp");
    }
    const sameSpot = track.obstacles.filter((o) => Math.abs(o.distance - obstacle.distance) < 60);
    assert.ok(new Set(sameSpot.map((o) => o.lane)).size < 3, "at least one Lane is always free");
    assert.ok([0, 1, 2].includes(obstacle.lane));
  }
});

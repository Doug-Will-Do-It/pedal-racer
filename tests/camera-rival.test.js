import { test } from "node:test";
import assert from "node:assert/strict";
import { cameraFor, JUMP_CAMERA_LIFT, WOBBLE_SHAKE } from "../src/camera.js";
import { spritesAhead } from "../src/sprites.js";
import { createRace, stepRace, jumpHeight } from "../src/race.js";
import { CAMERA_HEIGHT, laneX } from "../src/projection.js";

const open = { length: 5000, ramps: [], obstacles: [] };

test("on the ground the camera is at eye height, straight down the Lane", () => {
  const race = createRace("big", open);
  assert.deepEqual(cameraFor(race, 1), { x: laneX(1), height: CAMERA_HEIGHT });
});

test("over a Ramp the camera lifts with the jump, then comes back down", () => {
  let race = createRace("big", { length: 5000, ramps: [{ distance: 10 }], obstacles: [] });
  let highest = 0;
  for (let i = 0; i < 120; i++) {
    race = stepRace(race, { pedal: 1 }, 1 / 60);
    const cam = cameraFor(race, race.lane);
    assert.equal(cam.height, CAMERA_HEIGHT + jumpHeight(race) * JUMP_CAMERA_LIFT);
    highest = Math.max(highest, cam.height);
  }
  assert.ok(highest > CAMERA_HEIGHT + 10, "the view bounces up noticeably");
  assert.equal(cameraFor(race, race.lane).height, CAMERA_HEIGHT, "and lands again");
});

test("a Wobble shakes the camera gently from side to side", () => {
  const race = { ...createRace("big", open), wobbleLeft: 0.5 };
  const shakes = [0.9, 0.7, 0.5, 0.3].map((w) => cameraFor({ ...race, wobbleLeft: w }, 1).x - laneX(1));
  assert.ok(shakes.some((s) => s !== 0), "it moves");
  assert.ok(shakes.every((s) => Math.abs(s) <= WOBBLE_SHAKE), "but only a little");
});

test("the Computer racer is drawn ahead in its Lane when it's in front", () => {
  const race = createRace("big", open);
  race.rival = { ...race.rival, distance: 200, lane: 2 };
  const rival = spritesAhead(race, { rivalLane: 2 }).find((s) => s.kind === "rival");
  assert.ok(rival);
  assert.equal(rival.side, laneX(2));
  assert.ok(rival.ahead > 150);
});

test("the Computer racer is hidden once the Rider is ahead of it", () => {
  const race = { ...createRace("big", open), distance: 500 };
  race.rival = { ...race.rival, distance: 495 }; // just behind the front wheel
  assert.equal(spritesAhead(race, { rivalLane: 0 }).find((s) => s.kind === "rival"), undefined);
});

test("the Computer racer is ordered among the other sprites by distance", () => {
  const race = createRace("big", { length: 5000, ramps: [{ distance: 100 }, { distance: 400 }], obstacles: [] });
  race.rival = { ...race.rival, distance: 250 };
  const order = spritesAhead(race, { rivalLane: 0 }).filter((s) => s.kind !== "tree").map((s) => s.kind);
  assert.deepEqual(order, ["ramp", "rival", "ramp"]);
});

test("a jumping Computer racer is drawn up in the air", () => {
  const race = createRace("big", open);
  race.rival = { ...race.rival, distance: 200, jump: { elapsed: 0.45 } };
  const rival = spritesAhead(race, { rivalLane: 0 }).find((s) => s.kind === "rival");
  assert.ok(rival.lift > 0);
});

test("Little Rider mode has no Computer racer to draw", () => {
  const race = createRace("little", open);
  assert.equal(spritesAhead(race, { rivalLane: 0 }).find((s) => s.kind === "rival"), undefined);
});

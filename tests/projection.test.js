import { test } from "node:test";
import assert from "node:assert/strict";
import {
  project, distanceAtRow, laneX, HORIZON_Y, CAMERA_HEIGHT, CAMERA_BEHIND, LANE_WIDTH,
} from "../src/projection.js";

const camera = { x: 0, height: CAMERA_HEIGHT };

test("things farther away sit higher on the screen and look smaller", () => {
  const near = project(40, 0, camera);
  const far = project(400, 0, camera);
  assert.ok(far.y < near.y, "farther is higher up");
  assert.ok(far.scale < near.scale, "farther is smaller");
});

test("the road never reaches above the horizon, however far away", () => {
  for (const ahead of [50, 500, 5000, 50000]) {
    const p = project(ahead, 0, camera);
    assert.ok(p.y > HORIZON_Y);
  }
  assert.ok(project(50000, 0, camera).y - HORIZON_Y < 0.1, "gets very close to the horizon");
});

test("nothing is drawn at or behind the camera", () => {
  assert.equal(project(0, 0, camera), null);
  assert.equal(project(-10, 0, camera), null);
});

test("size shrinks in proportion to distance", () => {
  assert.ok(Math.abs(project(100, 0, camera).scale - 2 * project(200, 0, camera).scale) < 1e-9);
});

test("the Lane the camera is in is straight ahead; the left Lane is to the left", () => {
  const inLane1 = { x: laneX(1), height: CAMERA_HEIGHT };
  assert.equal(project(100, laneX(1), inLane1).x, 0);
  assert.ok(project(100, laneX(0), inLane1).x < 0);
  assert.ok(project(100, laneX(2), inLane1).x > 0);
  assert.equal(laneX(2) - laneX(1), LANE_WIDTH);
});

test("distanceAtRow is the opposite of project, for drawing the road row by row", () => {
  for (const ahead of [30, 77, 250, 900]) {
    const { y } = project(ahead, 0, camera);
    assert.ok(Math.abs(distanceAtRow(y, CAMERA_HEIGHT) - ahead) < 1e-6);
  }
});

test("lifting the camera (in a jump) makes the road drop lower on the screen", () => {
  const ground = project(100, 0, camera);
  const air = project(100, 0, { x: 0, height: CAMERA_HEIGHT + 20 });
  assert.ok(air.y > ground.y);
});

test("the front wheel is just below the bottom middle of the view", () => {
  const wheel = project(CAMERA_BEHIND, 0, camera);
  assert.ok(wheel.y > 150 && wheel.y < 180, "near the bottom of the 180-pixel grid");
});

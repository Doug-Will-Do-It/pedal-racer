import { test } from "node:test";
import assert from "node:assert/strict";
import { spritesAhead } from "../src/sprites.js";
import { createRace } from "../src/race.js";
import { buildTrack } from "../src/tracks.js";
import { CAMERA_BEHIND, DRAW_DISTANCE, laneX } from "../src/projection.js";

const track = {
  length: 2000,
  ramps: [{ distance: 300 }],
  obstacles: [{ distance: 500, lane: 0, kind: "hay" }, { distance: 900, lane: 2, kind: "puddle" }],
};
const at = (distance, mode = "big") => ({ ...createRace(mode, track), distance });
const kinds = (list, kind) => list.filter((s) => s.kind === kind);

test("Ramps, Obstacles and trees ahead are all listed", () => {
  const list = spritesAhead(at(0));
  assert.equal(kinds(list, "ramp").length, 1);
  assert.equal(kinds(list, "hay").length, 1);
  assert.equal(kinds(list, "puddle").length, 1);
  assert.ok(kinds(list, "tree").length > 0);
});

test("everything is ordered far to near, so nearer things are drawn on top", () => {
  const list = spritesAhead(at(100));
  for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].ahead >= list[i].ahead);
});

test("an Obstacle sits in the middle of its Lane", () => {
  const list = spritesAhead(at(0));
  assert.equal(kinds(list, "hay")[0].side, laneX(0));
  assert.equal(kinds(list, "puddle")[0].side, laneX(2));
});

test("Ramps and the finish line span the road, so they sit in the middle", () => {
  const list = spritesAhead(at(1500));
  assert.equal(kinds(list, "finish")[0].side, 0);
  assert.equal(kinds(spritesAhead(at(0)), "ramp")[0].side, 0);
});

test("an Obstacle reaches the front wheel exactly when the race rules count the hit", () => {
  const hay = kinds(spritesAhead(at(500)), "hay")[0];
  assert.equal(hay.ahead, CAMERA_BEHIND);
});

test("things beyond the view or behind the camera aren't listed", () => {
  assert.equal(kinds(spritesAhead(at(0)), "finish").length, 0, "the finish is too far to see");
  assert.equal(kinds(spritesAhead(at(600)), "hay").length, 0, "the hay bale is behind the camera");
  assert.ok(spritesAhead(at(0)).every((s) => s.ahead > 0 && s.ahead <= DRAW_DISTANCE));
});

test("Little Rider mode has no Obstacles to draw", () => {
  const race = createRace("little", buildTrack("little"));
  assert.equal(spritesAhead(race).filter((s) => s.kind === "hay" || s.kind === "puddle").length, 0);
});

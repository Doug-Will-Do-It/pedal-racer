import { test } from "node:test";
import assert from "node:assert/strict";
import { handlebarTurn } from "../src/handlebars.js";
import { treesAhead } from "../src/scenery.js";
import { DRAW_DISTANCE, ROAD_HALF_WIDTH } from "../src/projection.js";

test("with the Bike connected, the handlebars follow its steering position", () => {
  assert.equal(handlebarTurn({ bikeSteering: 0, laneSlide: 0 }), 0);
  assert.equal(handlebarTurn({ bikeSteering: 4, laneSlide: 0 }), 1);
  assert.equal(handlebarTurn({ bikeSteering: -2, laneSlide: 0 }), -0.5);
});

test("the Bike's steering wins over the Lane slide", () => {
  assert.equal(handlebarTurn({ bikeSteering: 0, laneSlide: 1 }), 0);
});

test("without the Bike, the handlebars turn while the view slides to a new Lane", () => {
  assert.ok(handlebarTurn({ bikeSteering: null, laneSlide: 0.4 }) > 0, "sliding right turns right");
  assert.ok(handlebarTurn({ bikeSteering: null, laneSlide: -0.4 }) < 0, "sliding left turns left");
  assert.equal(handlebarTurn({ bikeSteering: null, laneSlide: 0 }), 0);
});

test("the turn never goes past full lock", () => {
  assert.equal(handlebarTurn({ bikeSteering: null, laneSlide: 1 }), 1);
  assert.equal(handlebarTurn({ bikeSteering: null, laneSlide: -1 }), -1);
  assert.equal(handlebarTurn({ bikeSteering: 9, laneSlide: 0 }), 1);
});

test("trees line both sides of the road, off the road", () => {
  const trees = treesAhead(0);
  assert.ok(trees.some((t) => t.side < 0) && trees.some((t) => t.side > 0));
  assert.ok(trees.every((t) => Math.abs(t.side) > ROAD_HALF_WIDTH + 10));
});

test("only trees in view are listed, farthest first", () => {
  const trees = treesAhead(1234);
  assert.ok(trees.length > 0);
  assert.ok(trees.every((t) => t.ahead > 0 && t.ahead <= DRAW_DISTANCE));
  for (let i = 1; i < trees.length; i++) assert.ok(trees[i - 1].ahead >= trees[i].ahead);
});

test("trees stay put on the track as the Rider rides past them", () => {
  const before = treesAhead(1000);
  const after = treesAhead(1050);
  const tree = before.find((t) => t.ahead > 300 && t.ahead < 1000);
  const same = after.find((t) => t.side === tree.side && Math.abs(t.ahead - (tree.ahead - 50)) < 1e-9);
  assert.ok(same, "the same tree is 50 units closer");
});

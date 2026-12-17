import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTrack } from "../src/tracks.js";

test("?track=short builds a short track with a Ramp, in both modes", () => {
  for (const mode of ["little", "big"]) {
    const track = buildTrack(mode, { short: true });
    assert.ok(track.length <= 3000, mode + " is short");
    assert.ok(track.ramps.length >= 1, mode + " has a Ramp");
    assert.ok(track.ramps.every((r) => r.distance < track.length));
  }
});

test("the short Big Rider track still has an Obstacle to steer around", () => {
  assert.ok(buildTrack("big", { short: true }).obstacles.length >= 1);
});

test("without options, tracks are the full length", () => {
  assert.equal(buildTrack("little").length, 15000);
  assert.equal(buildTrack("big").length, 18000);
});

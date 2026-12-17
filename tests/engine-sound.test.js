import { test } from "node:test";
import assert from "node:assert/strict";
import { engineSoundFor, ENGINE_IDLE, ENGINE_TOP } from "../src/engine-sound.js";
import { TOP_SPEED } from "../src/race.js";

test("a stopped Rider makes a quiet, low idle sound", () => {
  assert.deepEqual(engineSoundFor(0, true), ENGINE_IDLE);
});

test("at top speed the engine is at its loudest and highest", () => {
  assert.deepEqual(engineSoundFor(TOP_SPEED, true), ENGINE_TOP);
});

test("the engine gets louder and higher as the Rider speeds up", () => {
  let last = engineSoundFor(0, true);
  for (let speed = 30; speed <= TOP_SPEED; speed += 30) {
    const sound = engineSoundFor(speed, true);
    assert.ok(sound.frequency > last.frequency, "higher at " + speed);
    assert.ok(sound.volume > last.volume, "louder at " + speed);
    last = sound;
  }
});

test("a Boost revs a little past top speed, but no further than a set limit", () => {
  const boosted = engineSoundFor(TOP_SPEED + 120, true);
  assert.ok(boosted.frequency > ENGINE_TOP.frequency);
  assert.deepEqual(engineSoundFor(TOP_SPEED * 10, true), engineSoundFor(TOP_SPEED + 120, true));
});

test("the engine is silent when no Race is running", () => {
  assert.equal(engineSoundFor(200, false).volume, 0);
});

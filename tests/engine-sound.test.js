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

// iPad speakers barely play very low, quiet tones, so the engine sits in a
// range they can push out, while still sounding like a playful retro motor.
test("the idle engine is pitched and loud enough for iPad speakers", () => {
  assert.ok(ENGINE_IDLE.frequency >= 100 && ENGINE_IDLE.frequency <= 110, "idle pitch " + ENGINE_IDLE.frequency);
  assert.ok(ENGINE_IDLE.volume >= 0.08 && ENGINE_IDLE.volume <= 0.1, "idle volume " + ENGINE_IDLE.volume);
});

test("the top-speed engine is pitched and loud enough for iPad speakers", () => {
  assert.ok(ENGINE_TOP.frequency >= 220 && ENGINE_TOP.frequency <= 240, "top pitch " + ENGINE_TOP.frequency);
  assert.ok(ENGINE_TOP.volume >= 0.22 && ENGINE_TOP.volume <= 0.25, "top volume " + ENGINE_TOP.volume);
});

function pretendAudio() {
  const made = { filters: [] };
  const node = (extra = {}) => ({
    connect: (next) => next,
    start() {},
    frequency: { value: 0, setTargetAtTime() {} },
    gain: { value: 0, setTargetAtTime() {} },
    ...extra,
  });
  return {
    made,
    currentTime: 0,
    destination: {},
    createOscillator: () => node({ type: "" }),
    createGain: () => node(),
    createBiquadFilter() {
      const filter = node({ type: "" });
      made.filters.push(filter);
      return filter;
    },
  };
}

test("the engine's softening filter lets through enough for iPad speakers, without getting harsh", async () => {
  const { createEngine } = await import("../src/engine-sound.js");
  const audio = pretendAudio();
  createEngine(audio);
  const lowpass = audio.made.filters.find((f) => f.type === "lowpass");
  assert.ok(lowpass, "the engine has a lowpass filter");
  assert.ok(lowpass.frequency.value >= 1200 && lowpass.frequency.value <= 1400, "cutoff " + lowpass.frequency.value);
});

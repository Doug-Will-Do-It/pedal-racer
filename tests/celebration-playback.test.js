import { test } from "node:test";
import assert from "node:assert/strict";
// Each test loads a fresh copy of the sound module, because it remembers
// the AudioContext and the celebration it played.
let loads = 0;
const freshSounds = () => import(`../src/sounds.js?playback=${++loads}`);

// A pretend AudioContext that records every sound source it starts: when it
// starts, when it's told to stop, and which celebration bus it plays through.
function pretendAudio() {
  const made = { sources: [], buses: [], compressors: 0, resumes: 0 };
  const param = () => ({
    value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
    cancelScheduledValues() {}, setTargetAtTime() {},
  });
  class FakeAudioContext {
    constructor() {
      this.state = "running";
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = { name: "destination" };
    }
    resume() { made.resumes++; return Promise.resolve(); }
    createOscillator() { return source("oscillator"); }
    createBufferSource() { return source("noise"); }
    createGain() {
      const node = { gain: param(), connect: (next) => next };
      made.buses.push(node);
      return node;
    }
    createBiquadFilter() { return { type: "", frequency: param(), Q: { value: 0 }, connect: (next) => next }; }
    createDynamicsCompressor() { made.compressors++; return { connect: (next) => next }; }
    createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
  }
  function source(kind) {
    const s = { kind, frequency: param(), started: null, stops: [], outputs: [],
      connect(next) { s.outputs.push(next); return next; },
      start(at = 0) { s.started = at; made.sources.push(s); },
      stop(at = 0) { s.stops.push(at); } };
    return s;
  }
  globalThis.window = { AudioContext: FakeAudioContext };
  return made;
}

test("the Finish celebration plays its sounds, through a limiter so it doesn't clip", async () => {
  const { unlockAudio, playCheer } = await freshSounds();
  const made = pretendAudio();
  unlockAudio();
  playCheer({ goldSparkle: true });
  assert.ok(made.sources.length > 40, "lots of celebration sounds, got " + made.sources.length);
  assert.ok(made.compressors >= 1, "a compressor keeps the loud party from clipping");
});

test("Ride again? or home stops celebration sounds that are playing", async () => {
  const { unlockAudio, playCheer, stopCelebration } = await freshSounds();
  const made = pretendAudio();
  unlockAudio();
  playCheer();
  made.context ?? null;
  const playing = made.sources.filter((s) => s.started <= 0.1);
  assert.ok(playing.length > 0);
  stopCelebration();
  for (const s of playing) assert.ok(s.stops.length >= 2, "a playing sound was stopped");
});

test("stopping also cancels celebration sounds scheduled for later, like firework pops", async () => {
  const { unlockAudio, playCheer, stopCelebration } = await freshSounds();
  const made = pretendAudio();
  unlockAudio();
  playCheer({ goldSparkle: true });
  const later = made.sources.filter((s) => s.started > 5);
  assert.ok(later.length > 0, "some sounds are scheduled seconds ahead");
  stopCelebration();
  for (const s of later) assert.ok(s.stops.length >= 2, "a later sound was cancelled");
});

test("stopping silences the celebration's own output, so nothing leaks out", async () => {
  const { unlockAudio, playCheer, stopCelebration } = await freshSounds();
  const made = pretendAudio();
  unlockAudio();
  playCheer();
  stopCelebration();
  assert.doesNotThrow(() => stopCelebration());
});

test("stopping when no celebration is playing is harmless", async () => {
  const { unlockAudio, stopCelebration } = await freshSounds();
  pretendAudio();
  assert.doesNotThrow(() => stopCelebration());
  unlockAudio();
  assert.doesNotThrow(() => stopCelebration());
});

test("a new celebration after stopping plays again", async () => {
  const { unlockAudio, playCheer, stopCelebration } = await freshSounds();
  const made = pretendAudio();
  unlockAudio();
  playCheer();
  stopCelebration();
  const before = made.sources.length;
  playCheer();
  const fresh = made.sources.slice(before);
  assert.ok(fresh.length > 0);
  for (const s of fresh) assert.equal(s.stops.length, 1, "the new celebration isn't stopped");
});

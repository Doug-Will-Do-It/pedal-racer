import { test } from "node:test";
import assert from "node:assert/strict";
// Each test loads a fresh copy of the sound module, because it remembers
// the AudioContext it made.
let loads = 0;
const freshSounds = () => import(`../src/sounds.js?load=${++loads}`);

// A pretend AudioContext, standing in for the browser's. It starts in
// startState and records how many times resume() was asked for.
function pretendAudio(startState, { resumeRejects = false } = {}) {
  const made = { resumes: 0, notes: 0 };
  class FakeAudioContext {
    constructor() {
      this.state = startState;
      this.currentTime = 0;
      this.sampleRate = 8000;
      this.destination = {};
      made.context = this;
    }
    resume() {
      made.resumes++;
      if (resumeRejects) return Promise.reject(new Error("not allowed"));
      this.state = "running";
      return Promise.resolve();
    }
    createOscillator() {
      return param({ type: "", frequency: freqParam(), connect: link, start() { made.notes++; }, stop() {} });
    }
    createGain() {
      return param({
        gain: freqParam(),
        connect: link,
      });
    }
    createBiquadFilter() {
      return param({ type: "", frequency: freqParam(), Q: { value: 0 }, connect: link });
    }
    createBuffer(channels, length) {
      return { getChannelData: () => new Float32Array(length) };
    }
    createBufferSource() {
      return param({ buffer: null, connect: link, start() { made.notes++; }, stop() {} });
    }
    createDynamicsCompressor() {
      return param({ connect: link });
    }
  }
  const link = (next) => next;
  const freqParam = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const param = (object) => object;
  globalThis.window = { AudioContext: FakeAudioContext };
  return made;
}

// Let rejected promises surface, if any would.
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test("a suspended sound system is woken up by a tap", async () => {
  const { unlockAudio, getAudio, playCheer } = await freshSounds();
  const made = pretendAudio("suspended");
  unlockAudio();
  await settle();
  assert.equal(made.resumes, 1);
  assert.equal(getAudio().state, "running");
});

test("an interrupted sound system (as on iPad after the Bluetooth picker) is woken up by a tap", async () => {
  const { unlockAudio, getAudio, playCheer } = await freshSounds();
  const made = pretendAudio("interrupted");
  unlockAudio();
  await settle();
  assert.equal(made.resumes, 1);
  assert.equal(getAudio().state, "running");
});

test("a running sound system is left alone", async () => {
  const { unlockAudio, getAudio, playCheer } = await freshSounds();
  const made = pretendAudio("running");
  unlockAudio();
  assert.equal(made.resumes, 0);
});

test("a closed sound system is left alone", async () => {
  const { unlockAudio, getAudio, playCheer } = await freshSounds();
  const made = pretendAudio("closed");
  unlockAudio();
  assert.equal(made.resumes, 0);
});

test("if waking up the sound is refused, the game carries on without an error", async () => {
  const { unlockAudio, getAudio, playCheer } = await freshSounds();
  const unhandled = [];
  const onUnhandled = (reason) => unhandled.push(reason);
  process.on("unhandledRejection", onUnhandled);
  try {
    pretendAudio("interrupted", { resumeRejects: true });
    assert.doesNotThrow(() => unlockAudio());
    await settle();
    assert.ok(getAudio(), "the sound system is kept, so a later tap can try again");
    assert.deepEqual(unhandled, []);
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
});

test("the Finish cheer wakes up an interrupted sound system before it plays", async () => {
  const { unlockAudio, getAudio, playCheer } = await freshSounds();
  const made = pretendAudio("interrupted");
  unlockAudio();
  made.resumes = 0;
  made.context.state = "interrupted"; // e.g. interrupted again mid-race
  playCheer();
  await settle();
  assert.equal(made.resumes, 1);
  assert.ok(made.notes > 0, "the cheer still plays its notes");
});

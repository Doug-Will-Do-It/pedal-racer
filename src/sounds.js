// Sounds, made live with the Web Audio API. There are no sound files: every
// sound is built from simple tones and noise, so it's all original.
//
// Browsers only allow sound after the player taps or presses a key, so
// unlockAudio() is called on the first tap or key press. Every sound here
// fails quietly: if audio isn't available, the game just carries on silently.
//
// The Finish celebration plays the plan from celebration-sounds.js: a party
// horn, a full victory fanfare, the crowd, firework whistles and pops, and
// (for beating the Computer racer) a gold shimmer. All of it goes through one
// celebration output, so stopCelebration() can silence it in one go.

import { celebrationSoundPlan } from "./celebration-sounds.js";

let audio = null; // the AudioContext, made on the first tap or key press

/** Call from a tap or key press. Makes (or wakes up) the audio system. */
export function unlockAudio() {
  try {
    if (!audio) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audio = new AudioContextClass();
    }
    resumeIfNeeded(audio);
  } catch (error) {
    console.warn("Sound isn't available:", error);
    audio = null;
  }
  return audio;
}

// Wake up a sound system that isn't playing. Besides "suspended" (sound not
// started yet), iPad browsers can put it in "interrupted", for example when
// Bluefy's Bluetooth picker opens. "running" and "closed" are left alone.
// If the browser refuses to wake it, that's fine: the next tap tries again.
function resumeIfNeeded(context) {
  if (!context || context.state === "running" || context.state === "closed") return;
  try {
    const result = context.resume();
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch (error) {
    // Sound stays quiet until a later tap; the game carries on.
  }
}

/** The audio system, or null if sound hasn't been unlocked yet. */
export function getAudio() {
  return audio;
}

// The celebration that is playing: { output, sources }. output is the volume
// control all celebration sounds pass through.
let celebration = null;

// Where a celebration sound goes: the celebration output, or the speakers.
function wayOut() {
  return celebration ? celebration.output : audio.destination;
}

// Remember a started celebration sound, so it can be stopped early.
function track(source) {
  if (celebration) celebration.sources.push(source);
}

// One short note: a tone that fades in quickly and out smoothly.
function playNote(frequency, startTime, length, type = "square", volume = 0.12) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + length);
  osc.connect(gain).connect(wayOut());
  osc.start(startTime);
  osc.stop(startTime + length + 0.05);
  track(osc);
}

// A party horn blast: a buzzy cluster of close tones that dips in pitch, like
// an airhorn. Bright enough for small iPad speakers.
function playHorn(startTime, length) {
  for (const [frequency, detune] of [[330, 0.985], [415, 1], [494, 1.012]]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(frequency * 1.06, startTime);
    osc.frequency.linearRampToValueAtTime(frequency, startTime + 0.05);
    osc.frequency.linearRampToValueAtTime(frequency * detune, startTime + length);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.09, startTime + 0.02);
    gain.gain.setValueAtTime(0.09, startTime + length - 0.06);
    gain.gain.linearRampToValueAtTime(0, startTime + length);
    osc.connect(gain).connect(wayOut());
    osc.start(startTime);
    osc.stop(startTime + length + 0.02);
    track(osc);
  }
}

// A burst of noise, made by fill(data, sampleRate), shaped by a filter, that
// swells in and fades out.
function playNoise({ startTime, length, filterType, fromFrequency, toFrequency = fromFrequency, volume, attack, fill }) {
  const sampleRate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.floor(sampleRate * length), sampleRate);
  fill(buffer.getChannelData(0), sampleRate);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(fromFrequency, startTime);
  filter.frequency.exponentialRampToValueAtTime(toFrequency, startTime + length);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + length);
  source.connect(filter).connect(gain).connect(wayOut());
  source.start(startTime);
  source.stop(startTime + length + 0.02);
  track(source);
}

const whiteNoise = (data) => {
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
};

// A burst of crowd-like clapping: noise, shaped into lots of quick claps.
function playClapping(startTime, length) {
  const claps = (data, sampleRate) => {
    // Many claps at random moments, each a quick fading crackle of noise.
    const count = Math.floor(length * 40);
    for (let c = 0; c < count; c++) {
      const at = Math.floor(Math.random() * (data.length - sampleRate * 0.05));
      const clapLength = Math.floor(sampleRate * (0.01 + Math.random() * 0.02));
      for (let i = 0; i < clapLength; i++) {
        data[at + i] += (Math.random() * 2 - 1) * (1 - i / clapLength) * 0.6;
      }
    }
  };
  playNoise({ startTime, length, filterType: "bandpass", fromFrequency: 1800, volume: 0.5, attack: 0.3, fill: claps });
}

// The crowd cheering: a soft, swelling roar of voices under the clapping.
function playCheering(startTime, length) {
  playNoise({ startTime, length, filterType: "bandpass", fromFrequency: 900, toFrequency: 1400, volume: 0.22, attack: length * 0.25, fill: whiteNoise });
}

// A firework launch: a whistle that rises as the rocket climbs.
function playWhistle(startTime, length) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(700, startTime);
  osc.frequency.exponentialRampToValueAtTime(1900, startTime + length);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.05, startTime + 0.1);
  gain.gain.linearRampToValueAtTime(0.0001, startTime + length);
  osc.connect(gain).connect(wayOut());
  osc.start(startTime);
  osc.stop(startTime + length + 0.02);
  track(osc);
}

// A firework burst: a crack of noise and a low boom that drops in pitch.
function playPop(startTime, length) {
  playNoise({ startTime, length: length * 0.6, filterType: "lowpass", fromFrequency: 2500, toFrequency: 300, volume: 0.35, attack: 0.005, fill: whiteNoise });
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(160, startTime);
  osc.frequency.exponentialRampToValueAtTime(70, startTime + 0.35);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.5, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + length);
  osc.connect(gain).connect(wayOut());
  osc.start(startTime);
  osc.stop(startTime + length + 0.02);
  track(osc);
}

// A gold sparkle chime: a bright bell-like ping.
function playShimmer(note, startTime, length) {
  playNote(note, startTime, length, "sine", 0.08);
  playNote(note * 2, startTime, length * 0.6, "triangle", 0.03);
}

/** Stop the Finish celebration sounds, including ones scheduled for later. */
export function stopCelebration() {
  if (!celebration || !audio) {
    celebration = null;
    return;
  }
  const { output, sources } = celebration;
  celebration = null; // later sounds made now wouldn't belong to it anyway
  try {
    const now = audio.currentTime;
    // Fade out quickly instead of cutting, which would click.
    output.gain.cancelScheduledValues(now);
    output.gain.setValueAtTime(output.gain.value, now);
    output.gain.linearRampToValueAtTime(0, now + 0.05);
    for (const source of sources) {
      try {
        source.stop(now + 0.06);
      } catch (error) {
        // Already stopped or never started: nothing to do.
      }
    }
  } catch (error) {
    console.warn("Couldn't stop the celebration sounds:", error);
  }
}

/**
 * The Finish celebration: a party horn, a full victory fanfare, the crowd
 * cheering and applauding, and fireworks. goldSparkle adds a gold shimmer.
 */
export function playCheer({ goldSparkle = false } = {}) {
  if (!audio) return;
  try {
    stopCelebration(); // never let two celebrations overlap
    resumeIfNeeded(audio); // in case sound was interrupted during the Race
    // Everything goes through this output, then a limiter that stops the
    // loud party from clipping.
    const output = audio.createGain();
    const limiter = audio.createDynamicsCompressor();
    output.connect(limiter).connect(audio.destination);
    celebration = { output, sources: [] };

    const now = audio.currentTime + 0.05;
    for (const item of celebrationSoundPlan({ goldSparkle })) {
      const at = now + item.at;
      if (item.sound === "horn") playHorn(at, item.length);
      else if (item.sound === "melody") playNote(item.note, at, item.length, "square", 0.09);
      else if (item.sound === "harmony") playNote(item.note, at, item.length, "triangle", 0.08);
      else if (item.sound === "bass") playNote(item.note, at, item.length, "triangle", 0.16);
      else if (item.sound === "crowd") {
        playClapping(at, item.length);
        playCheering(at, item.length);
      } else if (item.sound === "whistle") playWhistle(at, item.length);
      else if (item.sound === "pop") playPop(at, item.length);
      else if (item.sound === "shimmer") playShimmer(item.note, at, item.length);
    }
  } catch (error) {
    console.warn("Couldn't play the cheer:", error);
  }
}

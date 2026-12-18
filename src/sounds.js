// Sounds, made live with the Web Audio API. There are no sound files: every
// sound is built from simple tones and noise, so it's all original.
//
// Browsers only allow sound after the player taps or presses a key, so
// unlockAudio() is called on the first tap or key press. Every sound here
// fails quietly: if audio isn't available, the game just carries on silently.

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

// One short note: a tone that fades in quickly and out smoothly.
function playNote(frequency, startTime, length, type = "square", volume = 0.12) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(startTime);
  osc.stop(startTime + length + 0.05);
}

// A burst of crowd-like clapping: noise, shaped into lots of quick claps.
function playClapping(startTime, length) {
  const sampleRate = audio.sampleRate;
  const buffer = audio.createBuffer(1, Math.floor(sampleRate * length), sampleRate);
  const data = buffer.getChannelData(0);
  // Many claps at random moments, each a quick fading crackle of noise.
  const claps = Math.floor(length * 40);
  for (let c = 0; c < claps; c++) {
    const at = Math.floor(Math.random() * (data.length - sampleRate * 0.05));
    const clapLength = Math.floor(sampleRate * (0.01 + Math.random() * 0.02));
    for (let i = 0; i < clapLength; i++) {
      data[at + i] += (Math.random() * 2 - 1) * (1 - i / clapLength) * 0.6;
    }
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  filter.Q.value = 0.7;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.5, startTime + 0.3);
  gain.gain.setValueAtTime(0.5, startTime + length - 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + length);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(startTime);
}

/** The Finish cheer: a happy rising fanfare and a crowd clapping. */
export function playCheer() {
  if (!audio) return;
  try {
    resumeIfNeeded(audio); // in case sound was interrupted during the Race
    const now = audio.currentTime + 0.05;
    // A rising "ta-da": C, E, G, then a long high C (original tune).
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((frequency, i) => playNote(frequency, now + i * 0.13, 0.15));
    playNote(1046.5, now + 0.39, 0.8);
    playNote(523.25, now + 0.39, 0.8, "triangle", 0.15);
    playClapping(now + 0.2, 2.5);
  } catch (error) {
    console.warn("Couldn't play the cheer:", error);
  }
}

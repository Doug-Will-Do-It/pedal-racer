// The engine sound: a buzzy, original "vroom" made live with the Web Audio API.
//
// engineSoundFor() is the plain rule (easy to test): how high and how loud the
// engine should sound at a speed. createEngine() makes the actual sound and
// glides it toward those settings every frame.

import { TOP_SPEED } from "./race.js";

// A stopped Rider still makes a soft putter. The pitch and loudness are chosen so
// small iPad speakers can play it (very low, quiet tones barely come through).
export const ENGINE_IDLE = { frequency: 105, volume: 0.09 };
// At top speed the engine is at its highest and loudest (before a Boost).
export const ENGINE_TOP = { frequency: 230, volume: 0.24 };
// A Boost can rev the engine past top speed, up to this much faster.
const BOOST_REV_LIMIT = 1.4;

/**
 * How the engine should sound. speed is the Rider's speed in track units per
 * second; racing is false when no Race is running (then it's silent).
 */
export function engineSoundFor(speed, racing) {
  if (!racing) return { frequency: ENGINE_IDLE.frequency, volume: 0 };
  // 0 when stopped, 1 at top speed, up to BOOST_REV_LIMIT during a Boost.
  const rev = Math.min(Math.max(speed / TOP_SPEED, 0), BOOST_REV_LIMIT);
  const volumeRev = Math.min(rev, 1); // a Boost is higher, not louder
  return {
    frequency: ENGINE_IDLE.frequency + (ENGINE_TOP.frequency - ENGINE_IDLE.frequency) * rev,
    volume: ENGINE_IDLE.volume + (ENGINE_TOP.volume - ENGINE_IDLE.volume) * volumeRev,
  };
}

/**
 * Make the engine sound on an AudioContext. Returns { update(speed, racing) },
 * to call every frame. Everything fails quietly: no sound, no crash.
 */
export function createEngine(audio) {
  try {
    // Two buzzy tones a little out of tune with each other sound like a motor.
    const main = audio.createOscillator();
    const low = audio.createOscillator();
    main.type = "sawtooth";
    low.type = "square";
    // A wobble on the volume gives the "putt-putt" of an engine's beats.
    const putter = audio.createOscillator();
    const putterDepth = audio.createGain();
    putter.frequency.value = 18;
    putterDepth.gain.value = 0.3;
    // Soften the harsh top of the buzz.
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1300;
    const shape = audio.createGain(); // the putter wobble rides on this
    shape.gain.value = 1;
    const volume = audio.createGain();
    volume.gain.value = 0;

    main.connect(filter);
    low.connect(filter);
    filter.connect(shape).connect(volume).connect(audio.destination);
    putter.connect(putterDepth).connect(shape.gain);
    main.start();
    low.start();
    putter.start();

    return {
      update(speed, racing) {
        const { frequency, volume: level } = engineSoundFor(speed, racing);
        const now = audio.currentTime;
        // Glide over a short moment so changes sound smooth, not steppy.
        main.frequency.setTargetAtTime(frequency, now, 0.05);
        low.frequency.setTargetAtTime(frequency * 0.5 * 1.01, now, 0.05);
        putter.frequency.setTargetAtTime(12 + frequency / 6, now, 0.05);
        volume.gain.setTargetAtTime(level, now, 0.08);
      },
    };
  } catch (error) {
    console.warn("Couldn't make the engine sound:", error);
    return { update() {} };
  }
}

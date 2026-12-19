// The sound plan for the Finish celebration: a plain, tested list of sounds
// and when they happen (seconds after the finish). sounds.js turns the list
// into actual Web Audio sounds. Everything is an original tune.
//
// Each entry is { sound, at, ... }:
//   horn     party horn blast          (length)
//   melody   fanfare tune              (note, length)
//   harmony  fanfare harmony           (note, length)
//   bass     fanfare bass              (note, length)
//   crowd    crowd cheer and applause  (length)
//   whistle  firework launch whistle   (length)
//   pop      firework boom             (length)
//   shimmer  gold sparkle chime        (note, length)

import { fireworkBurstsBetween } from "./celebration.js";

// Note frequencies in hertz.
const N = {
  C2: 65.41, F2: 87.31, G2: 98.0, C3: 130.81, F3: 174.61, G3: 196.0,
  C4: 261.63, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98, C7: 2093.0, E7: 2637.02, G7: 3135.96,
};

const BEAT = 0.2; // one fanfare beat, in seconds
const FANFARE_START = 0.45; // the fanfare starts just after the horn

// The fanfare, in beats from FANFARE_START: [beat, note, length in beats].
const MELODY = [
  [0, "G4", 0.5], [0.5, "C5", 0.5], [1, "E5", 0.5], [1.5, "G5", 1],
  [3, "E5", 0.5], [3.5, "G5", 0.5], [4, "C6", 2],
  [6, "B5", 0.5], [6.5, "C6", 0.5], [7, "D6", 1], [8, "C6", 0.5], [8.5, "B5", 0.5],
  [9, "A5", 1], [10, "G5", 1], [11, "C6", 0.5], [11.5, "E6", 0.5], [12, "G5", 3],
];
const HARMONY = [
  [0, "E4", 1], [1, "C5", 1.5], [3, "C5", 1], [4, "E5", 2],
  [6, "G5", 1], [7, "B5", 1], [8, "G5", 1], [9, "F5", 1], [10, "D5", 1], [11, "G5", 1], [12, "E5", 3],
];
// Bass notes, each one beat long, walking under the tune.
const BASS = ["C3", "C3", "G2", "G2", "C3", "C3", "G2", "G2", "G2", "G2", "G2", "G2", "F2", "F2", "G2"];
const BASS_END = ["C3", 3];

const FIREWORK_SOUNDS_UNTIL = 30; // schedule fireworks this far ahead; leaving early stops them
const FLIGHT_SECONDS = 0.9;

/** The celebration sounds, in time order. goldSparkle adds the gold shimmer cascade. */
export function celebrationSoundPlan({ goldSparkle = false } = {}) {
  const plan = [];
  const add = (sound, at, extra = {}) => plan.push({ sound, at, ...extra });

  // Two party horn blasts: a short one, then a longer one.
  add("horn", 0, { length: 0.28 });
  add("horn", 0.32, { length: 0.5 });

  const beat = (b) => FANFARE_START + b * BEAT;
  for (const [b, note, length] of MELODY) add("melody", beat(b), { note: N[note], length: length * BEAT * 0.95 });
  for (const [b, note, length] of HARMONY) add("harmony", beat(b), { note: N[note], length: length * BEAT * 0.95 });
  BASS.forEach((note, b) => add("bass", beat(b), { note: N[note], length: BEAT * 0.9 }));
  add("bass", beat(BASS.length), { note: N[BASS_END[0]], length: BASS_END[1] * BEAT });

  // The crowd cheers and applauds under the fanfare, then again as fireworks go off.
  add("crowd", 0.1, { length: 4.5 });
  add("crowd", 4.2, { length: 4 });

  for (const burst of fireworkBurstsBetween(0, FIREWORK_SOUNDS_UNTIL)) {
    add("whistle", burst.launchAt, { length: FLIGHT_SECONDS });
    add("pop", burst.at, { length: 0.6 });
  }

  if (goldSparkle) {
    // A rising, twinkling cascade of chimes, repeated once.
    const cascade = ["C6", "E6", "G6", "C7", "G6", "C7", "E7", "G7"];
    for (const start of [0.9, 2.6]) {
      cascade.forEach((note, i) => add("shimmer", start + i * 0.07, { note: N[note], length: 0.35 }));
    }
  }

  return plan.sort((a, b) => a.at - b.at);
}

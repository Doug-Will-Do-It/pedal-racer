// The Finish celebration show: multi-wave confetti, fireworks, and the big
// trophy with twinkling stars. These are plain rules with no drawing or sound,
// so they're easy to test. draw-celebration.js paints what celebrationShow()
// says, and sounds.js plays sounds at the moments fireworkBurstsBetween() gives.
//
// Everyone gets the full party. When the Rider beats the Computer racer
// (goldSparkle), the trophy turns extra-sparkly gold and bonus star bursts join in.
//
// Positions are in grid pixels (see draw.js). Time is seconds since the finish.

import { createConfetti, stepConfetti } from "./confetti.js";

export const CONFETTI_WAVE_SECONDS = 2.5; // a fresh confetti wave this often
const FIRST_BURST = 130; // pieces in the first big confetti burst
const LATER_WAVE = 60; // pieces in each fresh wave
const MAX_CONFETTI = 320; // never more pieces than this on screen

// Fireworks come in repeating rounds. Each one launches this many seconds
// into its round, from this spot across the screen, and bursts this high up.
const ROUND_SECONDS = 2.4;
const ROCKETS = [
  { launch: 0.0, x: 0.14, burstY: 34, color: "#ff4d6d" },
  { launch: 0.7, x: 0.86, burstY: 28, color: "#ffd23f" },
  { launch: 1.4, x: 0.3, burstY: 46, color: "#5c94fc" },
  { launch: 1.9, x: 0.7, burstY: 40, color: "#3cb44b" },
];
const FLIGHT_SECONDS = 0.9; // how long a rocket climbs before it bursts
const BURST_SECONDS = 1.1; // how long the sparks stay visible
const SPARK_COUNT = 18;
const SPARK_SPEED = 32; // grid pixels per second

const STAR_BURST_SECONDS = 1.3; // bonus gold star bursts repeat this often
const STAR_BURST_SPOTS = [[0.5, 16], [0.08, 60], [0.93, 64], [0.5, 8]];

/** Start the Finish celebration. beatComputer is true, false, or null (Little Rider). */
export function createCelebration(width, { beatComputer = null, random = Math.random } = {}) {
  return {
    time: 0,
    goldSparkle: beatComputer === true,
    confetti: createConfetti(width, FIRST_BURST, random),
    waves: 1,
    nextWaveAt: CONFETTI_WAVE_SECONDS,
    random,
  };
}

/** Move the celebration on by dt seconds, adding confetti waves when they're due. */
export function stepCelebration(celebration, dt, width, height) {
  const time = celebration.time + dt;
  let confetti = stepConfetti(celebration.confetti, dt, width, height, celebration.random);
  let { waves, nextWaveAt } = celebration;
  while (time >= nextWaveAt) {
    confetti = confetti.concat(createConfetti(width, LATER_WAVE, celebration.random));
    waves += 1;
    nextWaveAt += CONFETTI_WAVE_SECONDS;
  }
  // Keep the newest pieces if there are too many.
  if (confetti.length > MAX_CONFETTI) confetti = confetti.slice(confetti.length - MAX_CONFETTI);
  return { ...celebration, time, confetti, waves, nextWaveAt };
}

/** Where the big trophy sits: up in the sky on the left, clear of the buttons. */
export function trophySpot(width) {
  return { x: Math.round(width * 0.27), y: 44 };
}

// Every firework that launches, in order, as { launchAt, burstAt, x, burstY, color }.
function* fireworks(until) {
  for (let round = 0; round * ROUND_SECONDS < until; round++) {
    for (const rocket of ROCKETS) {
      yield { ...rocket, launchAt: round * ROUND_SECONDS + rocket.launch, burstAt: round * ROUND_SECONDS + rocket.launch + FLIGHT_SECONDS };
    }
  }
}

/**
 * The moments fireworks burst, between from and to seconds after the finish.
 * Each is { at, launchAt }. The sounds use this list, so pops match the picture.
 */
export function fireworkBurstsBetween(from, to) {
  const list = [];
  for (const f of fireworks(to)) {
    if (f.burstAt >= from && f.burstAt < to) list.push({ at: f.burstAt, launchAt: f.launchAt });
  }
  return list.sort((a, b) => a.at - b.at);
}

/** What to draw right now: confetti, rockets, bursts, the trophy, stars and star bursts. */
export function celebrationShow(celebration, width) {
  const { time, goldSparkle } = celebration;
  const rockets = [];
  const bursts = [];
  for (const f of fireworks(time + 0.001)) {
    const x = f.x * width;
    if (time >= f.launchAt && time < f.burstAt) {
      const climb = (time - f.launchAt) / FLIGHT_SECONDS;
      rockets.push({ x, y: 180 - (180 - f.burstY) * climb, color: f.color });
    } else if (time >= f.burstAt && time < f.burstAt + BURST_SECONDS) {
      const age = time - f.burstAt;
      const sparks = [];
      for (let i = 0; i < SPARK_COUNT; i++) {
        const angle = (i / SPARK_COUNT) * Math.PI * 2;
        const reach = SPARK_SPEED * age * (0.75 + ((i * 7) % 5) / 10);
        sparks.push({ x: x + Math.cos(angle) * reach, y: f.burstY + Math.sin(angle) * reach + 14 * age * age, lit: i % 3 !== Math.floor(age * 12) % 3 });
      }
      bursts.push({ x, y: f.burstY, color: f.color, sparks, age });
    }
  }

  const spot = trophySpot(width);
  const trophy = {
    x: spot.x,
    y: spot.y - Math.abs(Math.sin(time * 3.2)) * 5,
    bounce: Math.abs(Math.sin(time * 3.2)),
    glow: 0.5 + 0.5 * Math.sin(time * 5),
    gold: goldSparkle,
  };

  const starCount = goldSparkle ? 10 : 6;
  const stars = [];
  for (let i = 0; i < starCount; i++) {
    const angle = (i / starCount) * Math.PI * 2 + time * 0.4;
    stars.push({
      x: spot.x + Math.cos(angle) * 30,
      y: spot.y + Math.sin(angle) * 24,
      lit: (i + Math.floor(time * 6)) % 3 !== 0,
      big: goldSparkle && i % 2 === 0,
    });
  }

  const starBursts = [];
  if (goldSparkle) {
    const n = Math.floor(time / STAR_BURST_SECONDS);
    for (const k of [n - 1, n]) {
      if (k < 0) continue;
      const age = time - k * STAR_BURST_SECONDS;
      if (age > 0.9) continue;
      const [fx, fy] = STAR_BURST_SPOTS[k % STAR_BURST_SPOTS.length];
      const sparks = [];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        sparks.push({ x: fx * width + Math.cos(angle) * (4 + age * 22), y: fy + Math.sin(angle) * (4 + age * 22) });
      }
      starBursts.push({ sparks });
    }
  }

  return { confetti: celebration.confetti, rockets, bursts, trophy, stars, starBursts };
}

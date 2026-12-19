import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createCelebration, stepCelebration, celebrationShow, fireworkBurstsBetween, trophySpot, CONFETTI_WAVE_SECONDS,
} from "../src/celebration.js";

// A predictable stand-in for Math.random.
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const WIDTH = 320;
const HEIGHT = 180;

function run(celebration, seconds, step = 1 / 60) {
  let c = celebration;
  for (let t = 0; t < seconds; t += step) c = stepCelebration(c, step, WIDTH, HEIGHT);
  return c;
}

test("gold sparkle only when the Rider beat the Computer racer", () => {
  assert.equal(createCelebration(WIDTH, { beatComputer: true }).goldSparkle, true);
  assert.equal(createCelebration(WIDTH, { beatComputer: false }).goldSparkle, false);
  assert.equal(createCelebration(WIDTH, { beatComputer: null }).goldSparkle, false); // Little Rider
});

test("the Finish celebration starts with a big confetti burst", () => {
  const c = createCelebration(WIDTH, { beatComputer: null, random: seeded() });
  assert.ok(c.confetti.length >= 90);
});

test("a fresh confetti wave arrives every couple of seconds", () => {
  let c = createCelebration(WIDTH, { beatComputer: null, random: seeded() });
  assert.equal(c.waves, 1);
  c = run(c, CONFETTI_WAVE_SECONDS - 0.2);
  assert.equal(c.waves, 1);
  c = run(c, 0.3);
  assert.equal(c.waves, 2);
  c = run(c, CONFETTI_WAVE_SECONDS);
  assert.equal(c.waves, 3);
});

test("confetti never grows without limit, however long the Finish screen stays up", () => {
  const c = run(createCelebration(WIDTH, { beatComputer: true, random: seeded() }), 120);
  assert.ok(c.confetti.length <= 400, "got " + c.confetti.length);
});

test("fireworks launch from the bottom and rise before they burst", () => {
  const c = run(createCelebration(WIDTH, { beatComputer: null, random: seeded() }), 0.3);
  const show = celebrationShow(c, WIDTH);
  assert.ok(show.rockets.length > 0, "a rocket is on its way up");
  for (const rocket of show.rockets) {
    assert.ok(rocket.y > HEIGHT / 2, "still near the bottom");
    assert.ok(rocket.y < HEIGHT);
  }
});

test("a firework bursts into sparks in the sky", () => {
  const c = run(createCelebration(WIDTH, { beatComputer: null, random: seeded() }), 1.3);
  const show = celebrationShow(c, WIDTH);
  assert.ok(show.bursts.length > 0, "a burst is showing");
  for (const burst of show.bursts) {
    assert.ok(burst.y < HEIGHT * 0.45, "bursts happen in the sky");
    assert.ok(burst.sparks.length >= 8);
  }
});

test("fireworks keep coming while the Finish screen stays up", () => {
  const bursts = fireworkBurstsBetween(0, 12);
  assert.ok(bursts.length >= 6, "got " + bursts.length);
  for (let i = 1; i < bursts.length; i++) assert.ok(bursts[i].at > bursts[i - 1].at);
});

test("the trophy bounces and its stars twinkle", () => {
  const start = createCelebration(WIDTH, { beatComputer: null, random: seeded() });
  const a = celebrationShow(run(start, 0.1), WIDTH);
  const b = celebrationShow(run(start, 0.35), WIDTH);
  assert.notEqual(a.trophy.bounce, b.trophy.bounce);
  assert.notDeepEqual(a.stars.map((s) => s.lit), b.stars.map((s) => s.lit));
  assert.ok(a.stars.length >= 4);
});

test("the gold trophy is extra sparkly, with bonus star bursts", () => {
  const normal = celebrationShow(run(createCelebration(WIDTH, { beatComputer: false, random: seeded() }), 1.5), WIDTH);
  const gold = celebrationShow(run(createCelebration(WIDTH, { beatComputer: true, random: seeded() }), 1.5), WIDTH);
  assert.equal(normal.trophy.gold, false);
  assert.equal(gold.trophy.gold, true);
  assert.equal(normal.starBursts.length, 0);
  assert.ok(gold.starBursts.length > 0);
  assert.ok(gold.stars.length > normal.stars.length);
});

test("the trophy sits in the sky, well away from Ride again? and the home button", () => {
  const spot = trophySpot(WIDTH);
  assert.ok(spot.x > WIDTH * 0.2 && spot.x < WIDTH * 0.35, "left of centre, clear of Ride again?");
  assert.ok(spot.y < HEIGHT * 0.35, "up in the sky");
});

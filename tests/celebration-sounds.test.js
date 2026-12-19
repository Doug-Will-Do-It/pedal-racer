import { test } from "node:test";
import assert from "node:assert/strict";
import { celebrationSoundPlan } from "../src/celebration-sounds.js";
import { fireworkBurstsBetween } from "../src/celebration.js";

const kinds = (plan) => new Set(plan.map((s) => s.sound));

test("every finish gets the party horn, the fanfare, the crowd and fireworks", () => {
  for (const goldSparkle of [false, true]) {
    const got = kinds(celebrationSoundPlan({ goldSparkle }));
    for (const sound of ["horn", "melody", "harmony", "bass", "crowd", "whistle", "pop"]) {
      assert.ok(got.has(sound), sound + " is in the celebration (gold: " + goldSparkle + ")");
    }
  }
});

test("the party horn blasts right at the finish line", () => {
  const horn = celebrationSoundPlan({ goldSparkle: false }).filter((s) => s.sound === "horn");
  assert.ok(horn.length >= 1);
  assert.ok(horn[0].at < 0.2);
});

test("the victory fanfare is fuller than the old four-note tune", () => {
  const plan = celebrationSoundPlan({ goldSparkle: false });
  const melody = plan.filter((s) => s.sound === "melody");
  assert.ok(melody.length > 4, "more than four melody notes");
  assert.ok(plan.some((s) => s.sound === "harmony"));
  assert.ok(plan.some((s) => s.sound === "bass"));
});

test("firework pops happen exactly when the fireworks burst on screen", () => {
  const pops = celebrationSoundPlan({ goldSparkle: false }).filter((s) => s.sound === "pop").map((s) => s.at);
  const bursts = fireworkBurstsBetween(0, 30).map((b) => b.at);
  assert.deepEqual(pops, bursts);
  const whistles = celebrationSoundPlan({ goldSparkle: false }).filter((s) => s.sound === "whistle").map((s) => s.at);
  assert.deepEqual(whistles, fireworkBurstsBetween(0, 30).map((b) => b.launchAt));
});

test("the gold shimmer chime cascade plays only when beating the Computer racer", () => {
  assert.ok(!kinds(celebrationSoundPlan({ goldSparkle: false })).has("shimmer"));
  const shimmer = celebrationSoundPlan({ goldSparkle: true }).filter((s) => s.sound === "shimmer");
  assert.ok(shimmer.length >= 6, "a cascade of chimes");
});

test("the sound plan is in time order", () => {
  const plan = celebrationSoundPlan({ goldSparkle: true });
  for (let i = 1; i < plan.length; i++) assert.ok(plan[i].at >= plan[i - 1].at);
});

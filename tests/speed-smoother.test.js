import { test } from "node:test";
import assert from "node:assert/strict";
import { createSmoother, addReading, pedalRateAt } from "../src/speed-smoother.js";

// pedalRateAt returns how fast the Rider is pedaling, in turns per second.

test("a steady forward reading gives that pedaling rate", () => {
  let s = createSmoother();
  s = addReading(s, { pedalSpeed: 1.5, pedalCounter: 100 }, 10.0);
  assert.equal(pedalRateAt(s, 10.1), 1.5);
});

test("speed reading 0 mid-stroke while the pedal counter rises still counts as pedaling", () => {
  let s = createSmoother();
  s = addReading(s, { pedalSpeed: 1.5, pedalCounter: 100 }, 10.0);
  s = addReading(s, { pedalSpeed: 0, pedalCounter: 103 }, 10.2);
  assert.equal(pedalRateAt(s, 10.3), 1.5);
});

test("the pedal counter wrapping past 65535 still counts as going forward", () => {
  let s = createSmoother();
  s = addReading(s, { pedalSpeed: 1, pedalCounter: 65534 }, 10.0);
  s = addReading(s, { pedalSpeed: 0, pedalCounter: 2 }, 10.2);
  assert.equal(pedalRateAt(s, 10.3), 1);
});

test("a 0 reading with the counter not moving means the Rider stopped", () => {
  let s = createSmoother();
  s = addReading(s, { pedalSpeed: 1.5, pedalCounter: 100 }, 10.0);
  s = addReading(s, { pedalSpeed: 0, pedalCounter: 100 }, 10.2);
  assert.equal(pedalRateAt(s, 10.2), 0);
});

test("with no new readings, the last rate is held briefly and then fades to 0", () => {
  let s = createSmoother();
  s = addReading(s, { pedalSpeed: 2, pedalCounter: 100 }, 10.0);
  assert.equal(pedalRateAt(s, 10.2), 2, "held for a moment");
  const fading = pedalRateAt(s, 10.5);
  assert.ok(fading > 0 && fading < 2, "fading after the hold");
  assert.equal(pedalRateAt(s, 11.0), 0, "gone after the fade");
});

test("pedaling backwards does nothing", () => {
  let s = createSmoother();
  s = addReading(s, { pedalSpeed: -1.5, pedalCounter: 100 }, 10.0);
  assert.equal(pedalRateAt(s, 10.1), 0);
  s = addReading(s, { pedalSpeed: 0, pedalCounter: 90 }, 10.2);
  assert.equal(pedalRateAt(s, 10.3), 0, "the counter going down is not pedaling");
});

// Speed smoother: turns the Bike's jumpy pedal readings into a steady rate.
//
// Why it's needed (see docs/bluetooth-protocol.md):
//  - The Bike only sends a reading when something changes, so long gaps happen.
//  - Its speed number sometimes reads 0 in the middle of a pedal stroke.
// So: if the speed reads 0 but the pedal counter moved forward, the Rider is
// still pedaling. And with no new readings, we hold the last rate for a moment
// and then fade it out.
//
// Pure logic: you pass the time in, so tests can control the clock.

// Keep the last rate this long after a reading (seconds).
export const HOLD_SECONDS = 0.25;
// Then fade it to zero over this long (seconds).
export const FADE_SECONDS = 0.5;

/** A new smoother: no pedaling yet. */
export function createSmoother() {
  return { rate: 0, lastPedalTime: -Infinity, lastCounter: null };
}

// How far the counter moved forward, allowing for it wrapping past 65535.
// Small forward moves (under 256) count; anything else is not pedaling.
function forwardCounterStep(previous, current) {
  if (previous === null) return 0;
  const step = (current - previous + 65536) % 65536;
  return step > 0 && step < 256 ? step : 0;
}

/**
 * Add one reading from the Bike, at time now (in seconds).
 * reading = { pedalSpeed, pedalCounter }. Returns a new smoother.
 */
export function addReading(smoother, reading, now) {
  const step = forwardCounterStep(smoother.lastCounter, reading.pedalCounter);
  const next = { ...smoother, lastCounter: reading.pedalCounter };

  if (reading.pedalSpeed > 0) {
    // Pedaling forward: use the Bike's speed.
    next.rate = reading.pedalSpeed;
    next.lastPedalTime = now;
  } else if (reading.pedalSpeed === 0 && step > 0 && smoother.rate > 0) {
    // Speed read 0 but the pedals moved forward: still pedaling, keep the rate.
    next.lastPedalTime = now;
  } else {
    // Stopped, or pedaling backwards (which does nothing).
    next.rate = 0;
  }
  return next;
}

/** How fast the Rider is pedaling at time now, in turns per second. */
export function pedalRateAt(smoother, now) {
  const age = now - smoother.lastPedalTime;
  if (age <= HOLD_SECONDS) return smoother.rate;
  const fade = 1 - (age - HOLD_SECONDS) / FADE_SECONDS;
  return fade > 0 ? smoother.rate * fade : 0;
}

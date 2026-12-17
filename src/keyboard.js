// Keyboard controls: a stand-in for the Bike, used for testing on the Mac.
//
// This file only tracks which keys are held down. Turning keys into game
// actions (like "pedaling") happens in main.js.

// The arrow keys that count as pedaling for now.
export const PEDAL_KEYS = ["ArrowUp", "ArrowRight"];

/** Keeps track of which keys are currently held down. */
export function createKeyboard() {
  const held = new Set();

  return {
    keyDown(key) {
      held.add(key);
    },
    keyUp(key) {
      held.delete(key);
    },
    /** Forget every key, e.g. when the window loses focus. */
    clear() {
      held.clear();
    },
    /** True while any of the given keys is held down. */
    isAnyHeld(keys) {
      return keys.some((key) => held.has(key));
    },
  };
}

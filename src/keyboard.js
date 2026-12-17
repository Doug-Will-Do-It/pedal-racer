// Keyboard controls: a stand-in for the Bike, used for testing on the Mac.
//
//   Up arrow     - pedal (hold it down)
//   Left arrow   - steer left: move one Lane toward the back of the track
//   Right arrow  - steer right: move one Lane toward the front of the track
//   Spacebar     - Boost
//
// The on-screen touch buttons (touch-controls.js) feed into this too: steering
// and Boost taps act like key presses, and the touch pedal is its own "key",
// TOUCH_PEDAL_KEY, so it never gets mixed up with the real Up arrow.
//
// This file only tracks keys. Turning them into game actions happens in main.js.

export const TOUCH_PEDAL_KEY = "TouchPedal";
export const PEDAL_KEYS = ["ArrowUp", TOUCH_PEDAL_KEY];
export const STEER_LEFT_KEY = "ArrowLeft";
export const STEER_RIGHT_KEY = "ArrowRight";
export const BOOST_KEY = " ";

/** Keeps track of which keys are held down, and which were just pressed. */
export function createKeyboard() {
  const held = new Set();
  let presses = []; // keys pressed since the last takePresses()

  return {
    keyDown(key) {
      // Holding a key makes the browser repeat keydown; only count the first one.
      if (!held.has(key)) presses.push(key);
      held.add(key);
    },
    keyUp(key) {
      held.delete(key);
    },
    /** Forget every key, e.g. when the window loses focus. */
    clear() {
      held.clear();
      presses = [];
    },
    /** True while any of the given keys is held down. */
    isAnyHeld(keys) {
      return keys.some((key) => held.has(key));
    },
    /** The keys pressed since the last call, oldest first. */
    takePresses() {
      const taken = presses;
      presses = [];
      return taken;
    },
  };
}

// Touch buttons: big on-screen buttons for playing on the iPad without the
// Bike or a keyboard. They work by feeding the keyboard tracker
// (keyboard.js), so the rest of the game doesn't need to know about them.
//
//   left side:  steer up (one Lane back) and steer down (one Lane forward)
//   right side: Pedal (hold it) and Boost (tap it)

import { TOUCH_PEDAL_KEY, STEER_LEFT_KEY, STEER_RIGHT_KEY, BOOST_KEY } from "./keyboard.js";

/** Show the touch buttons only during a Race, on a touch screen, without the Bike. */
export function shouldShowTouchControls({ screen, bikeConnected, touchScreen }) {
  return touchScreen && !bikeConnected && screen === "race";
}

/**
 * The touch pedal: pedaling while at least one finger is on it. Each finger is
 * tracked by its pointer id, so lifting one of two fingers doesn't stop it.
 */
export function createTouchPedal(keyboard) {
  const fingers = new Set();
  return {
    down(pointerId) {
      fingers.add(pointerId);
      keyboard.keyDown(TOUCH_PEDAL_KEY);
    },
    up(pointerId) {
      fingers.delete(pointerId);
      if (fingers.size === 0) keyboard.keyUp(TOUCH_PEDAL_KEY);
    },
    /** True while any finger is on the pedal. */
    isHeld() {
      return fingers.size > 0;
    },
  };
}

/** True on screens you can touch, like the iPad. */
export function isTouchScreen() {
  // ?touch=1 in the address forces the buttons on, for testing on the Mac.
  if (new URLSearchParams(window.location.search).get("touch") === "1") return true;
  return navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches;
}

/** Wire up the touch buttons in the page to the keyboard tracker. */
export function attachTouchControls(keyboard) {
  const pedal = createTouchPedal(keyboard);
  const pedalButton = document.getElementById("touch-pedal");

  pedalButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    // Keep getting this finger's events even if it slides off the button.
    pedalButton.setPointerCapture?.(event.pointerId);
    pedal.down(event.pointerId);
    pedalButton.classList.add("pressed");
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    pedalButton.addEventListener(type, (event) => {
      pedal.up(event.pointerId);
      pedalButton.classList.toggle("pressed", pedal.isHeld());
    });
  }

  // Steering and Boost are taps: each tap is one key press.
  const taps = { "touch-steer-up": STEER_LEFT_KEY, "touch-steer-down": STEER_RIGHT_KEY, "touch-boost": BOOST_KEY };
  for (const [id, key] of Object.entries(taps)) {
    document.getElementById(id).addEventListener("pointerdown", (event) => {
      event.preventDefault();
      keyboard.keyDown(key);
      keyboard.keyUp(key);
    });
  }
}

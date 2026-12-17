import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldShowTouchControls, createTouchPedal } from "../src/touch-controls.js";
import { createKeyboard, PEDAL_KEYS, TOUCH_PEDAL_KEY } from "../src/keyboard.js";

test("touch buttons show during a Race on a touch screen without the Bike", () => {
  assert.equal(shouldShowTouchControls({ screen: "race", bikeConnected: false, touchScreen: true }), true);
});

test("touch buttons hide when the Bike is connected", () => {
  assert.equal(shouldShowTouchControls({ screen: "race", bikeConnected: true, touchScreen: true }), false);
});

test("touch buttons hide on screens without a Race, and on screens without touch", () => {
  for (const screen of ["start", "modes", "finished"]) {
    assert.equal(shouldShowTouchControls({ screen, bikeConnected: false, touchScreen: true }), false);
  }
  assert.equal(shouldShowTouchControls({ screen: "race", bikeConnected: false, touchScreen: false }), false);
});

test("holding the touch pedal counts as pedaling, like holding the Up arrow", () => {
  const keyboard = createKeyboard();
  const pedal = createTouchPedal(keyboard);
  pedal.down(1);
  assert.equal(keyboard.isAnyHeld(PEDAL_KEYS), true);
  pedal.up(1);
  assert.equal(keyboard.isAnyHeld(PEDAL_KEYS), false);
});

test("the touch pedal keeps going until every finger on it lets go", () => {
  const keyboard = createKeyboard();
  const pedal = createTouchPedal(keyboard);
  pedal.down(1);
  pedal.down(2);
  pedal.up(1);
  assert.equal(keyboard.isAnyHeld([TOUCH_PEDAL_KEY]), true);
  pedal.up(2);
  assert.equal(keyboard.isAnyHeld([TOUCH_PEDAL_KEY]), false);
});

test("the touch pedal and the Up arrow don't cancel each other out", () => {
  const keyboard = createKeyboard();
  const pedal = createTouchPedal(keyboard);
  keyboard.keyDown("ArrowUp");
  pedal.down(1);
  pedal.up(1);
  assert.equal(keyboard.isAnyHeld(PEDAL_KEYS), true);
});

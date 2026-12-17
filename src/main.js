// Main: connects the keyboard, the Race rules and the drawing.
//
// Every frame the browser calls loop(), which:
//   1. works out how much time has passed,
//   2. reads the keyboard,
//   3. steps the Race rules forward,
//   4. draws the new Race.

import { createRace, stepRace } from "./race.js";
import { createKeyboard, PEDAL_KEYS } from "./keyboard.js";
import { drawRace } from "./draw.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const keyboard = createKeyboard();

let race = createRace();

// Make the canvas match the screen size, including sharp screens like the iPad's.
function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
}
window.addEventListener("resize", resize);
resize();

// Keyboard: remember which keys are held down.
window.addEventListener("keydown", (event) => {
  // Stop the arrow keys and spacebar from scrolling the page.
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
  keyboard.keyDown(event.key);
});
window.addEventListener("keyup", (event) => {
  keyboard.keyUp(event.key);
});
// If the window loses focus, forget held keys so the Rider doesn't keep going.
window.addEventListener("blur", () => keyboard.clear());

let lastTime = null;

function loop(now) {
  if (lastTime === null) lastTime = now;
  // Seconds since the last frame. Cap it so a paused tab doesn't jump far.
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  const input = { pedaling: keyboard.isAnyHeld(PEDAL_KEYS) };
  race = stepRace(race, input, dt);

  drawRace(ctx, canvas, race);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

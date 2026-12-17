// Main: connects the inputs (keyboard and Bike), the Race rules and the drawing.
//
// Every frame the browser calls loop(), which:
//   1. works out how much time has passed,
//   2. reads the keyboard and the Bike,
//   3. steps the Race rules forward,
//   4. draws the new Race.

import { createRace, stepRace } from "./race.js";
import { createKeyboard, PEDAL_KEYS } from "./keyboard.js";
import { drawRace } from "./draw.js";
import { bluetoothAvailable, connectBike } from "./bike-link.js";
import { decodeBikePacket } from "./bike-protocol.js";
import { createSmoother, addReading, pedalRateAt } from "./speed-smoother.js";

// Pedaling this fast (turns per second) counts as full effort.
const FULL_EFFORT_PEDAL_RATE = 2;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const keyboard = createKeyboard();

const startScreen = document.getElementById("start-screen");
const connectButton = document.getElementById("connect-bike");
const keyboardButton = document.getElementById("play-keyboard");
const startMessage = document.getElementById("start-message");

let race = createRace();
let playing = false; // false while the start screen is showing

// --- The Bike ----------------------------------------------------------------

let bike = null; // set once connected
let smoother = createSmoother();
let bikeInputs = null; // the last good inputs from the Bike

const nowSeconds = () => performance.now() / 1000;

// Called with every raw packet from the Bike.
function handleBikePacket(bytes) {
  const packet = decodeBikePacket(bytes);
  // Drop broken packets and error packets: keep the last good inputs.
  if (!packet || packet.error) return;
  bikeInputs = packet.inputs;
  smoother = addReading(smoother, packet.inputs, nowSeconds());
}

function handleBikeDisconnect() {
  bike = null;
  bikeInputs = null;
  smoother = createSmoother();
}

if (!bluetoothAvailable()) {
  document.getElementById("bluetooth-help").hidden = false;
  connectButton.hidden = true;
}

connectButton.addEventListener("click", async () => {
  startMessage.textContent = "Pick FPDRP30 from the list…";
  try {
    const connected = await connectBike({
      onPacket: handleBikePacket,
      onDisconnect: handleBikeDisconnect,
    });
    if (!connected) {
      startMessage.textContent = "No bike picked. Tap Connect bike to try again.";
      return;
    }
    bike = connected;
    startMessage.textContent = "";
    startPlaying();
  } catch (error) {
    startMessage.textContent = error.message + ". You can still play with the keyboard.";
  }
});

keyboardButton.addEventListener("click", () => startPlaying());

function startPlaying() {
  startScreen.hidden = true;
  race = createRace();
  playing = true;
}

// --- The keyboard ------------------------------------------------------------

window.addEventListener("keydown", (event) => {
  // Stop the arrow keys and spacebar from scrolling the page.
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
  keyboard.keyDown(event.key);
});
window.addEventListener("keyup", (event) => keyboard.keyUp(event.key));
// If the window loses focus, forget held keys so the Rider doesn't keep going.
window.addEventListener("blur", () => keyboard.clear());

// How hard the Rider is pedaling, from 0 to 1, from the keyboard or the Bike.
function pedalEffort() {
  const keyboardEffort = keyboard.isAnyHeld(PEDAL_KEYS) ? 1 : 0;
  const bikeEffort = bike ? Math.min(pedalRateAt(smoother, nowSeconds()) / FULL_EFFORT_PEDAL_RATE, 1) : 0;
  return Math.max(keyboardEffort, bikeEffort);
}

// --- Screen size and the game loop -------------------------------------------

// Make the canvas match the screen size, including sharp screens like the iPad's.
function resize() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
}
window.addEventListener("resize", resize);
resize();

let lastTime = null;

function loop(now) {
  if (lastTime === null) lastTime = now;
  // Seconds since the last frame. Cap it so a paused tab doesn't jump far.
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  if (playing) {
    race = stepRace(race, { pedal: pedalEffort() }, dt);
  }

  drawRace(ctx, canvas, race);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// For checking the game by hand in the browser console: pedalRacerDebug()
window.pedalRacerDebug = () => ({ playing, race, bikeConnected: Boolean(bike), bikeInputs });

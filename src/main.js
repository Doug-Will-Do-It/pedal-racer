// Main: connects the inputs (keyboard and Bike), the Race rules and the drawing.
//
// Every frame the browser calls loop(), which:
//   1. works out how much time has passed,
//   2. reads the keyboard and the Bike,
//   3. steps the Race rules forward,
//   4. draws the new Race.

import { createRace, stepRace, pauseRace, resumeRace } from "./race.js";
import { createKeyboard, PEDAL_KEYS, STEER_LEFT_KEY, STEER_RIGHT_KEY, BOOST_KEY } from "./keyboard.js";
import { greenButtonPressed } from "./bike-buttons.js";
import { createSteering, readSteering } from "./steering.js";
import { drawRace, drawModePicture } from "./draw.js";
import { buildTrack } from "./tracks.js";
import { bluetoothAvailable, connectBike, openBike } from "./bike-link.js";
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
const modeScreen = document.getElementById("mode-screen");
const reconnectScreen = document.getElementById("reconnect-screen");
const reconnectButton = document.getElementById("reconnect-bike");
const reconnectMessage = document.getElementById("reconnect-message");

let race = createRace();
let displayLane = race.lane; // slides smoothly toward race.lane for drawing
let rivalDisplayLane = 0; // the same for the Computer racer
let playing = false; // true only while a Race is on screen
let mode = "little"; // the mode picked last

// --- The Bike ----------------------------------------------------------------

let bike = null; // set once connected
let lastDevice = null; // the Bike picked last time, so Reconnect can skip the list
let smoother = createSmoother();
let bikeInputs = null; // the last good inputs from the Bike
let steering = createSteering();
let bikeLaneChanges = 0; // lane changes from the handlebars since the last frame
let bikeBoostPressed = false; // the green button went down since the last frame

const nowSeconds = () => performance.now() / 1000;

// Called with every raw packet from the Bike.
function handleBikePacket(bytes) {
  const packet = decodeBikePacket(bytes);
  // Drop broken packets and error packets: keep the last good inputs.
  if (!packet || packet.error) return;
  if (greenButtonPressed(bikeInputs, packet.inputs)) bikeBoostPressed = true;
  bikeInputs = packet.inputs;
  smoother = addReading(smoother, packet.inputs, nowSeconds());
  const steered = readSteering(steering, packet.inputs.steering);
  steering = steered.steering;
  bikeLaneChanges += steered.laneChange;
}

const bikeCallbacks = { onPacket: handleBikePacket, onDisconnect: handleBikeDisconnect };

function handleBikeDisconnect() {
  bike = null;
  bikeInputs = null;
  smoother = createSmoother();
  steering = createSteering();
  bikeLaneChanges = 0;
  bikeBoostPressed = false;
  // In the middle of a Race: pause and show the big Reconnect button.
  if (playing) {
    race = pauseRace(race);
    reconnectMessage.textContent = "";
    reconnectScreen.hidden = false;
  }
}

// Reconnect: first try the same Bike without the list; if that fails, show the list.
reconnectButton.addEventListener("click", async () => {
  if (reconnectButton.disabled) return; // already trying
  reconnectButton.disabled = true;
  reconnectMessage.textContent = "Connecting…";
  try {
    await tryReconnect();
  } finally {
    reconnectButton.disabled = false;
  }
});

async function tryReconnect() {
  let connected = null;
  try {
    if (lastDevice) connected = await openBike(lastDevice, bikeCallbacks);
  } catch (error) {
    console.warn("Quick reconnect failed, asking to pick the bike:", error);
  }
  try {
    if (!connected) connected = await connectBike(bikeCallbacks);
  } catch (error) {
    reconnectMessage.textContent = error.message + ". Check the bike is on, then tap Reconnect.";
    return;
  }
  if (!connected) {
    reconnectMessage.textContent = "No bike picked. Tap Reconnect to try again.";
    return;
  }
  useBike(connected);
  reconnectScreen.hidden = true;
  race = resumeRace(race);
}

function useBike(connected) {
  bike = connected;
  lastDevice = connected.device;
}

if (!bluetoothAvailable()) {
  document.getElementById("bluetooth-help").hidden = false;
  connectButton.hidden = true;
}

connectButton.addEventListener("click", async () => {
  startMessage.textContent = "Pick FPDRP30 from the list…";
  try {
    const connected = await connectBike(bikeCallbacks);
    if (!connected) {
      startMessage.textContent = "No bike picked. Tap Connect bike to try again.";
      return;
    }
    useBike(connected);
    startMessage.textContent = "";
    startPlaying();
  } catch (error) {
    startMessage.textContent = error.message + ". You can still play with the keyboard.";
  }
});

keyboardButton.addEventListener("click", () => startPlaying());

// After connecting (or picking the keyboard), show the mode choice.
function startPlaying() {
  startScreen.hidden = true;
  modeScreen.hidden = false;
}

for (const picture of document.querySelectorAll(".mode-picture")) {
  drawModePicture(picture, picture.dataset.mode);
}
document.getElementById("mode-little").addEventListener("click", () => startRace("little"));
document.getElementById("mode-big").addEventListener("click", () => startRace("big"));

function startRace(pickedMode) {
  mode = pickedMode;
  modeScreen.hidden = true;
  race = createRace(mode, buildTrack(mode));
  displayLane = race.lane;
  rivalDisplayLane = race.rival ? race.rival.lane : 0;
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

// Lane changes and Boost presses since the last frame, from the keyboard and the Bike.
function takePresses() {
  let change = bikeLaneChanges;
  let boost = bikeBoostPressed;
  bikeLaneChanges = 0;
  bikeBoostPressed = false;
  for (const key of keyboard.takePresses()) {
    if (key === STEER_LEFT_KEY) change -= 1;
    if (key === STEER_RIGHT_KEY) change += 1;
    if (key === BOOST_KEY) boost = true;
  }
  // One Lane per frame at most; extra presses in the same frame are dropped.
  return { laneChange: Math.sign(change), boost };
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
    race = stepRace(race, { pedal: pedalEffort(), ...takePresses() }, dt);
  } else {
    takePresses(); // ignore presses made on the other screens
  }
  // Slide the drawn Lane toward the real one, so lane changes look smooth.
  const slide = Math.min(1, dt * 12);
  displayLane += (race.lane - displayLane) * slide;
  if (race.rival) rivalDisplayLane += (race.rival.lane - rivalDisplayLane) * slide;

  drawRace(ctx, canvas, { race, displayLane, rivalDisplayLane });
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// For checking the game by hand in the browser console: pedalRacerDebug()
window.pedalRacerDebug = () => ({
  playing,
  mode,
  race: { ...race, track: undefined },
  bikeConnected: Boolean(bike),
  bikeInputs,
});

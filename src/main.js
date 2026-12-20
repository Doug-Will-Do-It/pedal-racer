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
import { gridWidth, PIXEL_HEIGHT } from "./draw.js";
import { drawFirstPerson, drawModePicture } from "./draw-first-person.js";
import { handlebarTurn } from "./handlebars.js";
import * as flowRules from "./game-flow.js";
import { unlockAudio, getAudio, playCheer, stopCelebration } from "./sounds.js";
import { createCelebration, stepCelebration, celebrationShow } from "./celebration.js";
import { createEngine } from "./engine-sound.js";
import { shouldShowTouchControls, isTouchScreen, attachTouchControls } from "./touch-controls.js";
import { buildTrack } from "./tracks.js";
import { bluetoothAvailable, connectBike, openBike } from "./bike-link.js";
import { decodeBikePacket } from "./bike-protocol.js";
import { encodeBikeCommand, CELEBRATION_FLASH, stopFlashingCommand } from "./bike-lights.js";
import { createSmoother, addReading, pedalRateAt } from "./speed-smoother.js";
import { keepScreenAwake } from "./wake-lock.js";

// Pedaling this fast (turns per second) counts as full effort.
const FULL_EFFORT_PEDAL_RATE = 2;
// ?track=short in the address makes every track about 10 seconds long, for testing.
const SHORT_TRACK = new URLSearchParams(window.location.search).get("track") === "short";
// On the Finish screen, the green button (or Space) also means "Ride again?",
// but only after this many seconds, so a Boost press at the line doesn't skip it.
const RIDE_AGAIN_BUTTON_DELAY = 1.5;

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
const finishScreen = document.getElementById("finish-screen");
const finishMessage = document.getElementById("finish-message");
const rideAgainButton = document.getElementById("ride-again");
const homeButton = document.getElementById("home-button");
const touchControls = document.getElementById("touch-controls");
const touchScreen = isTouchScreen();

let flow = flowRules.createFlow(); // which screen is showing (see game-flow.js)
let race = createRace();
let displayLane = race.lane; // slides smoothly toward race.lane for drawing
let rivalDisplayLane = 0; // the same for the Computer racer
let confetti = []; // confetti pieces during the Finish celebration
let finishedAt = 0; // when the Finish celebration started (seconds)
let celebration = null; // the Finish celebration show (fireworks, trophy, confetti waves)

// True only while a Race is running on screen.
const isPlaying = () => flow.screen === "race";

// Show the overlays and buttons that match the current screen.
function showScreen(next) {
  flow = next;
  startScreen.hidden = flow.screen !== "start";
  modeScreen.hidden = flow.screen !== "modes";
  finishScreen.hidden = flow.screen !== "finished";
  homeButton.hidden = flow.screen !== "race" && flow.screen !== "finished";
  if (flow.screen !== "race") reconnectScreen.hidden = true;
  updateTouchControls();
}

// The touch buttons show only during a Race on a touch screen without the Bike.
function updateTouchControls() {
  touchControls.hidden = !shouldShowTouchControls({ screen: flow.screen, bikeConnected: Boolean(bike), touchScreen });
}

// --- The Bike ----------------------------------------------------------------

let bike = null; // set once connected
let lastDevice = null; // the Bike picked last time, so Reconnect can skip the list
let smoother = createSmoother();
let bikeInputs = null; // the last good inputs from the Bike
let rollingKey = null; // from the Bike's latest packet; needed to send it commands
let steering = createSteering();
let bikeLaneChanges = 0; // lane changes from the handlebars since the last frame
let bikeBoostPressed = false; // the green button went down since the last frame

const nowSeconds = () => performance.now() / 1000;

// Called with every raw packet from the Bike.
function handleBikePacket(bytes) {
  const packet = decodeBikePacket(bytes);
  if (!packet) return; // broken packet: ignore it
  rollingKey = packet.rollingKey; // error packets still carry a good key
  // Drop error packets: keep the last good inputs.
  if (packet.error) return;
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
  rollingKey = null;
  updateTouchControls();
  bikeInputs = null;
  smoother = createSmoother();
  steering = createSteering();
  bikeLaneChanges = 0;
  bikeBoostPressed = false;
  // In the middle of a Race: pause and show the big Reconnect button.
  if (isPlaying()) {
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
  updateTouchControls();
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
  showScreen(flowRules.showModes(flow));
}

for (const picture of document.querySelectorAll(".mode-picture")) {
  drawModePicture(picture, picture.dataset.mode);
}
document.getElementById("mode-little").addEventListener("click", () => beginRace("little"));
document.getElementById("mode-big").addEventListener("click", () => beginRace("big"));

function startRace(mode) {
  race = createRace(mode, buildTrack(mode, { short: SHORT_TRACK }));
  displayLane = race.lane;
  rivalDisplayLane = race.rival ? race.rival.lane : 0;
  confetti = [];
  celebration = null;
  // If the Bike dropped out, the new Race waits paused behind Reconnect.
  if (lastDevice && !bike) {
    race = pauseRace(race);
    reconnectMessage.textContent = "";
    reconnectScreen.hidden = false;
  }
}

function beginRace(mode) {
  showScreen(flowRules.startRace(flow, mode));
  startRace(mode);
}

// Send a light command to the Bike, as a bonus. It never throws and never
// holds anything up: if the Bike isn't there or refuses, nothing happens.
function sendBikeLights(command) {
  if (!bike) return;
  const block = encodeBikeCommand(command, rollingKey);
  if (!block) return; // no packet from the Bike yet, so no rolling key
  bike.sendCommand(Uint8Array.from(block)).then((worked) => {
    if (!worked) console.warn("The bike's lights didn't answer; the celebration carries on.");
  });
}

// The Rider crossed the finish line: confetti and a cheer for everyone.
function celebrate() {
  showScreen(flowRules.finishRace(flow));
  const { beatComputer } = flowRules.finishResult(race);
  finishMessage.textContent = beatComputer === true ? "You won!" : beatComputer === false ? "Great race!" : "You did it!";
  celebration = createCelebration(gridWidth(canvas), { beatComputer });
  confetti = celebration.confetti;
  finishedAt = nowSeconds();
  playCheer({ goldSparkle: celebration.goldSparkle });
  sendBikeLights(CELEBRATION_FLASH);
  rideAgainButton.focus(); // so Enter works on the keyboard
}

function rideAgain() {
  stopCelebration();
  celebration = null;
  sendBikeLights(stopFlashingCommand());
  showScreen(flowRules.rideAgain(flow));
  startRace(flow.mode);
}

rideAgainButton.addEventListener("click", () => rideAgain());
homeButton.addEventListener("click", () => {
  if (flow.screen === "finished") {
    sendBikeLights(stopFlashingCommand());
    stopCelebration();
  }
  showScreen(flowRules.goHome(flow));
  confetti = [];
  celebration = null;
});

// Sound can only start after a tap or key press, so wake it up on the first
// one. The engine sound is made then too, and stays silent off the race screen.
let engine = null;
function wakeUpSound() {
  const audio = unlockAudio();
  if (audio && !engine) engine = createEngine(audio);
}
// iPad Safari-based browsers (like Bluefy) are fussy about which tap counts,
// so listen for all the usual ones; extra calls are harmless.
for (const type of ["pointerdown", "touchend", "click", "keydown"]) {
  window.addEventListener(type, wakeUpSound, true);
}

// --- The keyboard ------------------------------------------------------------

window.addEventListener("keydown", (event) => {
  // Stop the arrow keys and spacebar from scrolling the page.
  if (event.key.startsWith("Arrow") || event.key === " ") event.preventDefault();
  keyboard.keyDown(event.key);
});
window.addEventListener("keyup", (event) => keyboard.keyUp(event.key));
attachTouchControls(keyboard);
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

  if (isPlaying()) {
    const before = race;
    race = stepRace(race, { pedal: pedalEffort(), ...takePresses() }, dt);
    if (flowRules.raceJustFinished(before, race)) celebrate();
  } else if (flow.screen === "finished") {
    if (celebration) {
      celebration = stepCelebration(celebration, dt, gridWidth(canvas), PIXEL_HEIGHT);
      confetti = celebration.confetti;
    }
    const { boost } = takePresses();
    if (boost && nowSeconds() - finishedAt > RIDE_AGAIN_BUTTON_DELAY) rideAgain();
  } else {
    takePresses(); // ignore presses made on the other screens
  }
  // Slide the drawn Lane toward the real one, so lane changes look smooth.
  const slide = Math.min(1, dt * 12);
  displayLane += (race.lane - displayLane) * slide;
  if (race.rival) rivalDisplayLane += (race.rival.lane - rivalDisplayLane) * slide;

  // Paused (waiting for Reconnect) counts as not racing, so the engine goes quiet.
  if (engine) engine.update(race.speed, isPlaying() && !race.paused && !race.finished);
  const turn = handlebarTurn({
    bikeSteering: bike && bikeInputs ? bikeInputs.steering : null,
    laneSlide: race.lane - displayLane,
  });
  drawFirstPerson(ctx, canvas, {
    race, displayLane, rivalDisplayLane, turn, confetti,
    celebration: flow.screen === "finished" && celebration ? celebrationShow(celebration, gridWidth(canvas)) : null,
  });
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

// For checking the game by hand in the browser console: pedalRacerDebug()
window.pedalRacerDebug = () => ({
  screen: flow.screen,
  playing: isPlaying(),
  mode: flow.mode,
  race: { ...race, track: undefined },
  sound: getAudio() ? getAudio().state : "off",
  engine: Boolean(engine),
  bikeConnected: Boolean(bike),
  bikeInputs,
});

// Keep the iPad's screen from dimming or locking while the game is open.
// If the browser can't do this, the game plays exactly as before.
keepScreenAwake(navigator, document);

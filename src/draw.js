// Drawing: paints the Race on the canvas in a chunky retro pixel style.
//
// Everything is drawn on a small "pixel grid" that is PIXEL_HEIGHT pixels tall
// and as wide as the screen's shape needs, then scaled up by a whole number so
// the pixels stay crisp squares. All art here is original, made from plain
// rectangles. One track unit is one pixel on the grid.

import { TOP_SPEED, LANE_COUNT, jumpHeight, isBoosting, isWobbling } from "./race.js";

export const PIXEL_HEIGHT = 180;
const MIN_WIDTH = 240;
const MAX_WIDTH = 400;

// The top of the dirt track, in grid pixels from the top.
const TRACK_TOP = 104;
// Where the Rider's wheels touch the ground in each Lane (0 far, 2 near).
const LANE_GROUND_Y = [128, 150, 172];
// The Rider stays this far from the left edge while the track scrolls past.
export const RIDER_X = 56;

const COLORS = {
  sky: "#5c94fc",
  cloud: "#ffffff",
  hill: "#3cb44b",
  hillDark: "#2d8a3a",
  dirt: "#c8783c",
  dirtDark: "#9c5a28",
  grass: "#6cc24a",
  line: "#f4f4f4",
  helmet: "#e63946",
  skin: "#f1c27d",
  shirt: "#ffd23f",
  pants: "#2b4c9b",
  bike: "#d0d0d0",
  wheel: "#202020",
  wood: "#8b5a2b",
  woodLight: "#c08a4a",
  shadow: "rgba(0, 0, 0, 0.25)",
};

// The front of the Rider's bike, relative to RIDER_X. A Ramp's lip lines up
// with this point at the moment the jump starts.
const RIDER_FRONT = 16;

/** Fill a rectangle on the pixel grid, snapped to whole pixels. */
export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/** Where the Rider's wheels touch the ground for a (possibly in-between) Lane. */
export function groundYForLane(lane) {
  const low = Math.floor(lane);
  const high = Math.min(low + 1, LANE_COUNT - 1);
  const t = lane - low;
  return LANE_GROUND_Y[low] + (LANE_GROUND_Y[high] - LANE_GROUND_Y[low]) * t;
}

function drawBackground(ctx, width, distance) {
  rect(ctx, 0, 0, width, PIXEL_HEIGHT, COLORS.sky);

  // Clouds drift very slowly; hills a little faster, so they look far away.
  const cloudShift = (distance * 0.05) % 200;
  for (let x = -cloudShift; x < width + 200; x += 200) {
    rect(ctx, x + 20, 24, 30, 8, COLORS.cloud);
    rect(ctx, x + 28, 18, 16, 6, COLORS.cloud);
    rect(ctx, x + 120, 40, 22, 6, COLORS.cloud);
  }

  const hillShift = (distance * 0.2) % 160;
  for (let x = -hillShift - 160; x < width + 160; x += 160) {
    ctx.fillStyle = COLORS.hill;
    ctx.beginPath();
    ctx.moveTo(x, TRACK_TOP);
    ctx.lineTo(x + 50, TRACK_TOP - 44);
    ctx.lineTo(x + 100, TRACK_TOP);
    ctx.fill();
    rect(ctx, x + 70, TRACK_TOP - 14, 90, 14, COLORS.hillDark);
  }
}

function drawTrack(ctx, width, distance) {
  rect(ctx, 0, TRACK_TOP, width, 4, COLORS.grass);
  rect(ctx, 0, TRACK_TOP + 4, width, PIXEL_HEIGHT - TRACK_TOP - 4, COLORS.dirt);

  // Dashed lines between the Lanes scroll past at full speed.
  const shift = distance % 32;
  for (let lane = 0; lane < LANE_COUNT - 1; lane++) {
    const y = (LANE_GROUND_Y[lane] + LANE_GROUND_Y[lane + 1]) / 2 + 2;
    for (let x = -shift; x < width; x += 32) rect(ctx, x, y, 14, 2, COLORS.line);
  }
  // Bumpy dirt marks.
  const markShift = distance % 48;
  for (let x = -markShift; x < width; x += 48) {
    rect(ctx, x + 6, TRACK_TOP + 10, 8, 2, COLORS.dirtDark);
    rect(ctx, x + 30, PIXEL_HEIGHT - 4, 10, 2, COLORS.dirtDark);
  }
}

/**
 * Draw a rider on a bike with its wheels on the ground at (x, groundY).
 * colors lets other riders (like the Computer racer) wear different colours.
 */
export function drawRider(ctx, x, groundY, distance, moving, colors = {}) {
  const c = { ...COLORS, ...colors };
  const bob = moving ? Math.round(Math.sin(distance / 4)) : 0;
  const pedalFrame = moving ? Math.floor(distance / 6) % 2 : 0;
  const y = groundY + bob;

  // Wheels
  for (const wx of [x, x + 22]) {
    rect(ctx, wx, y - 10, 10, 10, c.wheel);
    rect(ctx, wx + 3, y - 7, 4, 4, c.bike);
  }
  // Frame
  rect(ctx, x + 4, y - 14, 24, 3, c.bike);
  rect(ctx, x + 24, y - 22, 3, 10, c.bike);
  rect(ctx, x + 22, y - 24, 8, 2, c.bike);
  // Body
  rect(ctx, x + 8, y - 28, 10, 12, c.shirt);
  rect(ctx, x + 16, y - 26, 9, 3, c.skin); // arm to the handlebar
  // Legs
  if (pedalFrame === 0) {
    rect(ctx, x + 10, y - 17, 4, 7, c.pants);
    rect(ctx, x + 14, y - 12, 5, 3, c.pants);
  } else {
    rect(ctx, x + 12, y - 17, 7, 4, c.pants);
    rect(ctx, x + 16, y - 14, 3, 5, c.pants);
  }
  // Head and helmet
  rect(ctx, x + 10, y - 34, 8, 6, c.skin);
  rect(ctx, x + 9, y - 37, 11, 4, c.helmet);
  rect(ctx, x + 17, y - 35, 4, 2, c.helmet);
}

// Orange and yellow streaks flickering behind the Rider during a Boost.
function drawBoostStreaks(ctx, x, groundY, distance) {
  const flicker = Math.floor(distance / 8) % 2;
  const colors = ["#ff7b00", "#ffd23f", "#ff7b00"];
  colors.forEach((color, i) => {
    const length = 14 + ((i + flicker) % 2) * 8;
    rect(ctx, x - length - 2, groundY - 30 + i * 9, length, 3, color);
  });
}

/** A wooden Ramp in one Lane, with its high lip at x. */
export function drawRamp(ctx, x, groundY) {
  ctx.fillStyle = COLORS.wood;
  ctx.beginPath();
  ctx.moveTo(Math.round(x) - 30, groundY);
  ctx.lineTo(Math.round(x), groundY - 12);
  ctx.lineTo(Math.round(x), groundY);
  ctx.fill();
  // A lighter stripe along the top, so it reads as a slope.
  ctx.strokeStyle = COLORS.woodLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(Math.round(x) - 29, groundY - 1);
  ctx.lineTo(Math.round(x) - 1, groundY - 12);
  ctx.stroke();
}

// Ramps cover every Lane. Draw the ones on screen in one Lane.
function drawRampsInLane(ctx, width, race, lane) {
  for (const ramp of race.track.ramps) {
    const x = RIDER_X + RIDER_FRONT + (ramp.distance - race.distance);
    if (x > -10 && x < width + 40) drawRamp(ctx, x, LANE_GROUND_Y[lane]);
  }
}

// Draw the Obstacles on screen in one Lane. An Obstacle's middle lines up
// with the front of the Rider's bike at the moment it's hit.
function drawObstaclesInLane(ctx, width, race, lane) {
  for (const obstacle of race.track.obstacles ?? []) {
    if (obstacle.lane !== lane) continue;
    const x = RIDER_X + RIDER_FRONT + (obstacle.distance - race.distance);
    if (x < -40 || x > width + 40) continue;
    if (obstacle.kind === "hay") drawHayBale(ctx, x - 10, LANE_GROUND_Y[lane]);
    else drawPuddle(ctx, x - 15, LANE_GROUND_Y[lane]);
  }
}

// The Rider, lifted while jumping, shaking while wobbling, with extras on top.
function drawPlayer(ctx, race, groundY) {
  const lift = jumpHeight(race);
  const wobbling = isWobbling(race);
  // A Wobble shakes the Rider side to side; it is never a crash.
  const shake = wobbling ? Math.round(Math.sin(race.wobbleLeft * 40) * 2) : 0;
  const x = RIDER_X + shake;
  if (lift > 0) rect(ctx, RIDER_X + 2, groundY - 1, 30, 3, COLORS.shadow);
  if (isBoosting(race)) drawBoostStreaks(ctx, x, groundY - lift, race.distance);
  drawRider(ctx, x, groundY - lift, race.distance, race.speed > 0 && lift === 0);
  if (wobbling) drawDizzyStars(ctx, x + 14, groundY - lift - 44, race.wobbleLeft);
}

// The finish line: a black-and-white checked stripe across every Lane, with
// a checked banner on two poles above it. The front of the Rider's bike
// touches it at the moment the Race finishes.
function drawFinishLine(ctx, width, race) {
  const x = RIDER_X + RIDER_FRONT + (race.track.length - race.distance);
  if (x < -20 || x > width + 20) return;
  const square = 4;
  // The checked stripe on the ground.
  for (let row = 0; TRACK_TOP + 4 + row * square < PIXEL_HEIGHT; row++) {
    for (let col = 0; col < 2; col++) {
      const color = (row + col) % 2 === 0 ? "#ffffff" : "#202020";
      rect(ctx, x - square + col * square, TRACK_TOP + 4 + row * square, square, square, color);
    }
  }
  // Two poles and a checked banner between them, high above the track.
  rect(ctx, x - 16, TRACK_TOP - 36, 2, 40, "#e0e0e0");
  rect(ctx, x + 14, TRACK_TOP - 36, 2, 40, "#e0e0e0");
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 7; col++) {
      const color = (row + col) % 2 === 0 ? "#ffffff" : "#202020";
      rect(ctx, x - 14 + col * 4, TRACK_TOP - 36 + row * 4, 4, 4, color);
    }
  }
}

// The Computer racer, drawn where it is compared with the Rider.
function drawRival(ctx, width, race, groundY) {
  const { rival } = race;
  const x = RIDER_X + (rival.distance - race.distance);
  if (x < -40 || x > width + 10) return;
  const lift = jumpHeight(rival);
  if (lift > 0) rect(ctx, x + 2, groundY - 1, 30, 3, COLORS.shadow);
  drawRider(ctx, x, groundY - lift, rival.distance, rival.speed > 0 && lift === 0, COMPUTER_RACER_COLORS);
}

// Little stars circling above the Rider's head during a Wobble.
function drawDizzyStars(ctx, x, y, time) {
  for (let i = 0; i < 3; i++) {
    const angle = time * 8 + (i * Math.PI * 2) / 3;
    const sx = x + Math.cos(angle) * 9;
    const sy = y + Math.sin(angle) * 3;
    rect(ctx, sx - 1, sy, 3, 1, "#ffd23f");
    rect(ctx, sx, sy - 1, 1, 3, "#ffd23f");
  }
}

/** A grid width (in grid pixels) that matches the screen's shape. */
export function gridWidth(canvas) {
  return Math.round(Math.min(Math.max((PIXEL_HEIGHT * canvas.width) / canvas.height, MIN_WIDTH), MAX_WIDTH));
}

/**
 * Draw one frame.
 * view = { race, displayLane, rivalDisplayLane, confetti }. confetti is the
 * list of pieces from confetti.js during the Finish celebration (or empty). displayLane is the Lane the
 * Rider is drawn in; it slides smoothly toward race.lane so lane changes look
 * gentle. rivalDisplayLane does the same for the Computer racer.
 */
export function drawRace(ctx, canvas, view) {
  withPixelGrid(ctx, canvas, (width) => drawSideView(ctx, width, view));
}

/**
 * Set the canvas up as the pixel grid, call draw(width), and tidy up after.
 * The grid is PIXEL_HEIGHT tall and `width` wide, scaled up by a whole number
 * so the pixels stay crisp squares, and centred with a dark border.
 */
export function withPixelGrid(ctx, canvas, draw) {
  const width = gridWidth(canvas);
  const scale = Math.max(1, Math.floor(Math.min(canvas.width / width, canvas.height / PIXEL_HEIGHT)));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // save/restore keeps this frame's clipping from carrying over to the next frame.
  ctx.save();
  const offsetX = Math.floor((canvas.width - width * scale) / 2);
  const offsetY = Math.floor((canvas.height - PIXEL_HEIGHT * scale) / 2);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  ctx.imageSmoothingEnabled = false;
  // Keep drawing inside the grid, so nothing spills into the border.
  ctx.beginPath();
  ctx.rect(0, 0, width, PIXEL_HEIGHT);
  ctx.clip();
  draw(width);
  ctx.restore();
}

// The v1 side view of a Race.
function drawSideView(ctx, width, view) {
  const { race } = view;

  drawBackground(ctx, width, race.distance);
  drawTrack(ctx, width, race.distance);
  drawFinishLine(ctx, width, race);
  // Draw Lane by Lane, back to front, so nearer things cover farther ones.
  const playerLane = Math.round(view.displayLane);
  const rivalLane = race.rival ? Math.round(view.rivalDisplayLane) : -1;
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    drawRampsInLane(ctx, width, race, lane);
    drawObstaclesInLane(ctx, width, race, lane);
    if (lane === rivalLane) drawRival(ctx, width, race, groundYForLane(view.rivalDisplayLane));
    if (lane === playerLane) drawPlayer(ctx, race, groundYForLane(view.displayLane));
  }

  drawHud(ctx, race, view.confetti);
}

/**
 * Things drawn on top of any view: the speed bar in the top-left corner (no
 * reading needed; orange during a Boost) and the finish confetti.
 */
export function drawHud(ctx, race, confetti = []) {
  rect(ctx, 8, 8, 64, 8, "#202020");
  const fill = Math.min(race.speed / TOP_SPEED, 1);
  rect(ctx, 10, 10, Math.round(60 * fill), 4, isBoosting(race) ? "#ff7b00" : "#ffd23f");
  for (const piece of confetti) rect(ctx, piece.x, piece.y, 2, 2, piece.color);
}

/**
 * Draw a picture for a mode button onto its own small canvas.
 * Little Rider: one rider jumping a Ramp on a sunny day.
 * Big Rider: a rider racing the Computer racer past a hay bale.
 */
export function drawModePicture(canvas, mode) {
  const w = 96;
  const h = 64;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  rect(ctx, 0, 0, w, h, COLORS.sky);
  rect(ctx, 0, 40, w, 4, COLORS.grass);
  rect(ctx, 0, 44, w, 20, COLORS.dirt);
  if (mode === "little") {
    rect(ctx, 74, 6, 12, 12, "#ffd23f"); // the sun
    drawRamp(ctx, 50, 58);
    drawRider(ctx, 46, 44, 0, false);
  } else {
    drawHayBale(ctx, 70, 58);
    drawRider(ctx, 8, 50, 0, false, COMPUTER_RACER_COLORS);
    drawRider(ctx, 34, 60, 0, false);
  }
}

/** The Computer racer wears different colours from the Rider. */
export const COMPUTER_RACER_COLORS = {
  helmet: "#7b2cbf",
  shirt: "#00b4d8",
  pants: "#212529",
};

/** A hay bale Obstacle sitting on the ground at (x, groundY). */
export function drawHayBale(ctx, x, groundY) {
  rect(ctx, x, groundY - 14, 20, 14, "#e9c46a");
  rect(ctx, x, groundY - 14, 20, 2, "#f4dc9a");
  rect(ctx, x + 6, groundY - 14, 2, 14, "#b8860b");
  rect(ctx, x + 13, groundY - 14, 2, 14, "#b8860b");
}

/** A muddy puddle Obstacle on the ground at (x, groundY). */
export function drawPuddle(ctx, x, groundY) {
  rect(ctx, x + 3, groundY - 7, 24, 7, "#5d3a1a");
  rect(ctx, x, groundY - 5, 30, 4, "#5d3a1a");
  rect(ctx, x + 5, groundY - 5, 10, 2, "#7fa7d0"); // water shine
  rect(ctx, x + 19, groundY - 3, 6, 1, "#7fa7d0");
}

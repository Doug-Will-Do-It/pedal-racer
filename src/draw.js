// Drawing: paints the Race on the canvas in a chunky retro pixel style.
//
// Everything is drawn on a small "pixel grid" that is PIXEL_HEIGHT pixels tall
// and as wide as the screen's shape needs, then scaled up by a whole number so
// the pixels stay crisp squares. All art here is original, made from plain
// rectangles. One track unit is one pixel on the grid.

import { TOP_SPEED, LANE_COUNT } from "./race.js";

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
};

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

/**
 * Draw one frame.
 * view = { race, displayLane }, where displayLane is the Lane the Rider is
 * drawn in; it slides smoothly toward race.lane so lane changes look gentle.
 */
export function drawRace(ctx, canvas, view) {
  const { race } = view;

  // Pick a grid width that matches the screen's shape, then a whole-number scale.
  const width = Math.round(
    Math.min(Math.max((PIXEL_HEIGHT * canvas.width) / canvas.height, MIN_WIDTH), MAX_WIDTH),
  );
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

  drawBackground(ctx, width, race.distance);
  drawTrack(ctx, width, race.distance);
  drawRider(ctx, RIDER_X, groundYForLane(view.displayLane), race.distance, race.speed > 0);

  // A simple speed bar in the top-left corner (no reading needed).
  rect(ctx, 8, 8, 64, 8, "#202020");
  rect(ctx, 10, 10, Math.round(60 * (race.speed / TOP_SPEED)), 4, "#ffd23f");
  ctx.restore();
}

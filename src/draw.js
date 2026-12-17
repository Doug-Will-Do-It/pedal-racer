// Drawing: paints the Race on the canvas in a chunky retro pixel style.
//
// Everything is drawn on a small "pixel grid" (PIXEL_WIDTH x PIXEL_HEIGHT)
// and then scaled up by a whole number, so the pixels stay crisp squares.
// All art here is original, made from plain rectangles.

import { TOP_SPEED } from "./race.js";

export const PIXEL_WIDTH = 320;
export const PIXEL_HEIGHT = 180;

// Where the dirt track starts, in pixels from the top of the grid.
const GROUND_Y = 130;
// The Rider stays this far from the left edge while the track scrolls past.
const RIDER_X = 60;

const COLORS = {
  sky: "#5c94fc",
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
function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function drawBackground(ctx, distance) {
  rect(ctx, 0, 0, PIXEL_WIDTH, PIXEL_HEIGHT, COLORS.sky);

  // Hills scroll slowly, so they look far away.
  const hillShift = (distance * 0.2) % 160;
  for (let i = -1; i < 4; i++) {
    const x = i * 160 - hillShift;
    ctx.fillStyle = COLORS.hill;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 20);
    ctx.lineTo(x + 50, GROUND_Y - 60);
    ctx.lineTo(x + 100, GROUND_Y - 20);
    ctx.fill();
    rect(ctx, x + 40, GROUND_Y - 20, 120, 20, COLORS.hillDark);
  }
}

function drawGround(ctx, distance) {
  rect(ctx, 0, GROUND_Y - 20, PIXEL_WIDTH, 4, COLORS.grass);
  rect(ctx, 0, GROUND_Y - 16, PIXEL_WIDTH, PIXEL_HEIGHT - GROUND_Y + 16, COLORS.dirt);

  // Marks on the track scroll past at full speed, which shows how fast we go.
  const lineShift = distance % 40;
  for (let x = -lineShift; x < PIXEL_WIDTH; x += 40) {
    rect(ctx, x, GROUND_Y + 14, 16, 3, COLORS.dirtDark);
    rect(ctx, x + 20, GROUND_Y - 10, 10, 2, COLORS.line);
  }
}

function drawRider(ctx, race) {
  // A little bob while moving.
  const moving = race.speed > 0;
  const bob = moving ? Math.round(Math.sin(race.distance / 4)) : 0;
  // Pedaling legs: which of two leg positions to show.
  const pedalFrame = moving ? Math.floor(race.distance / 6) % 2 : 0;

  const x = RIDER_X;
  const y = GROUND_Y - 2 + bob;

  // Wheels
  for (const wx of [x, x + 22]) {
    rect(ctx, wx, y - 10, 10, 10, COLORS.wheel);
    rect(ctx, wx + 3, y - 7, 4, 4, COLORS.bike);
  }
  // Frame
  rect(ctx, x + 4, y - 14, 24, 3, COLORS.bike);
  rect(ctx, x + 24, y - 22, 3, 10, COLORS.bike);
  rect(ctx, x + 22, y - 24, 8, 2, COLORS.bike);

  // Body
  rect(ctx, x + 8, y - 28, 10, 12, COLORS.shirt);
  rect(ctx, x + 16, y - 26, 9, 3, COLORS.skin); // arm to the handlebar
  // Legs
  if (pedalFrame === 0) {
    rect(ctx, x + 10, y - 17, 4, 7, COLORS.pants);
    rect(ctx, x + 14, y - 12, 5, 3, COLORS.pants);
  } else {
    rect(ctx, x + 12, y - 17, 7, 4, COLORS.pants);
    rect(ctx, x + 16, y - 14, 3, 5, COLORS.pants);
  }
  // Head and helmet
  rect(ctx, x + 10, y - 34, 8, 6, COLORS.skin);
  rect(ctx, x + 9, y - 37, 11, 4, COLORS.helmet);
  rect(ctx, x + 17, y - 35, 4, 2, COLORS.helmet);
}

/** Draw one frame of the Race. */
export function drawRace(ctx, canvas, race) {
  // Scale the pixel grid up to fill the canvas with crisp pixels.
  const scale = Math.max(
    1,
    Math.floor(Math.min(canvas.width / PIXEL_WIDTH, canvas.height / PIXEL_HEIGHT)),
  );
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const offsetX = Math.floor((canvas.width - PIXEL_WIDTH * scale) / 2);
  const offsetY = Math.floor((canvas.height - PIXEL_HEIGHT * scale) / 2);
  // save/restore keeps this frame's clipping from carrying over to the next frame.
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  ctx.imageSmoothingEnabled = false;

  // Keep drawing inside the pixel grid, so hills at the edges don't spill
  // into the dark border around the game.
  ctx.beginPath();
  ctx.rect(0, 0, PIXEL_WIDTH, PIXEL_HEIGHT);
  ctx.clip();

  drawBackground(ctx, race.distance);
  drawGround(ctx, race.distance);
  drawRider(ctx, race);

  // A simple speed bar in the top-left corner (no reading needed).
  rect(ctx, 8, 8, 64, 8, "#202020");
  rect(ctx, 10, 10, Math.round(60 * (race.speed / TOP_SPEED)), 4, "#ffd23f");
  ctx.restore();
}

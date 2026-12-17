// Drawing basics shared by every picture in the game: the chunky pixel grid,
// rectangles on it, and the speed bar and confetti drawn on top.
//
// Everything is drawn on a small "pixel grid" that is PIXEL_HEIGHT pixels tall
// and as wide as the screen's shape needs, then scaled up by a whole number so
// the pixels stay crisp squares. All art is original, made from plain
// rectangles. The Race itself is drawn in first person by draw-first-person.js.

import { TOP_SPEED, isBoosting } from "./race.js";

export const PIXEL_HEIGHT = 180;
const MIN_WIDTH = 240;
const MAX_WIDTH = 400;

/** Fill a rectangle on the pixel grid, snapped to whole pixels. */
export function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/** A grid width (in grid pixels) that matches the screen's shape. */
export function gridWidth(canvas) {
  return Math.round(Math.min(Math.max((PIXEL_HEIGHT * canvas.width) / canvas.height, MIN_WIDTH), MAX_WIDTH));
}

/**
 * Set up the pixel grid, call draw(width, gridCtx) to paint on it, then show it.
 *
 * The grid is PIXEL_HEIGHT tall and `width` wide. It's painted at its own
 * small size on a hidden canvas, then copied onto the screen scaled up by a
 * whole number in one go, centred with a dark border. Painting the small grid
 * and scaling it once is much less work than painting every big screen pixel,
 * which keeps the game smooth on older iPads.
 */
export function withPixelGrid(ctx, canvas, draw) {
  const width = gridWidth(canvas);
  const scale = Math.max(1, Math.floor(Math.min(canvas.width / width, canvas.height / PIXEL_HEIGHT)));

  const grid = gridCanvasFor(width);
  const gridCtx = grid.getContext("2d");
  gridCtx.save();
  draw(width, gridCtx);
  gridCtx.restore();

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#1a1a2e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = false; // keep the pixels crisp when scaling up
  const offsetX = Math.floor((canvas.width - width * scale) / 2);
  const offsetY = Math.floor((canvas.height - PIXEL_HEIGHT * scale) / 2);
  ctx.drawImage(grid, offsetX, offsetY, width * scale, PIXEL_HEIGHT * scale);
}

// One hidden canvas per grid width, made once and reused every frame.
const gridCanvases = new Map();
function gridCanvasFor(width) {
  if (!gridCanvases.has(width)) {
    const grid = document.createElement("canvas");
    grid.width = width;
    grid.height = PIXEL_HEIGHT;
    gridCanvases.set(width, grid);
  }
  return gridCanvases.get(width);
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


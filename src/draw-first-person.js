// The first-person view: the Race seen through the Rider's eyes, like a
// classic arcade racer. Drawn on the same chunky pixel grid as the rest of the
// game, using only rectangles, so it stays quick on an older iPad.
//
// Layers, back to front:
//   1. sky and clouds
//   2. hills on the horizon
//   3. grass and the dirt road, drawn one screen row at a time
//   4. sprites (trees, Ramps, puddles, hay bales, the finish line), far to
//      near, growing as they get closer
//   5. the handlebars and front of the Bike, turning with the steering
//   6. the speed bar and confetti
// See projection.js for the maths.

import { rect, withPixelGrid, drawHud, PIXEL_HEIGHT } from "./draw.js";
import {
  HORIZON_Y, FOCAL, CAMERA_BEHIND, ROAD_HALF_WIDTH, LANE_WIDTH, distanceAtRow, project,
} from "./projection.js";
import { spritesAhead } from "./sprites.js";
import { cameraFor } from "./camera.js";
import { isBoosting, isWobbling, createRace } from "./race.js";
import { drawCelebration } from "./draw-celebration.js";

const COLORS = {
  skyTop: "#3c7cf0",
  skyMid: "#5c94fc",
  skyLow: "#8cb8ff",
  cloud: "#ffffff",
  hillFar: "#5aa864",
  hillNear: "#3cb44b",
  grass: "#6cc24a",
  grassDark: "#5bb03c",
  dirt: "#c8783c",
  dirtDark: "#b86c34",
  edge: "#ffffff",
  edgeDark: "#e63946",
  laneLine: "#f4e4c4",
  bar: "#d0d0d0",
  barDark: "#8a8a8a",
  grip: "#202020",
  fender: "#e63946",
  fenderDark: "#a8262f",
  tyre: "#202020",
};

// The road's colour bands are this long, in track units. Watching them slide
// toward you is what makes it feel like moving.
const BAND_LENGTH = 40;
const EDGE_WIDTH = 5; // the red-and-white kerb at each side of the road

/**
 * Draw one frame of a Race in first person.
 * view = { race, displayLane, rivalDisplayLane, turn, confetti, celebration, hud }.
 * celebration is the Finish celebration show to draw on top, if any.
 * displayLane slides smoothly toward race.lane, and the camera follows it
 * sideways; rivalDisplayLane does the same for the Computer racer. turn is how
 * far the handlebars are turned, -1 to 1 (see handlebars.js). hud: false
 * leaves out the speed bar (for the mode pictures).
 */
export function drawFirstPerson(ctx, canvas, view) {
  // Paint on the small pixel grid's own canvas (see withPixelGrid).
  withPixelGrid(ctx, canvas, (width, ctx) => {
    const { race } = view;
    const camera = cameraFor(race, view.displayLane);
    drawSky(ctx, width);
    drawHills(ctx, width, camera);
    drawRoad(ctx, width, race, camera);
    for (const sprite of spritesAhead(race, { rivalLane: view.rivalDisplayLane })) {
      drawTrackSprite(ctx, width, camera, sprite);
    }
    if (isBoosting(race)) drawSpeedLines(ctx, width, race.distance);
    // During a Wobble the handlebars wiggle too, and dizzy stars circle.
    const wobble = isWobbling(race) ? Math.sin(race.wobbleLeft * 30) * 0.5 : 0;
    drawHandlebars(ctx, width, Math.max(-1, Math.min(1, (view.turn ?? 0) + wobble)));
    if (isWobbling(race)) drawDizzyStars(ctx, width, race.wobbleLeft);
    if (view.hud !== false) drawHud(ctx, race, view.confetti);
    // The Finish celebration show goes on top of everything.
    if (view.celebration) drawCelebration(ctx, view.celebration);
  });
}

function drawSky(ctx, width) {
  rect(ctx, 0, 0, width, 24, COLORS.skyTop);
  rect(ctx, 0, 24, width, 24, COLORS.skyMid);
  rect(ctx, 0, 48, width, HORIZON_Y - 48, COLORS.skyLow);
  // A few chunky clouds.
  for (const [x, y] of [[0.32, 14], [0.6, 8], [0.85, 26]]) {
    const cx = Math.round(x * width);
    rect(ctx, cx, y, 30, 6, COLORS.cloud);
    rect(ctx, cx + 6, y - 4, 16, 4, COLORS.cloud);
  }
}

// Two rows of rounded, stepped hills sitting on the horizon. They drift a
// little when the camera moves sideways; the nearer row drifts more.
function drawHills(ctx, width, camera) {
  drawHillRow(ctx, width, -camera.x * 0.15, 22, 70, COLORS.hillFar);
  drawHillRow(ctx, width, 35 - camera.x * 0.3, 14, 50, COLORS.hillNear);
}

function drawHillRow(ctx, width, shift, height, spacing, color) {
  // Wrap the shift into 0..spacing (it can be negative), so the row always covers the screen.
  const start = ((shift % spacing) + spacing) % spacing;
  for (let x = start - spacing; x < width + spacing; x += spacing) {
    // Each hill is a stack of rectangles, narrower toward the top.
    for (let step = 0; step < height; step += 2) {
      const half = Math.round((spacing * 0.6) * Math.sqrt(1 - step / height));
      rect(ctx, x - half, HORIZON_Y - step - 2, half * 2, 2, color);
    }
  }
}

// Draw the ground one screen row at a time, from the horizon to the bottom.
// Each row is a slice of the track some distance ahead.
function drawRoad(ctx, width, race, camera) {
  const middle = width / 2;
  for (let y = HORIZON_Y; y < PIXEL_HEIGHT; y++) {
    // Use the middle of the row, so the top row isn't infinitely far away.
    const ahead = distanceAtRow(y + 0.5, camera.height);
    const scale = FOCAL / ahead; // pixels per track unit on this row
    // Where on the track this row is: the front wheel is CAMERA_BEHIND ahead.
    const trackPosition = race.distance + ahead - CAMERA_BEHIND;
    const light = Math.floor(trackPosition / BAND_LENGTH) % 2 === 0;

    rect(ctx, 0, y, width, 1, light ? COLORS.grass : COLORS.grassDark);

    const roadMiddle = middle - camera.x * scale;
    const half = ROAD_HALF_WIDTH * scale;
    const edge = Math.max(1, EDGE_WIDTH * scale);
    rect(ctx, roadMiddle - half - edge, y, Math.ceil(half * 2 + edge * 2), 1, light ? COLORS.edge : COLORS.edgeDark);
    rect(ctx, roadMiddle - half, y, Math.ceil(half * 2), 1, light ? COLORS.dirt : COLORS.dirtDark);

    // Dashed lines between the Lanes, on every other band.
    if (light) {
      const lineWidth = Math.max(1, 1.5 * scale);
      for (const side of [-LANE_WIDTH / 2, LANE_WIDTH / 2]) {
        rect(ctx, roadMiddle + side * scale - lineWidth / 2, y, Math.ceil(lineWidth), 1, COLORS.laneLine);
      }
    }
  }
}

// A tree, in track units, standing on the ground at (0, 0). Each part is
// [left, top, width, height, colour]; up is negative.
const TREE_ART = [
  [-3, -14, 6, 14, "#7a4a22"],
  [-14, -30, 28, 18, "#2d8a3a"],
  [-11, -40, 22, 12, "#3cb44b"],
  [-6, -48, 12, 10, "#4cc45b"],
  [-12, -26, 6, 4, "#25752f"],
];

// A hay bale, in track units, standing on the ground at (0, 0).
const HAY_ART = [
  [-13, -15, 26, 15, "#e9c46a"],
  [-13, -15, 26, 2, "#f4d98a"],
  [-13, -9, 26, 1, "#c9a24a"],
  [-13, -5, 26, 1, "#c9a24a"],
  [-6, -15, 2, 15, "#8b5a2b"],
  [4, -15, 2, 15, "#8b5a2b"],
];

// The Computer racer seen from behind: purple helmet, cyan shirt, dark
// trousers, on a grey bike with a black back wheel. Colours match the v1 art.
const RIVAL_ART = [
  [-3, -12, 6, 12, "#202020"], // back wheel
  [-2, -10, 4, 2, "#d0d0d0"], // hub
  [-8, -16, 16, 4, "#d0d0d0"], // bike frame and mudguard
  [-7, -24, 5, 9, "#212529"], // left leg
  [2, -24, 5, 9, "#212529"], // right leg
  [-8, -36, 16, 13, "#00b4d8"], // back of the shirt
  [-11, -35, 3, 6, "#00b4d8"], // arms reaching for the bars
  [8, -35, 3, 6, "#00b4d8"],
  [-6, -44, 12, 9, "#7b2cbf"], // helmet
  [-6, -38, 12, 2, "#5a1f8f"], // helmet rim
  [-14, -32, 4, 2, "#202020"], // grips
  [10, -32, 4, 2, "#202020"],
];

// The finish banner: two poles and a checked flag high over the road.
const BANNER_ART = [[-60, -52, 3, 52, "#e0e0e0"], [57, -52, 3, 52, "#e0e0e0"]];
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 13; col++) {
    BANNER_ART.push([-57 + col * 9, -52 + row * 5, 9, 5, (row + col) % 2 === 0 ? "#ffffff" : "#202020"]);
  }
}

const RAMP_LENGTH = 40; // how far the Ramp's slope runs, in track units
const RAMP_HEIGHT = 12; // how high its far lip is

// Draw one sprite from spritesAhead(), picking how by its kind.
function drawTrackSprite(ctx, width, camera, sprite) {
  switch (sprite.kind) {
    case "tree":
      return drawSprite(ctx, width, camera, sprite, TREE_ART);
    case "hay":
      return drawSprite(ctx, width, camera, sprite, HAY_ART);
    case "rival":
      // A shadow on the road under it while it's in the air.
      if (sprite.lift > 0) {
        drawGroundShape(ctx, width, camera, { ...sprite, ahead: sprite.ahead - 6 }, 12, () => ({ half: 9, height: 0, color: "rgba(0,0,0,0.25)" }));
      }
      return drawSprite(ctx, width, camera, sprite, RIVAL_ART);
    case "puddle":
      // A flat oval of water lying on the road, lighter in the middle. Its
      // middle is at the Obstacle's distance, which is where the hit counts.
      return drawGroundShape(ctx, width, camera, { ...sprite, ahead: sprite.ahead - 15 }, 30, (t) => {
        const half = 17 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
        return { half, height: 0, color: t > 0.35 && t < 0.6 ? "#6fb7ff" : "#3a86d8" };
      });
    case "ramp":
      // A wooden slope across the whole road, rising away from the Rider.
      return drawGroundShape(ctx, width, camera, sprite, RAMP_LENGTH, (t, i) => ({
        half: ROAD_HALF_WIDTH,
        height: RAMP_HEIGHT * t,
        color: i % 2 === 0 ? "#a8723c" : "#8b5a2b",
      }));
    case "finish":
      drawGroundShape(ctx, width, camera, sprite, 8, () => ({ half: ROAD_HALF_WIDTH, height: 0, checks: true }));
      return drawSprite(ctx, width, camera, sprite, BANNER_ART);
  }
}

/**
 * Draw something lying on (or rising from) the road, from sprite.ahead to
 * sprite.ahead + length, as a stack of strips. shapeAt(t, i) says, for each
 * strip (t from 0 at the near edge to 1 at the far edge), how wide it is,
 * how high above the road, and its colour (or checks: true for a checked
 * black-and-white strip).
 */
function drawGroundShape(ctx, width, camera, sprite, length, shapeAt) {
  const STRIPS = 10;
  const middle = width / 2;
  let lastY = null;
  for (let i = 0; i <= STRIPS; i++) {
    const t = i / STRIPS;
    const ahead = sprite.ahead + length * t;
    const shape = shapeAt(t, i);
    const spot = project(ahead, sprite.side, { x: camera.x, height: camera.height - shape.height });
    if (!spot) continue;
    const y = Math.round(spot.y);
    if (lastY !== null && lastY > y) {
      const half = shape.half * spot.scale;
      const left = middle + spot.x - half;
      if (shape.checks) {
        const square = (ROAD_HALF_WIDTH * 2) / 12;
        for (let c = 0; c < 12; c++) {
          // Two rows of checks along the strip's length.
          const color = (c + (t > 0.5 ? 1 : 0)) % 2 === 0 ? "#ffffff" : "#202020";
          rect(ctx, left + c * square * spot.scale, y, Math.ceil(square * spot.scale), lastY - y, color);
        }
      } else if (half > 0.3) {
        rect(ctx, left, y, Math.max(1, Math.ceil(half * 2)), lastY - y, shape.color);
      }
    }
    lastY = y;
  }
}

/**
 * Draw a sprite (a list of rectangles in track units) standing on the road
 * at sprite.ahead and sprite.side, scaled for its distance. Far-away sprites
 * shrink to a few pixels, and every part stays at least one pixel big.
 */
function drawSprite(ctx, width, camera, sprite, art) {
  // A sprite in the air (lift) is drawn as if the camera were that much lower.
  const spot = project(sprite.ahead, sprite.side, { x: camera.x, height: camera.height - (sprite.lift ?? 0) });
  if (!spot) return;
  const s = spot.scale;
  const baseX = width / 2 + spot.x;
  for (const [x, y, w, h, color] of art) {
    rect(ctx, baseX + x * s, spot.y + y * s, Math.max(1, Math.ceil(w * s)), Math.max(1, Math.ceil(h * s)), color);
  }
}

// White streaks rushing past both edges of the view during a Boost.
function drawSpeedLines(ctx, width, distance) {
  for (let i = 0; i < 8; i++) {
    // Each streak slides outward and down, and starts again, as the Rider moves.
    const t = ((distance / 60 + i * 0.37) % 1 + 1) % 1;
    const y = HORIZON_Y + 10 + ((i * 23) % 70) + t * 20;
    const length = 6 + t * 18;
    const inset = 4 + ((i * 13) % 20) - t * 10;
    const x = i % 2 === 0 ? inset : width - inset - length;
    rect(ctx, x, y, length, 1, "rgba(255,255,255,0.85)");
  }
}

// Little yellow stars circling above the handlebars during a Wobble.
function drawDizzyStars(ctx, width, time) {
  const middle = width / 2;
  const y = PIXEL_HEIGHT - 44;
  for (let i = 0; i < 3; i++) {
    const angle = time * 8 + (i * Math.PI * 2) / 3;
    const sx = middle + Math.cos(angle) * 18;
    const sy = y + Math.sin(angle) * 5;
    rect(ctx, sx - 2, sy, 5, 1, "#ffd23f");
    rect(ctx, sx, sy - 2, 1, 5, "#ffd23f");
  }
}

// The handlebars and the top of the front wheel, at the bottom of the view.
// turn goes from -1 (full left) to 1 (full right). Turning right brings the
// right grip back toward the Rider (lower on screen) and pushes the left grip
// away (higher), and the front wheel swings a little to that side.
function drawHandlebars(ctx, width, turn) {
  const middle = Math.round(width / 2);
  const barY = PIXEL_HEIGHT - 22;
  const swing = Math.round(turn * 5);
  // Front wheel and mudguard.
  rect(ctx, middle - 9 + swing, PIXEL_HEIGHT - 10, 18, 10, COLORS.tyre);
  rect(ctx, middle - 11 + swing, PIXEL_HEIGHT - 14, 22, 6, COLORS.fender);
  rect(ctx, middle - 11 + swing, PIXEL_HEIGHT - 9, 22, 2, COLORS.fenderDark);
  // The stem up to the bars.
  rect(ctx, middle - 3, barY, 6, PIXEL_HEIGHT - 14 - barY, COLORS.barDark);
  // The bar in 12-pixel pieces, rising a little toward each end and tilting
  // with the turn, then a grip at each end.
  const tilt = turn * 8; // how many pixels lower the right end sits than the left
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = dir < 0 ? middle - 12 - i * 12 : middle + i * 12;
      const y = barY - Math.floor(i / 2) + Math.round((dir * (i + 0.5) * tilt) / 5);
      rect(ctx, x, y, 12, 4, COLORS.bar);
      rect(ctx, x, y + 3, 12, 1, COLORS.barDark);
    }
    const gripX = dir < 0 ? middle - 76 : middle + 60;
    rect(ctx, gripX, barY - 4 + Math.round(dir * tilt * 1.1), 16, 7, COLORS.grip);
  }
  // A small number plate in the middle.
  rect(ctx, middle - 7, barY - 9, 14, 9, "#ffd23f");
  rect(ctx, middle - 1, barY - 7, 2, 5, "#202020");
}

/**
 * Draw a mode button's picture: a small first-person view.
 * Little Rider: an open road with a Ramp coming up.
 * Big Rider: the Computer racer ahead and a hay bale to steer around.
 */
export function drawModePicture(canvas, mode) {
  // The picture is drawn at the grid's own size; CSS scales it up crisply.
  canvas.width = 240;
  canvas.height = PIXEL_HEIGHT;
  const ctx = canvas.getContext("2d");
  const race = mode === "big"
    ? { ...createRace("big", { length: 5000, ramps: [], obstacles: [{ distance: 110, lane: 0, kind: "hay" }] }), distance: 0 }
    : createRace("little", { length: 5000, ramps: [{ distance: 90 }], obstacles: [] });
  if (race.rival) race.rival = { ...race.rival, distance: 70, lane: 2 };
  drawFirstPerson(ctx, canvas, { race, displayLane: 1, rivalDisplayLane: 2, turn: 0, hud: false });
}

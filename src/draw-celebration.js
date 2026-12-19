// Drawing the Finish celebration show from celebration.js: fireworks, the big
// trophy, twinkling stars and bonus gold star bursts. Confetti is drawn by
// drawHud in draw.js. All art is original, made from plain rectangles on the
// pixel grid.

import { rect } from "./draw.js";

const GOLD = "#ffd23f";
const GOLD_DARK = "#d99a06";
const GOLD_LIGHT = "#fff3b0";
const SILVER = "#d8dde6";
const SILVER_DARK = "#8d96a8";
const SILVER_LIGHT = "#ffffff";

// The trophy, drawn as rows of pixels around its middle. Each letter is a colour.
const TROPHY_ROWS = [
  "..KKKKKKKKKKKKKK..",
  ".HKKKKKKKKKKKKKKH.",
  "H.KLLLLKKKKKKKKK.H",
  "H.KLLKKKKKKKKKKK.H",
  "H.KKKKKKKKKKKKKK.H",
  ".HKKKKKKKKKKKKKKH.",
  "..HKKKKKKKKKKKKH..",
  "...KKKKKKKKKKKK...",
  "....KKKKKKKKKK....",
  "......KKKKKK......",
  ".......KKKK.......",
  ".......KKKK.......",
  "......KKKKKK......",
  "....DDDDDDDDDD....",
  "...DDDDDDDDDDDD...",
];
const PIXEL = 2; // each trophy pixel is 2 grid pixels, so the trophy is big

/** Draw the celebration show on the pixel grid. */
export function drawCelebration(ctx, show) {
  for (const rocket of show.rockets) {
    rect(ctx, rocket.x, rocket.y, 3, 3, rocket.color);
    rect(ctx, rocket.x, rocket.y + 3, 3, 4, "#dddddd");
    rect(ctx, rocket.x + 1, rocket.y + 7, 1, 3, "#ff7b00");
    rect(ctx, rocket.x, rocket.y + 10, 3, 2, "#ffd23f");
  }
  for (const burst of show.bursts) {
    for (const spark of burst.sparks) {
      if (spark.lit) rect(ctx, spark.x, spark.y, 3, 3, burst.color);
      else rect(ctx, spark.x, spark.y, 2, 2, "#ffffff");
    }
    if (burst.age < 0.12) rect(ctx, burst.x - 3, burst.y - 3, 6, 6, "#ffffff");
  }
  for (const starBurst of show.starBursts) {
    for (const spark of starBurst.sparks) drawStar(ctx, spark.x, spark.y, GOLD_LIGHT, false);
  }
  drawTrophy(ctx, show.trophy);
  for (const star of show.stars) {
    if (star.lit) drawStar(ctx, star.x, star.y, show.trophy.gold ? GOLD_LIGHT : "#ffffff", star.big);
  }
}

function drawStar(ctx, x, y, color, big) {
  rect(ctx, x, y - 2, 1, 5, color);
  rect(ctx, x - 2, y, 5, 1, color);
  if (big) {
    rect(ctx, x - 1, y - 1, 3, 3, color);
  }
}

function drawTrophy(ctx, trophy) {
  const colors = trophy.gold
    ? { K: GOLD, L: GOLD_LIGHT, H: GOLD_DARK, D: GOLD_DARK }
    : { K: SILVER, L: SILVER_LIGHT, H: SILVER_DARK, D: SILVER_DARK };
  const w = TROPHY_ROWS[0].length * PIXEL;
  const h = TROPHY_ROWS.length * PIXEL;
  const left = trophy.x - w / 2;
  const top = trophy.y - h / 2;

  // Sparkles of glow that circle the trophy and pulse in and out.
  const glow = trophy.gold ? GOLD_LIGHT : "#ffffff";
  const pulse = 4 + 3 * trophy.glow;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + trophy.glow * 0.6;
    const gx = trophy.x + Math.cos(angle) * (w / 2 + pulse + 2);
    const gy = trophy.y + Math.sin(angle) * (h / 2 + pulse);
    rect(ctx, gx, gy, 2, 2, glow);
  }

  TROPHY_ROWS.forEach((row, r) => {
    [...row].forEach((letter, c) => {
      if (letter !== ".") rect(ctx, left + c * PIXEL, top + r * PIXEL, PIXEL, PIXEL, colors[letter]);
    });
  });

  // The gold trophy sparkles extra: little glints that hop around it.
  if (trophy.gold) {
    const glints = [[-2, 3], [12, 1], [6, 8], [15, 10], [1, 12]];
    glints.forEach(([c, r], i) => {
      if ((i + Math.floor(trophy.glow * 5)) % 2 === 0) {
        rect(ctx, left + c * PIXEL, top + r * PIXEL, PIXEL, PIXEL, SILVER_LIGHT);
      }
    });
  }
}

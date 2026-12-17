// Confetti for the Finish celebration: little coloured pieces that flutter
// down from the top of the pixel grid. Positions are in grid pixels.

const COLORS = ["#e63946", "#ffd23f", "#3cb44b", "#5c94fc", "#ff7b00", "#ffffff", "#b5179e"];
const GRAVITY = 30; // grid pixels per second, per second
const MAX_FALL_SPEED = 45;

/** A fresh burst of confetti across a grid this wide. */
export function createConfetti(width, count = 90, random = Math.random) {
  const pieces = [];
  for (let i = 0; i < count; i++) pieces.push(newPiece(width, random, -random() * 120));
  return pieces;
}

function newPiece(width, random, y) {
  return {
    x: random() * width,
    y,
    fallSpeed: 10 + random() * 25,
    sway: random() * Math.PI * 2, // where it is in its side-to-side flutter
    color: COLORS[Math.floor(random() * COLORS.length)],
  };
}

/**
 * Move the confetti on by dt seconds. Pieces that fall off the bottom start
 * again at the top, so it keeps going for the whole celebration.
 */
export function stepConfetti(pieces, dt, width, height, random = Math.random) {
  return pieces.map((piece) => {
    const fallSpeed = Math.min(piece.fallSpeed + GRAVITY * dt, MAX_FALL_SPEED);
    const y = piece.y + fallSpeed * dt;
    if (y > height) return newPiece(width, random, -4);
    const sway = piece.sway + dt * 5;
    return { ...piece, y, fallSpeed, sway, x: piece.x + Math.sin(sway) * 12 * dt };
  });
}

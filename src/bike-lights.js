// Bike lights: building the encrypted commands that flash the Bike's lights.
//
// These go to the FFF2 command characteristic only (see bike-link.js). Light
// commands from a web browser have never been tested on a real Bike, so the
// game treats them as a bonus: if they fail, nothing else is affected.
//
// A command is two bytes. To flash lights it's 09 bb, where in bb:
//   bits 0-3 pick lights: 1 nav (green button), 2 joystick, 4 left, 8 right
//   bits 4-5 set the speed: 0 off, 1 slow (0.5 Hz), 2 medium (1 Hz), 3 fast (2 Hz)
// The official app was seen sending 09 2C and 09 21.

import { aesEncryptBlock } from "./aes.js";
import { BIKE_AES_KEY } from "./bike-protocol.js";

const FLASH = 0x09;

/** The two-byte command that flashes some lights at speed 1, 2 or 3. */
export function flashLightsCommand(lights, speed) {
  let which = 0;
  if (lights.nav) which |= 0x01;
  if (lights.joystick) which |= 0x02;
  if (lights.left) which |= 0x04;
  if (lights.right) which |= 0x08;
  return [FLASH, ((speed & 0x03) << 4) | which];
}

/** The two-byte command that stops all flashing. */
export function stopFlashingCommand() {
  return [FLASH, 0x00];
}

/** The Finish celebration flashes every light, fast. */
export const CELEBRATION_FLASH = flashLightsCommand({ nav: true, joystick: true, left: true, right: true }, 3);

// Where each byte of the 16-byte block comes from, before encryption:
// a number is that byte of the 12-byte command; "k0", "k1", "k2" are rolling
// key bytes; "k2^k0" is those two key bytes mixed together.
const BLOCK_LAYOUT = [8, "k1", 7, 11, "k2", "k0", 6, 1, 5, "k2^k0", 3, 10, 9, 4, 0, 2];

/**
 * Turn a two-byte command into the 16 encrypted bytes the Bike expects.
 * rollingKey comes from the latest packet the Bike sent (decodeBikePacket).
 * Returns null without a rolling key: the Bike refuses commands until it has
 * sent us at least one packet.
 */
export function encodeBikeCommand(command, rollingKey, random = () => Math.floor(Math.random() * 256)) {
  if (!rollingKey || rollingKey.length < 3) return null;
  // A 12-byte command: the real bytes first, random filler after.
  const cmd = [...command];
  while (cmd.length < 12) cmd.push(random() & 0xff);
  const [k0, k1, k2] = rollingKey;
  const keyBytes = { k0, k1, k2, "k2^k0": k2 ^ k0 };
  const block = BLOCK_LAYOUT.map((from) => (typeof from === "number" ? cmd[from] : keyBytes[from]));
  return aesEncryptBlock(block, BIKE_AES_KEY);
}

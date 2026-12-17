import { test } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv } from "node:crypto";
import {
  flashLightsCommand, stopFlashingCommand, encodeBikeCommand, CELEBRATION_FLASH,
} from "../src/bike-lights.js";
import { BIKE_AES_KEY, decodeBikePacket } from "../src/bike-protocol.js";
import { aesEncryptBlock } from "../src/aes.js";

// Decrypt with Node's own AES, as an independent check on our AES code.
function nodeDecrypt(block) {
  const decipher = createDecipheriv("aes-128-ecb", Buffer.from(BIKE_AES_KEY), null);
  decipher.setAutoPadding(false);
  return [...Buffer.concat([decipher.update(Buffer.from(block)), decipher.final()])];
}

test("flash commands match the bytes captured from the official app", () => {
  // 09 2C: flash the left and right handlebar lights at 1 flash per second.
  assert.deepEqual(flashLightsCommand({ left: true, right: true }, 2), [0x09, 0x2c]);
  // 09 21: flash the nav light at 1 flash per second.
  assert.deepEqual(flashLightsCommand({ nav: true }, 2), [0x09, 0x21]);
});

test("each light and each speed sets its own bits", () => {
  assert.deepEqual(flashLightsCommand({ joystick: true }, 1), [0x09, 0x12]);
  assert.deepEqual(flashLightsCommand({ nav: true, joystick: true, left: true, right: true }, 3), [0x09, 0x3f]);
});

test("stopping the flashing sends 09 00", () => {
  assert.deepEqual(stopFlashingCommand(), [0x09, 0x00]);
});

test("the celebration flashes every light, fast", () => {
  assert.deepEqual(CELEBRATION_FLASH, [0x09, 0x3f]);
});

test("an encoded command puts the command and rolling key in the right slots", () => {
  const key = [0x11, 0x22, 0x33, 0x44];
  const random = () => 0xaa;
  const block = nodeDecrypt(encodeBikeCommand([0x09, 0x2c], key, random));
  assert.equal(block.length, 16);
  assert.equal(block[14], 0x09, "cmd[0] goes to slot 14");
  assert.equal(block[7], 0x2c, "cmd[1] goes to slot 7");
  assert.equal(block[5], key[0]);
  assert.equal(block[1], key[1]);
  assert.equal(block[4], key[2]);
  assert.equal(block[9], key[2] ^ key[0]);
  // Every other slot holds a filler byte.
  for (const slot of [0, 2, 3, 6, 8, 10, 11, 12, 13, 15]) assert.equal(block[slot], 0xaa, "slot " + slot);
});

test("the full permutation matches the protocol notes", () => {
  // Use a different filler byte for each unused command slot to check them all.
  let next = 0xa0;
  const random = () => next++;
  const block = nodeDecrypt(encodeBikeCommand([0x01, 0x02], [0, 0, 0, 0], random));
  // cmd = [01, 02, a0, a1, a2, a3, a4, a5, a6, a7, a8, a9]
  const cmd = [0x01, 0x02, 0xa0, 0xa1, 0xa2, 0xa3, 0xa4, 0xa5, 0xa6, 0xa7, 0xa8, 0xa9];
  const order = { 0: 8, 2: 7, 3: 11, 6: 6, 7: 1, 8: 5, 10: 3, 11: 10, 12: 9, 13: 4, 14: 0, 15: 2 };
  for (const [slot, index] of Object.entries(order)) assert.equal(block[slot], cmd[index], "slot " + slot);
});

test("our AES encryption agrees with Node's", () => {
  const plain = Array.from({ length: 16 }, (_, i) => i * 17);
  assert.deepEqual(nodeDecrypt(aesEncryptBlock(plain, BIKE_AES_KEY)), plain);
});

test("the rolling key from the captured packet can be used to encode a command", () => {
  const packet = decodeBikePacket(Uint8Array.from(Buffer.from("a04883ad2c1e02f3ad7603d016a23884", "hex")));
  const block = nodeDecrypt(encodeBikeCommand(CELEBRATION_FLASH, packet.rollingKey, () => 0));
  assert.deepEqual([block[5], block[1], block[4]], packet.rollingKey.slice(0, 3));
});

test("encoding refuses a missing rolling key", () => {
  assert.equal(encodeBikeCommand([0x09, 0x2c], null), null);
});

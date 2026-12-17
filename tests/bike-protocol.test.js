import { test } from "node:test";
import assert from "node:assert/strict";
import { createCipheriv } from "node:crypto";
import { decodeBikePacket, BIKE_AES_KEY } from "../src/bike-protocol.js";

const hex = (s) => Uint8Array.from(Buffer.from(s, "hex"));

// A real packet captured from the official app talking to a real Bike
// (from SmartCycleLibrary's tests and the protocol notes). It means:
// Rider sitting still, steering centred, no buttons pressed.
const GOLDEN_PACKET = hex("a04883ad2c1e02f3ad7603d016a23884");

// Build an encrypted packet for chosen state bytes, the way the Bike would,
// using Node's own AES (not ours) so the test is independent of our code.
const STATE_SLOTS = [8, 2, 9, 1, 13, 4, 12, 10, 7, 11, 15, 14];
function makePacket(stateBytes, { breakIntegrity = false } = {}) {
  const d = new Uint8Array(16);
  for (let i = 0; i < 16; i++) d[i] = (i * 37 + 11) & 0xff; // filler
  STATE_SLOTS.forEach((slot, i) => (d[slot] = stateBytes[i] ?? 0));
  d[3] = d[5] ^ d[6];
  if (breakIntegrity) d[3] ^= 0xff;
  const c = createCipheriv("aes-128-ecb", BIKE_AES_KEY, null);
  c.setAutoPadding(false);
  return new Uint8Array(Buffer.concat([c.update(d), c.final()]));
}

test("the key is the one published in the protocol notes", () => {
  assert.deepEqual(BIKE_AES_KEY, hex("39820b133965f6dc3155babd39a6407b"));
});

test("decodes the real captured packet: still, centred, no buttons", () => {
  const packet = decodeBikePacket(GOLDEN_PACKET);
  assert.ok(packet, "the golden packet should pass the integrity check");
  assert.equal(packet.error, false);
  assert.deepEqual(packet.inputs, {
    pedalSpeed: 0,
    pedalCounter: 0,
    steering: 0,
    leftButton: false,
    rightButton: false,
    greenButton: false,
  });
});

test("a corrupted packet is dropped", () => {
  const corrupted = GOLDEN_PACKET.slice();
  corrupted[0] = (corrupted[0] + 1) & 0xff;
  assert.equal(decodeBikePacket(corrupted), null);
  assert.equal(decodeBikePacket(makePacket([0xd0, 0x39, 0x04], { breakIntegrity: true })), null);
});

test("a packet of the wrong size is dropped", () => {
  assert.equal(decodeBikePacket(new Uint8Array(12)), null);
  assert.equal(decodeBikePacket(new Uint8Array(20)), null);
});

test("pedal speed is in quarter turns per second, and the pedal counter is read", () => {
  // From SmartCycleLibrary: byte 4 = 0x06 means 6 x 0.25 = 1.5 turns per second.
  const packet = decodeBikePacket(makePacket([0xd0, 0x39, 0x04, 0x00, 0x06, 0x34, 0x12]));
  assert.equal(packet.inputs.pedalSpeed, 1.5);
  assert.equal(packet.inputs.pedalCounter, 0x1234);
});

test("pedaling backwards comes out as a negative speed", () => {
  // From SmartCycleLibrary: byte 4 = 0x16 is speed 6, backwards, so -1.5.
  const packet = decodeBikePacket(makePacket([0xd0, 0x39, 0x04, 0x00, 0x16, 0x34, 0x12]));
  assert.equal(packet.inputs.pedalSpeed, -1.5);
});

test("an error packet is flagged and carries no inputs", () => {
  // From SmartCycleLibrary: byte 2 = 0x45 has the error bit set.
  const packet = decodeBikePacket(makePacket([0xd0, 0x39, 0x45, 0xff, 0xff, 0x10, 0x01]));
  assert.equal(packet.error, true);
  assert.equal(packet.inputs, null);
});

test("each of the nine steering positions, from hard left (-4) to hard right (+4)", () => {
  const positions = [
    [0x08, -4], [0x18, -3], [0x10, -2], [0x14, -1], [0x04, 0],
    [0x24, 1], [0x20, 2], [0x22, 3], [0x02, 4],
  ];
  for (const [bits, expected] of positions) {
    const packet = decodeBikePacket(makePacket([0xd0, 0x39, bits]));
    assert.equal(packet.inputs.steering, expected, "steering bits 0x" + bits.toString(16));
  }
});

test("the left, right and green buttons", () => {
  const left = decodeBikePacket(makePacket([0xd0, 0x39, 0x04, 0x08]));
  const right = decodeBikePacket(makePacket([0xd0, 0x39, 0x04, 0x10]));
  const green = decodeBikePacket(makePacket([0xd0, 0x39, 0x04, 0x00, 0x40]));
  assert.deepEqual(
    [left.inputs.leftButton, left.inputs.rightButton, left.inputs.greenButton],
    [true, false, false],
  );
  assert.deepEqual(
    [right.inputs.leftButton, right.inputs.rightButton, right.inputs.greenButton],
    [false, true, false],
  );
  assert.deepEqual(
    [green.inputs.leftButton, green.inputs.rightButton, green.inputs.greenButton],
    [false, false, true],
  );
});

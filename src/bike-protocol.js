// Bike protocol: turns the Bike's scrambled Bluetooth messages into inputs.
//
// Pure logic, no Bluetooth code here. See docs/bluetooth-protocol.md for where
// every number in this file comes from.
//
// The Bike sends a 16-byte "packet" whenever something changes. To read it:
//   1. Decrypt it with AES and the Bike's fixed key (already public).
//   2. Check the integrity byte; if it's wrong, drop the packet.
//   3. Pick the useful bytes out of their scrambled positions.
//   4. Read the pedals, steering and buttons from those bytes.

import { aesDecryptBlock } from "./aes.js";

/** The Bike's fixed AES key, published in the protocol notes. */
export const BIKE_AES_KEY = Uint8Array.from([
  0x39, 0x82, 0x0b, 0x13, 0x39, 0x65, 0xf6, 0xdc,
  0x31, 0x55, 0xba, 0xbd, 0x39, 0xa6, 0x40, 0x7b,
]);

// state[i] comes from decrypted byte STATE_SLOTS[i].
const STATE_SLOTS = [8, 2, 9, 1, 13, 4, 12, 10, 7, 11, 15, 14];

// The steering bits for each handlebar position, from hard left (-4)
// through centre (0) to hard right (+4).
const STEERING_POSITIONS = {
  0x08: -4, 0x18: -3, 0x10: -2, 0x14: -1, 0x04: 0,
  0x24: 1, 0x20: 2, 0x22: 3, 0x02: 4,
};

/**
 * Decode one 16-byte packet from the Bike.
 *
 * Returns null if the packet is the wrong size or fails the integrity check.
 * Otherwise returns:
 *   {
 *     error:  true if the Bike flagged an error (then inputs is null),
 *     inputs: { pedalSpeed, pedalCounter, steering, leftButton, rightButton, greenButton },
 *     rollingKey: 4 bytes the Bike expects back in any command we send it,
 *   }
 * pedalSpeed is in pedal turns per second; negative means backwards.
 * pedalCounter counts up as the pedals turn and wraps after 65535.
 * steering is -4 (hard left) to +4 (hard right), 0 is centre.
 */
export function decodeBikePacket(bytes) {
  if (!bytes || bytes.length !== 16) return null;

  const d = aesDecryptBlock(bytes, BIKE_AES_KEY);
  if (d[3] !== (d[5] ^ d[6])) return null;

  const state = STATE_SLOTS.map((slot) => d[slot]);
  const rollingKey = [d[0], d[6], d[5], d[3]];

  // Byte 2, bit 0 set means the other bytes hold an error code, not inputs.
  if (state[2] & 0x01) {
    return { error: true, inputs: null, rollingKey };
  }

  const speedSteps = state[4] & 0x0f; // in quarter turns per second
  const backwards = (state[4] & 0x10) !== 0;
  const pedalSpeed = speedSteps * 0.25 * (backwards ? -1 : 1);

  return {
    error: false,
    inputs: {
      pedalSpeed,
      pedalCounter: state[5] | (state[6] << 8),
      steering: STEERING_POSITIONS[state[2] & 0x3e] ?? 0,
      leftButton: (state[3] & 0x08) !== 0,
      rightButton: (state[3] & 0x10) !== 0,
      greenButton: (state[4] & 0x40) !== 0,
    },
    rollingKey,
  };
}

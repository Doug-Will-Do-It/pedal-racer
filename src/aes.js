// AES-128: the standard encryption the Bike uses to scramble its messages.
//
// The browser's built-in crypto has no plain "one block" AES mode, so this is
// a small, ordinary AES-128 written out by hand. You don't need to understand
// the maths: the tests check it gives exactly the same answers as the official
// FIPS-197 example and as Node's own AES.
//
// Bytes are Uint8Arrays. A block and a key are both 16 bytes.

// --- Lookup tables, built once when the file loads ---------------------------

// Multiply by 2 in AES's special arithmetic.
function xtime(a) {
  return ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
}

// Multiply two bytes in AES's special arithmetic.
function multiply(a, b) {
  let result = 0;
  while (b > 0) {
    if (b & 1) result ^= a;
    a = xtime(a);
    b >>= 1;
  }
  return result;
}

const rotateLeft = (x, n) => ((x << n) | (x >> (8 - n))) & 0xff;

// The S-box swaps each byte for another one. INV_SBOX undoes it.
const SBOX = new Uint8Array(256);
const INV_SBOX = new Uint8Array(256);
(function buildSboxes() {
  let p = 1;
  let q = 1;
  do {
    p = p ^ xtime(p); // p goes through every non-zero byte
    q ^= q << 1; // q becomes the inverse of p
    q ^= q << 2;
    q ^= q << 4;
    q &= 0xff;
    if (q & 0x80) q ^= 0x09;
    const s = q ^ rotateLeft(q, 1) ^ rotateLeft(q, 2) ^ rotateLeft(q, 3) ^ rotateLeft(q, 4) ^ 0x63;
    SBOX[p] = s;
    INV_SBOX[s] = p;
  } while (p !== 1);
  SBOX[0] = 0x63;
  INV_SBOX[0x63] = 0;
})();

// --- The steps of AES --------------------------------------------------------

// Turn the 16-byte key into 11 round keys (176 bytes).
function expandKey(key) {
  const w = new Uint8Array(176);
  w.set(key);
  let roundConstant = 1;
  for (let i = 16; i < 176; i += 4) {
    let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]];
    if (i % 16 === 0) {
      t = [SBOX[t[1]] ^ roundConstant, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]];
      roundConstant = xtime(roundConstant);
    }
    for (let j = 0; j < 4; j++) w[i + j] = w[i - 16 + j] ^ t[j];
  }
  return w;
}

function addRoundKey(s, roundKeys, round) {
  for (let i = 0; i < 16; i++) s[i] ^= roundKeys[round * 16 + i];
}

// Bytes are stored column by column: s[column * 4 + row].
function shiftRows(s, inverse) {
  const old = s.slice();
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      const from = inverse ? (col - row + 4) % 4 : (col + row) % 4;
      s[col * 4 + row] = old[from * 4 + row];
    }
  }
}

function substitute(s, box) {
  for (let i = 0; i < 16; i++) s[i] = box[s[i]];
}

function mixColumns(s, inverse) {
  const m = inverse ? [14, 11, 13, 9] : [2, 3, 1, 1];
  for (let col = 0; col < 4; col++) {
    const a = s.slice(col * 4, col * 4 + 4);
    for (let row = 0; row < 4; row++) {
      s[col * 4 + row] =
        multiply(a[row], m[0]) ^
        multiply(a[(row + 1) % 4], m[1]) ^
        multiply(a[(row + 2) % 4], m[2]) ^
        multiply(a[(row + 3) % 4], m[3]);
    }
  }
}

// --- Public functions --------------------------------------------------------

/** Encrypt one 16-byte block with a 16-byte key. Returns a new Uint8Array. */
export function aesEncryptBlock(block, key) {
  const roundKeys = expandKey(key);
  const s = Uint8Array.from(block);
  addRoundKey(s, roundKeys, 0);
  for (let round = 1; round <= 10; round++) {
    substitute(s, SBOX);
    shiftRows(s, false);
    if (round < 10) mixColumns(s, false);
    addRoundKey(s, roundKeys, round);
  }
  return s;
}

/** Decrypt one 16-byte block with a 16-byte key. Returns a new Uint8Array. */
export function aesDecryptBlock(block, key) {
  const roundKeys = expandKey(key);
  const s = Uint8Array.from(block);
  addRoundKey(s, roundKeys, 10);
  for (let round = 9; round >= 0; round--) {
    shiftRows(s, true);
    substitute(s, INV_SBOX);
    addRoundKey(s, roundKeys, round);
    if (round > 0) mixColumns(s, true);
  }
  return s;
}

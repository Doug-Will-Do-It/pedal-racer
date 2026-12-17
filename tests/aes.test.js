import { test } from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";
import { aesEncryptBlock, aesDecryptBlock } from "../src/aes.js";

// Our small AES must give exactly the same answers as Node's built-in AES,
// which we trust as an independent source of truth.
function nodeEncrypt(key, block) {
  const c = createCipheriv("aes-128-ecb", key, null);
  c.setAutoPadding(false);
  return new Uint8Array(Buffer.concat([c.update(block), c.final()]));
}

const hex = (s) => Uint8Array.from(Buffer.from(s, "hex"));

test("matches the official AES-128 example from the FIPS-197 standard", () => {
  const key = hex("000102030405060708090a0b0c0d0e0f");
  const plain = hex("00112233445566778899aabbccddeeff");
  const cipher = hex("69c4e0d86a7b0430d8cdb78070b4c55a");
  assert.deepEqual(aesEncryptBlock(plain, key), cipher);
  assert.deepEqual(aesDecryptBlock(cipher, key), plain);
});

test("matches Node's AES for many random keys and blocks, both ways", () => {
  for (let i = 0; i < 50; i++) {
    const key = new Uint8Array(randomBytes(16));
    const block = new Uint8Array(randomBytes(16));
    const expected = nodeEncrypt(key, block);
    assert.deepEqual(aesEncryptBlock(block, key), expected);
    assert.deepEqual(aesDecryptBlock(expected, key), block);
  }
});

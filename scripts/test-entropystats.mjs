import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeChiSquare,
  assessChiSquare,
  packingScore,
  computeBlockEntropies,
  segmentEntropy,
} from '../src/utils/entropyStats.js';

function buildFrequencies(bytes) {
  const freqs = new Array(256).fill(0);
  for (let i = 0; i < bytes.length; i++) {
    freqs[bytes[i]]++;
  }
  return freqs;
}

function makeDeterministicBytes(length, seed = 0x1337c0de) {
  const out = new Uint8Array(length);
  let state = seed >>> 0;
  for (let i = 0; i < length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    out[i] = (state >>> 24) & 0xff;
  }
  return out;
}

test('computeChiSquare: perfect uniform distribution yields 0', () => {
  assert.equal(computeChiSquare(new Array(256).fill(1)), 0);
  assert.equal(computeChiSquare(new Array(256).fill(16), 4096), 0);
  assert.equal(computeChiSquare(new Uint8Array(256).fill(4)), 0);
});

test('computeChiSquare: concentrated and split distributions match exact formula', () => {
  const singleByte = new Array(256).fill(0);
  singleByte[0x41] = 256;
  // (255^2)/1 + 255*(1^2)/1 = 255 * 256 = 65280
  assert.equal(computeChiSquare(singleByte), 65280);
  assert.equal(computeChiSquare(singleByte, 256), 65280);

  const twoByteSplit = new Array(256).fill(0);
  twoByteSplit[0] = 128;
  twoByteSplit[1] = 128;
  // 2*(127^2)/1 + 254*(1^2)/1 = 32258 + 254 = 32512
  assert.equal(computeChiSquare(twoByteSplit), 32512);
});

test('computeChiSquare: rounds to 4 decimal places', () => {
  // total = 3, expected = 3/256; counts = [2, 1, 0...] => exact chi-sq = 1271/3 = 423.666666...
  const freqs = new Array(256).fill(0);
  freqs[0] = 2;
  freqs[1] = 1;
  assert.equal(computeChiSquare(freqs), 423.6667);
});

test('computeChiSquare: handles empty, null, short, sparse, and invalid totalBytes inputs', () => {
  assert.equal(computeChiSquare(null), 0);
  assert.equal(computeChiSquare(undefined), 0);
  assert.equal(computeChiSquare([]), 0);
  assert.equal(computeChiSquare(new Array(256).fill(0)), 0);
  assert.equal(computeChiSquare(new Array(256).fill(1), 0), 0);
  assert.equal(computeChiSquare(new Array(256).fill(1), -100), 0);

  // Short / sparse arrays treat missing slots as 0
  assert.equal(computeChiSquare([256]), 65280);
  assert.equal(computeChiSquare([undefined, null, 256]), 65280);

  // Explicit totalBytes overrides inferred count sum
  const uniform = new Array(256).fill(2);
  // expected = 1024/256 = 4 => 256 * ((2 - 4)^2 / 4) = 256
  assert.equal(computeChiSquare(uniform, 1024), 256);
});

test('assessChiSquare: short samples always return neutral regardless of chi-square', () => {
  const expectedShort = { label: 'Short Sample (Low Statistical Power)', tone: 'neutral' };
  assert.deepEqual(assessChiSquare(0, 0), expectedShort);
  assert.deepEqual(assessChiSquare(100, 255), expectedShort);
  assert.deepEqual(assessChiSquare(50000, 128), expectedShort);
  assert.deepEqual(assessChiSquare(10, null), expectedShort);
  assert.deepEqual(assessChiSquare(10, undefined), expectedShort);
  assert.deepEqual(assessChiSquare(10, -5), expectedShort);
});

test('assessChiSquare: enforces exact thresholds at length >= 256', () => {
  const good = { label: 'Highly Uniform (Crypto/Packed)', tone: 'good' };
  const warn = { label: 'Moderately Uniform (Compressed)', tone: 'warn' };
  const bad = { label: 'Non-Uniform (Structured Text/Code)', tone: 'bad' };

  assert.deepEqual(assessChiSquare(0, 256), good);
  assert.deepEqual(assessChiSquare(309.9999, 256), good);
  assert.deepEqual(assessChiSquare(310, 256), warn);
  assert.deepEqual(assessChiSquare(599.9999, 256), warn);
  assert.deepEqual(assessChiSquare(600, 256), bad);
  assert.deepEqual(assessChiSquare(65280, 4096), bad);
});

test('packingScore: scores Shannon entropy tiers without chi-square bonus on short inputs', () => {
  assert.equal(packingScore(0, 100, 128), 0);
  assert.equal(packingScore(5.79, 100, 255), 0);
  assert.equal(packingScore(5.8, 100, 255), 15);
  assert.equal(packingScore(6.49, 100, 255), 15);
  assert.equal(packingScore(6.5, 100, 255), 30);
  assert.equal(packingScore(7.19, 100, 255), 30);
  assert.equal(packingScore(7.2, 100, 255), 45);
  assert.equal(packingScore(8.0, 100, null), 45);
  assert.equal(packingScore(8.0, 100, undefined), 45);
});

test('packingScore: combines Shannon and chi-square bonuses accurately at length >= 256', () => {
  // Chi-square only (low Shannon)
  assert.equal(packingScore(3.0, 349.99, 256), 25);
  assert.equal(packingScore(3.0, 350, 256), 15);
  assert.equal(packingScore(3.0, 599.99, 256), 15);
  assert.equal(packingScore(3.0, 600, 256), 0);

  // Combined Shannon + chi-square matrix
  assert.equal(packingScore(7.9, 240, 1024), 70);
  assert.equal(packingScore(7.2, 350, 256), 60);
  assert.equal(packingScore(7.2, 600, 256), 45);
  assert.equal(packingScore(6.5, 300, 256), 55);
  assert.equal(packingScore(6.5, 500, 256), 45);
  assert.equal(packingScore(5.8, 200, 512), 40);
  assert.equal(packingScore(5.8, 599, 512), 30);
  assert.equal(packingScore(5.8, 700, 512), 15);
  assert.equal(packingScore(4.0, 1000, 512), 0);
});

test('computeBlockEntropies: handles empty and nullish buffers', () => {
  assert.deepEqual(computeBlockEntropies(new Uint8Array(0)), []);
  assert.deepEqual(computeBlockEntropies(null), []);
  assert.deepEqual(computeBlockEntropies(undefined), []);
});

test('computeBlockEntropies: computes exact entropy for known distributions and partial tail blocks', () => {
  const payload = new Uint8Array(256 + 256 + 100);
  // Block 0 (0..255): constant 0x41 -> entropy 0
  payload.fill(0x41, 0, 256);
  // Block 1 (256..511): uniform 0..255 -> entropy 8
  for (let i = 0; i < 256; i++) payload[256 + i] = i;
  // Block 2 (512..611): 50x 0x00, 50x 0xFF -> entropy 1
  for (let i = 0; i < 100; i++) payload[512 + i] = i % 2 === 0 ? 0x00 : 0xff;

  const blocks = computeBlockEntropies(payload);
  assert.deepEqual(blocks, [
    { base: 0, size: 256, entropy: 0 },
    { base: 256, size: 256, entropy: 8 },
    { base: 512, size: 100, entropy: 1 },
  ]);
});

test('computeBlockEntropies: supports custom block sizes, clamping, rounding, and Node Buffer', () => {
  // Rounding to 3 decimal places: [0, 0, 1] => -(2/3)log2(2/3) - (1/3)log2(1/3) = 0.9182958... -> 0.918
  const threeBytes = new Uint8Array([0, 0, 1]);
  assert.deepEqual(computeBlockEntropies(threeBytes, 3), [
    { base: 0, size: 3, entropy: 0.918 },
  ]);

  // Float blockSize is floored (4.9 -> 4)
  const fourSymbols = Buffer.from([0, 1, 2, 3, 7, 7, 7, 7]);
  assert.deepEqual(computeBlockEntropies(fourSymbols, 4.9), [
    { base: 0, size: 4, entropy: 2 },
    { base: 4, size: 4, entropy: 0 },
  ]);

  // 0 / NaN fall back to default 256
  const sample = new Uint8Array(300).fill(0xaa);
  assert.equal(computeBlockEntropies(sample, 0).length, 2);
  assert.equal(computeBlockEntropies(sample, Number.NaN).length, 2);

  // Negative or sub-1 positive blockSize clamps to 1 byte per block (entropy 0 each)
  const small = new Uint8Array([1, 2, 3]);
  assert.deepEqual(computeBlockEntropies(small, -10), [
    { base: 0, size: 1, entropy: 0 },
    { base: 1, size: 1, entropy: 0 },
    { base: 2, size: 1, entropy: 0 },
  ]);
  assert.deepEqual(computeBlockEntropies(small, 0.5), [
    { base: 0, size: 1, entropy: 0 },
    { base: 1, size: 1, entropy: 0 },
    { base: 2, size: 1, entropy: 0 },
  ]);
});

test('segmentEntropy: handles empty inputs and exact classification boundaries', () => {
  assert.deepEqual(segmentEntropy([]), []);
  assert.deepEqual(segmentEntropy(null), []);
  assert.deepEqual(segmentEntropy(undefined), []);

  const boundaryBlocks = [
    { base: 0, size: 256, entropy: 5.799 },
    { base: 256, size: 256, entropy: 5.8 },
    { base: 512, size: 256, entropy: 7.199 },
    { base: 768, size: 256, entropy: 7.2 },
  ];
  assert.deepEqual(segmentEntropy(boundaryBlocks), [
    { cls: 'low', start: 0, end: 256, count: 1, maxEntropy: 5.799 },
    { cls: 'mid', start: 256, end: 768, count: 2, maxEntropy: 7.199 },
    { cls: 'high', start: 768, end: 1024, count: 1, maxEntropy: 7.2 },
  ]);
});

test('segmentEntropy: merges consecutive runs, tracks maxEntropy, and supports custom thresholds', () => {
  const blocks = [
    { base: 0, size: 256, entropy: 2.1 },
    { base: 256, size: 256, entropy: 4.5 },
    { base: 512, size: 256, entropy: 1.2 },
    { base: 768, size: 256, entropy: 7.9 },
    { base: 1024, size: 256, entropy: 7.4 },
    { base: 1280, size: 256, entropy: 6.1 },
    { base: 1536, size: 128, entropy: 6.9 },
    { base: 1664, size: 64, entropy: 0.5 },
  ];

  assert.deepEqual(segmentEntropy(blocks), [
    { cls: 'low', start: 0, end: 768, count: 3, maxEntropy: 4.5 },
    { cls: 'high', start: 768, end: 1280, count: 2, maxEntropy: 7.9 },
    { cls: 'mid', start: 1280, end: 1664, count: 2, maxEntropy: 6.9 },
    { cls: 'low', start: 1664, end: 1728, count: 1, maxEntropy: 0.5 },
  ]);

  // Custom thresholds (also verifies numeric coercion)
  assert.deepEqual(segmentEntropy(blocks, '6.0', '4.0'), [
    { cls: 'low', start: 0, end: 256, count: 1, maxEntropy: 2.1 },
    { cls: 'mid', start: 256, end: 512, count: 1, maxEntropy: 4.5 },
    { cls: 'low', start: 512, end: 768, count: 1, maxEntropy: 1.2 },
    { cls: 'high', start: 768, end: 1664, count: 4, maxEntropy: 7.9 },
    { cls: 'low', start: 1664, end: 1728, count: 1, maxEntropy: 0.5 },
  ]);
});

test('end-to-end pipeline: locates packed region inside structured payload and scores PRNG vs plaintext', () => {
  // Composite payload: 512B low header + 256B mid (64 symbols -> 6.0 bits) + 512B high (256 symbols -> 8.0 bits) + 256B low footer
  const composite = new Uint8Array(1536);
  composite.fill(0x20, 0, 512);
  for (let i = 0; i < 256; i++) composite[512 + i] = i % 64;
  for (let i = 0; i < 512; i++) composite[768 + i] = i % 256;
  composite.fill(0x00, 1280, 1536);

  const blocks = computeBlockEntropies(composite, 256);
  const segments = segmentEntropy(blocks);
  assert.deepEqual(segments, [
    { cls: 'low', start: 0, end: 512, count: 2, maxEntropy: 0 },
    { cls: 'mid', start: 512, end: 768, count: 1, maxEntropy: 6 },
    { cls: 'high', start: 768, end: 1280, count: 2, maxEntropy: 8 },
    { cls: 'low', start: 1280, end: 1536, count: 1, maxEntropy: 0 },
  ]);

  // Deterministic PRNG stream exhibits uniform chi-square and high packing score
  const prng = makeDeterministicBytes(4096);
  const prngChiSq = computeChiSquare(buildFrequencies(prng), prng.length);
  assert.ok(prngChiSq < 310, `expected uniform PRNG chi-square < 310, got ${prngChiSq}`);
  assert.deepEqual(assessChiSquare(prngChiSq, prng.length), {
    label: 'Highly Uniform (Crypto/Packed)',
    tone: 'good',
  });
  assert.equal(packingScore(7.95, prngChiSq, prng.length), 70);
});

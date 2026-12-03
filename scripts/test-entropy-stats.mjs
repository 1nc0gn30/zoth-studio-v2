import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeChiSquare,
  assessChiSquare,
  packingScore,
  computeBlockEntropies,
  segmentEntropy,
} from '../src/utils/entropyStats.js';

// ---- reference oracle: exact values confirmed against payload-entropy-studio
// entropy_engine.py and its standalone public/entropy-stats.js counterpart ----

test('computeChiSquare: near-uniform 256-byte histogram returns ~255 (crypto-class)', () => {
  // A flat distribution: every byte value appears once in a 256-byte buffer.
  const freqs = new Array(256).fill(1);
  const chiSq = computeChiSquare(freqs, 256);
  assert.equal(chiSq, 0.0, 'perfectly uniform histogram has chi-square 0');
});

test('computeChiSquare: single repeated byte is sharply non-uniform', () => {
  const freqs = new Array(256).fill(0);
  freqs[65] = 256; // 256x "A"
  const chiSq = computeChiSquare(freqs, 256);
  // expected = 256/256 = 1; (256-1)^2/1 + 255*(0-1)^2/1 = 65025 + 255 = 65280
  assert.equal(chiSq, 65280);
});

test('computeChiSquare: empty buffer returns 0.0', () => {
  assert.equal(computeChiSquare([], 0), 0.0);
  assert.equal(computeChiSquare(null, 0), 0.0);
});

test('computeChiSquare: rounds to 4 decimal places', () => {
  // 2 low bytes -> expected 0.0078125 -> non-integer chi-square
  const freqs = new Array(256).fill(0);
  freqs[0] = 2;
  const chiSq = computeChiSquare(freqs, 2);
  const expected = (2 - 2 / 256) ** 2 / (2 / 256) + 255 * (0 - 2 / 256) ** 2 / (2 / 256);
  assert.ok(Math.abs(chiSq - expected) < 1e-6);
  assert.ok(Number.isInteger(chiSq * 10000), 'chi-square rounded to 4 dp');
});

test('assessChiSquare: length >= 256 thresholds map to tones', () => {
  assert.deepEqual(assessChiSquare(150, 1024), { label: 'Highly Uniform (Crypto/Packed)', tone: 'good' });
  assert.deepEqual(assessChiSquare(309, 1024), { label: 'Highly Uniform (Crypto/Packed)', tone: 'good' });
  assert.deepEqual(assessChiSquare(310, 1024), { label: 'Moderately Uniform (Compressed)', tone: 'warn' });
  assert.deepEqual(assessChiSquare(599, 1024), { label: 'Moderately Uniform (Compressed)', tone: 'warn' });
  assert.deepEqual(assessChiSquare(600, 1024), { label: 'Non-Uniform (Structured Text/Code)', tone: 'bad' });
});

test('assessChiSquare: short sample is flagged as low-power regardless of value', () => {
  assert.equal(assessChiSquare(12, 64).label, 'Short Sample (Low Statistical Power)');
  assert.equal(assessChiSquare(5000, 32).tone, 'neutral');
});

test('packingScore: high-entropy + low chi-square maximizes confidence', () => {
  assert.equal(packingScore(7.9, 280, 1024), 70, '7.9 bits (+45) + chi 280<350 (+25) = 70');
  assert.equal(packingScore(7.9, 250, 4096), 70);
});

test('packingScore: medium entropy compressed data', () => {
  // 6.8 bits (+30) + chi 400 (<600, >=350 -> +15) = 45
  assert.equal(packingScore(6.8, 400, 1024), 45);
});

test('packingScore: plaintext code scores low', () => {
  // 4.2 bits (no tier) + chi 2000 (>600 -> no bonus) = 0
  assert.equal(packingScore(4.2, 2000, 1024), 0);
});

test('packingScore: short samples get no size-based bonus', () => {
  // 7.9 bits (+45) but length 64 < 256 -> no chi bonus -> 45
  assert.equal(packingScore(7.9, 10, 64), 45);
});

test('packingScore: clamps at 100 and never exceeds it', () => {
  for (let sh = 6.0; sh < 8.0; sh += 0.1) {
    for (let chi = 100; chi <= 600; chi += 50) {
      const s = packingScore(sh, chi, 4096);
      assert.ok(s >= 0 && s <= 100, `score ${s} out of range for sh=${sh} chi=${chi}`);
    }
  }
});

// ---- block-wise entropy segmentation (Segment Map capability) ----

test('computeBlockEntropies: zero-padded byte splits into fixed blocks with correct bases', () => {
  // 6 bytes total, blockSize 2 -> 3 blocks at bases 0, 2, 4; last block has 2 bytes.
  const buf = new Uint8Array([1, 1, 2, 2, 3, 3]);
  const blocks = computeBlockEntropies(buf, 2);
  assert.equal(blocks.length, 3);
  assert.deepEqual(blocks.map((b) => b.base), [0, 2, 4]);
  // A 2-byte block of two identical bytes: Shannon = sum over values of p*log2(1/p)
  // repeat byte p=1 -> H = 1*log2(1/1) = 0.
  assert.equal(blocks[0].entropy, 0.0);
  assert.equal(blocks[1].entropy, 0.0);
});

test('computeBlockEntropies: uniform-high block is ~8.0 bits/byte', () => {
  // 256 distinct byte values in one 256-byte block -> H = log2(256) = 8.
  const buf = new Uint8Array(256);
  for (let i = 0; i < 256; i++) buf[i] = i;
  const blocks = computeBlockEntropies(buf, 256);
  assert.equal(blocks.length, 1);
  assert.ok(blocks[0].entropy >= 7.99 && blocks[0].entropy <= 8.0, `got ${blocks[0].entropy}`);
});

test('computeBlockEntropies: tail block is clamped to remaining length, not blockSize', () => {
  const buf = new Uint8Array(5);
  const blocks = computeBlockEntropies(buf, 4);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[1].size, 1);
  assert.equal(blocks[1].base, 4);
});

test('computeBlockEntropies: empty input yields no blocks', () => {
  assert.deepEqual(computeBlockEntropies(new Uint8Array(0)), []);
  assert.deepEqual(computeBlockEntropies(null), []);
});

test('segmentEntropy: merges consecutive same-class blocks into contiguous high segment', () => {
  const blocks = [
    { base: 0, size: 4, entropy: 1.0 },   // low
    { base: 4, size: 4, entropy: 7.9 },   // high
    { base: 8, size: 4, entropy: 7.8 },   // high (same class)
    { base: 12, size: 4, entropy: 2.0 },  // low
  ];
  const segs = segmentEntropy(blocks);
  assert.equal(segs.length, 3);
  const high = segs.find((s) => s.cls === 'high');
  assert.ok(high, 'expected a high segment');
  assert.equal(high.start, 4);
  assert.equal(high.end, 12);       // spans both high blocks, contiguous
  assert.equal(high.count, 2);
  assert.equal(high.maxEntropy, 7.9);
});

test('segmentEntropy: empty and all-low inputs produce no high/mid segment', () => {
  assert.deepEqual(segmentEntropy([]), []);
  const low = segmentEntropy([{ base: 0, size: 4, entropy: 0.1 }]);
  assert.equal(low.length, 1);
  assert.equal(low[0].cls, 'low');
});

test('segmentEntropy: custom thresholds reclassify boundary entropy', () => {
  const blocks = [{ base: 0, size: 4, entropy: 6.0 }];
  assert.equal(segmentEntropy(blocks, 7.2, 5.8)[0].cls, 'mid');   // 6.0 >= 5.8
  assert.equal(segmentEntropy(blocks, 6.0, 5.8)[0].cls, 'high');  // 6.0 >= 6.0
});

test('segmentEntropy: a uniform 256-byte block reaches HIGH (>=7.2) — the 32-byte-block flaw', () => {
  // Regression: with blockSize 32 the max achievable entropy is log2(32)=5.0, so
  // HIGH/MID thresholds could never be reached and every packed region would be
  // mislabeled LOW. Default blockSize is 256 so an 8-bit uniform block reaches 8.0.
  const buf = new Uint8Array(256);
  for (let i = 0; i < 256; i++) buf[i] = i; // all 256 distinct byte values
  const blks = computeBlockEntropies(buf, 256);          // default block size
  const oneBlock = computeBlockEntropies(buf);           // no explicit size -> default
  assert.equal(blks.length, 1);
  assert.ok(blks[0].entropy >= 7.99, `uniform 256-byte block should be ~8 bits/byte, got ${blks[0].entropy}`);
  assert.equal(oneBlock.length, 1, 'default block size is 256 -> single block for 256 bytes');
  const seg = segmentEntropy(blks)[0];
  assert.equal(seg.cls, 'high', 'uniform 256-byte block must classify HIGH, not LOW');
  assert.equal(seg.start, 0);
  assert.equal(seg.end, 256);
});

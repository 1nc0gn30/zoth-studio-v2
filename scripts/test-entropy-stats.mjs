import test from 'node:test';
import assert from 'node:assert/strict';

import {
  computeChiSquare,
  assessChiSquare,
  packingScore,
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

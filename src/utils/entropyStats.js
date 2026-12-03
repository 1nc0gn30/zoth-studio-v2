/*
 * entropyStats.js — pure, framework-free statistical helpers for the
 * Payload Entropy Studio React tool. Mirrors the Python engine's chi-square
 * goodness-of-fit assessment exactly (payload-entropy-studio
 * src/payload_entropy_studio/entropy_engine.py) and stays in lock-step with
 * the standalone tool's public/entropy-stats.js.
 *
 * Imported by PayloadEntropyGodModeTool.jsx and unit-tested via
 * scripts/test-entropy-stats.mjs (node --test).
 */

/**
 * Chi-square goodness-of-fit statistic for the 256-byte value distribution.
 * Compares observed byte frequencies (already binned 0..255) against the
 * expected uniform distribution (totalBytes / 256). ~255 for crypto/random
 * data; thousands for structured text/code.
 * @param {number[]|Uint8Array} frequencies  Length-256 observed byte counts.
 * @param {number} totalBytes  Total bytes summed (frequencies.reduce when omitted).
 * @returns {number} Chi-square statistic rounded to 4 decimal places (0.0 if empty).
 */
export function computeChiSquare(frequencies, totalBytes) {
  const counts = frequencies && frequencies.length ? frequencies : new Array(256).fill(0);
  const total =
    totalBytes !== undefined && totalBytes !== null
      ? totalBytes
      : counts.reduce((a, b) => a + (b || 0), 0);
  if (!total || total <= 0) return 0.0;
  const expected = total / 256.0;
  let chiSq = 0.0;
  for (let b = 0; b < 256; b++) {
    const obs = counts[b] || 0;
    chiSq += ((obs - expected) * (obs - expected)) / expected;
  }
  return Math.round(chiSq * 10000) / 10000;
}

/**
 * Chi-square assessment mirroring the Python engine:
 *   length >= 256 : <310 Highly Uniform (Crypto/Packed) | <600 Moderately Uniform (Compressed) | else Non-Uniform
 *   length <  256 : Short Sample (Low Statistical Power)
 * @param {number} chiSq
 * @param {number} length
 * @returns {{label: string, tone: string}} tone: 'good'|'warn'|'bad'|'neutral'
 */
export function assessChiSquare(chiSq, length) {
  const len = length !== undefined && length !== null ? length : 0;
  if (len >= 256) {
    if (chiSq < 310) return { label: 'Highly Uniform (Crypto/Packed)', tone: 'good' };
    if (chiSq < 600) return { label: 'Moderately Uniform (Compressed)', tone: 'warn' };
    return { label: 'Non-Uniform (Structured Text/Code)', tone: 'bad' };
  }
  return { label: 'Short Sample (Low Statistical Power)', tone: 'neutral' };
}

/**
 * Heuristic packing/encryption confidence score [0-100], mirroring the Python
 * engine's `score` accumulation exactly.
 * @param {number} shannon  Shannon entropy in bits/byte.
 * @param {number} chiSq    Chi-square statistic.
 * @param {number} length   Input length in bytes.
 * @returns {number}
 */
export function packingScore(shannon, chiSq, length) {
  const len = length !== undefined && length !== null ? length : 0;
  let score = 0.0;
  if (shannon >= 7.2) score += 45.0;
  else if (shannon >= 6.5) score += 30.0;
  else if (shannon >= 5.8) score += 15.0;

  if (len >= 256 && chiSq < 350) score += 25.0;
  else if (len >= 256 && chiSq < 600) score += 15.0;

  return Math.min(100.0, Math.round(score));
}

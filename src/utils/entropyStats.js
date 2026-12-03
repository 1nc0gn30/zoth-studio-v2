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

/**
 * Block-wise Shannon entropy segmentation. Splits the buffer into fixed-size
 * blocks (default 32 bytes) and returns the Shannon entropy of each block so
 * an analyst can see WHERE in a payload a packed / encrypted / shellcode
 * region begins, rather than only the whole-stream average.
 * @param {number[]|Uint8Array} uint8Array  Raw input bytes.
 * @param {number} [blockSize=256]  Bytes per block (clamped >= 1). 256 is the
 *   default because a block must be large enough for an 8-bit uniform block to
 *   reach log2(256)=8 bits/byte; smaller blocks (e.g. 32) cap at log2(size), so
 *   the HIGH(>=7.2)/MID(>=5.8) thresholds would be unreachable and no packed/
 *   cipher region could ever be flagged.
 * @returns {{base:number, size:number, entropy:number}[]}
 */
export function computeBlockEntropies(uint8Array, blockSize = 256) {
  const buf = uint8Array && uint8Array.length ? uint8Array : new Uint8Array(0);
  const size = Math.max(1, Math.floor(Number(blockSize) || 256));
  const blocks = [];
  for (let base = 0; base < buf.length; base += size) {
    const slice = buf.subarray(base, base + size);
    const freqs = new Array(256).fill(0);
    for (let i = 0; i < slice.length; i++) freqs[slice[i]]++;
    let entropy = 0;
    for (let i = 0; i < 256; i++) {
      if (freqs[i] > 0) {
        const p = freqs[i] / slice.length;
        entropy -= p * Math.log2(p);
      }
    }
    blocks.push({ base, size: slice.length, entropy: Math.round(entropy * 1000) / 1000 });
  }
  return blocks;
}

/**
 * Merge consecutive same-class blocks into contiguous entropy segments.
 * Classification thresholds are the standard heuristic cut-offs:
 *   high >= highThresh (crypto/packed/shellcode), mid >= lowThresh (compressed/obfuscated),
 *   low otherwise. Low runs are still returned so a full-width segment map can
 *   be drawn; use `constituents` to render each block's raw entropy.
 * @param {{base:number, size:number, entropy:number}[]} blocks  From computeBlockEntropies.
 * @param {number} [highThresh=7.2]
 * @param {number} [lowThresh=5.8]
 * @returns {{cls:'high'|'mid'|'low', start:number, end:number, count:number, maxEntropy:number}[]}
 */
export function segmentEntropy(blocks, highThresh = 7.2, lowThresh = 5.8) {
  const h = Number(highThresh);
  const l = Number(lowThresh);
  const segments = [];
  let run = null;
  const flush = () => {
    if (!run) return;
    segments.push(run);
    run = null;
  };
  for (const b of blocks || []) {
    const cls = b.entropy >= h ? 'high' : b.entropy >= l ? 'mid' : 'low';
    if (!run || run.cls !== cls) {
      flush();
      run = { cls, start: b.base, end: b.base + b.size, count: 0, maxEntropy: b.entropy };
    }
    run.end = b.base + b.size;
    run.count += 1;
    if (b.entropy > run.maxEntropy) run.maxEntropy = b.entropy;
  }
  flush();
  return segments;
}

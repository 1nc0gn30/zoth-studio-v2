import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DATAMOSH_VERSION,
  GLITCH_PRESETS,
  createRng,
  luminance,
  applySliceShift,
  applyRgbSplit,
  applyScanlines,
  applyPixelSort,
  applyBitplaneSlice,
  applySierpinskiXor,
  findJpegSosOffset,
  corruptJpegBytes,
  estimateMotionVectors,
  applyPipeline,
  serializePreset,
  parsePresetJson,
} from '../src/utils/datamoshGlitchEngine.js';

function makeTestImage(width, height) {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      buf[i] = (x * 17 + y * 5) & 255;
      buf[i + 1] = (x * 7 + y * 19) & 255;
      buf[i + 2] = (x * 13 + y * 11 + 40) & 255;
      buf[i + 3] = 200 + ((x + y) % 56);
    }
  }
  return buf;
}

function buildSyntheticJpeg(scanBytes, { extraMarkers = [] } = {}) {
  const parts = [
    // SOI
    [0xff, 0xd8],
    // APP0 (JFIF minimal header: length = 16 -> 2 len bytes + 14 payload)
    [0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00],
    // DQT segment (length = 6)
    [0xff, 0xdb, 0x00, 0x06, 0x00, 0x10, 0x11, 0x12],
    ...extraMarkers,
    // SOS marker (length = 8 -> 2 len bytes + 6 header bytes)
    [0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00],
    Array.from(scanBytes),
    // EOI
    [0xff, 0xd9],
  ];
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

test('DATAMOSH_VERSION and GLITCH_PRESETS export integrity', () => {
  assert.equal(DATAMOSH_VERSION, '2.6.0');
  assert.ok(Array.isArray(GLITCH_PRESETS));
  assert.equal(GLITCH_PRESETS.length, 6);

  const ids = new Set(GLITCH_PRESETS.map((p) => p.id));
  assert.equal(ids.size, GLITCH_PRESETS.length);

  for (const preset of GLITCH_PRESETS) {
    assert.equal(typeof preset.id, 'string');
    assert.ok(preset.id.length > 0);
    assert.equal(typeof preset.name, 'string');
    assert.equal(typeof preset.desc, 'string');
    assert.ok(Array.isArray(preset.keepBits));
    assert.ok(Array.isArray(preset.invertBits));
    assert.ok(preset.pixelSortLow < preset.pixelSortHigh);
  }
});

test('createRng is deterministic, bounded to [0, 1), and handles falsy/negative seeds', () => {
  const r1 = createRng(42);
  const r2 = createRng(42);
  const r3 = createRng(43);

  const seq1 = Array.from({ length: 20 }, () => r1());
  const seq2 = Array.from({ length: 20 }, () => r2());
  const seq3 = Array.from({ length: 20 }, () => r3());

  assert.deepEqual(seq1, seq2);
  assert.notDeepEqual(seq1, seq3);

  for (const v of seq1) {
    assert.ok(Number.isFinite(v));
    assert.ok(v >= 0 && v < 1);
  }

  // Falsy / NaN seeds fall back to 1337
  const rDefault = createRng(1337);
  const rZero = createRng(0);
  const rUndef = createRng(undefined);
  const rNaN = createRng('not-a-number');
  for (let i = 0; i < 10; i++) {
    const expected = rDefault();
    assert.equal(rZero(), expected);
    assert.equal(rUndef(), expected);
    assert.equal(rNaN(), expected);
  }

  // Negative seed is coerced via >>> 0
  const rNeg = createRng(-1);
  const rUintMax = createRng(0xffffffff);
  assert.equal(rNeg(), rUintMax());
});

test('luminance computes exact Rec.601 weights', () => {
  assert.equal(luminance(0, 0, 0), 0);
  assert.ok(Math.abs(luminance(255, 255, 255) - 255) < 1e-9);
  assert.ok(Math.abs(luminance(255, 0, 0) - 0.299 * 255) < 1e-9);
  assert.ok(Math.abs(luminance(0, 255, 0) - 0.587 * 255) < 1e-9);
  assert.ok(Math.abs(luminance(0, 0, 255) - 0.114 * 255) < 1e-9);
  assert.ok(Math.abs(luminance(100, 150, 200) - (29.9 + 88.05 + 22.8)) < 1e-9);
});

test('applySliceShift returns non-mutating copy when shiftMax <= 0 and circularly permutes rows deterministically', () => {
  const width = 24;
  const height = 18;
  const src = makeTestImage(width, height);
  const snap = new Uint8ClampedArray(src);

  const noShift = applySliceShift(src, width, height, { shiftMax: 0 });
  assert.notEqual(noShift, src);
  assert.deepEqual(noShift, src);

  const negShift = applySliceShift(src, width, height, { shiftMax: -10 });
  assert.deepEqual(negShift, src);

  const outA = applySliceShift(src, width, height, { sliceHeight: 5, shiftMax: 12, seed: 77 });
  const outB = applySliceShift(src, width, height, { sliceHeight: 5, shiftMax: 12, seed: 77 });
  const outC = applySliceShift(src, width, height, { sliceHeight: 5, shiftMax: 12, seed: 78 });

  assert.deepEqual(src, snap, 'input buffer must not be mutated');
  assert.deepEqual(outA, outB, 'same seed must produce identical output');
  assert.notDeepEqual(outA, src, 'active slice shift should alter pixels');
  assert.notDeepEqual(outA, outC, 'different seeds should produce distinct outputs');

  // Every row in output must be a horizontal permutation of the corresponding input row
  for (let y = 0; y < height; y++) {
    const srcPixels = [];
    const outPixels = [];
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      srcPixels.push(`${src[i]},${src[i + 1]},${src[i + 2]},${src[i + 3]}`);
      outPixels.push(`${outA[i]},${outA[i + 1]},${outA[i + 2]},${outA[i + 3]}`);
    }
    srcPixels.sort();
    outPixels.sort();
    assert.deepEqual(outPixels, srcPixels, `row ${y} pixels must be conserved`);
  }

  // Clamping extreme sliceHeight / shiftMax does not throw and preserves length
  const clamped = applySliceShift(src, width, height, { sliceHeight: 999, shiftMax: 500, seed: 12 });
  assert.equal(clamped.length, src.length);
});

test('applyRgbSplit shifts R forward, B backward, preserves G and A, and clamps at 64', () => {
  const width = 10;
  const height = 2;
  const src = makeTestImage(width, height);
  const snap = new Uint8ClampedArray(src);

  const identity = applyRgbSplit(src, width, height, 0);
  assert.notEqual(identity, src);
  assert.deepEqual(identity, src);
  assert.deepEqual(applyRgbSplit(src, width, height, -5), src);

  const split = 3;
  const out = applyRgbSplit(src, width, height, split);
  assert.deepEqual(src, snap);

  for (let y = 0; y < height; y++) {
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x++) {
      const i = rowOff + x * 4;
      const rx = (x + split) % width;
      const bx = (x - split + width) % width;
      assert.equal(out[i], src[rowOff + rx * 4], 'red channel mismatch');
      assert.equal(out[i + 1], src[i + 1], 'green channel must remain unchanged');
      assert.equal(out[i + 2], src[rowOff + bx * 4 + 2], 'blue channel mismatch');
      assert.equal(out[i + 3], src[i + 3], 'alpha channel must remain unchanged');
    }
  }

  // Clamping at 64: width = 80 ensures x - 64 + 80 >= 0
  const wide = makeTestImage(80, 1);
  const overMax = applyRgbSplit(wide, 80, 1, 150);
  const atMax = applyRgbSplit(wide, 80, 1, 64);
  assert.deepEqual(overMax, atMax);
});

test('applyScanlines darkens every 3rd row only, preserves alpha, and clamps intensity', () => {
  const width = 4;
  const height = 7;
  const src = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < src.length; i += 4) {
    src[i] = 100;
    src[i + 1] = 200;
    src[i + 2] = 50;
    src[i + 3] = 231;
  }

  assert.deepEqual(applyScanlines(src, width, height, 0), src);
  assert.deepEqual(applyScanlines(src, width, height, -20), src);

  const half = applyScanlines(src, width, height, 50);
  for (let y = 0; y < height; y++) {
    const i = y * width * 4;
    if (y % 3 === 0) {
      assert.equal(half[i], 50);
      assert.equal(half[i + 1], 100);
      assert.equal(half[i + 2], 25);
    } else {
      assert.equal(half[i], 100);
      assert.equal(half[i + 1], 200);
      assert.equal(half[i + 2], 50);
    }
    assert.equal(half[i + 3], 231);
  }

  // Intensity > 100 clamps to 100 (RGB -> 0 on y % 3 === 0)
  const full = applyScanlines(src, width, height, 180);
  assert.equal(full[0], 0);
  assert.equal(full[1], 0);
  assert.equal(full[2], 0);
  assert.equal(full[3], 231);
  assert.equal(full[width * 4], 100);
});

test('applyPixelSort sorts luminance spans across rows and columns while preserving barriers and alpha', () => {
  // Single row of 6 pixels: [barrier low=10, 180, 90, 140, barrier high=250, 120]
  const rowVals = [
    [10, 10, 10, 101],
    [180, 180, 180, 102],
    [90, 90, 90, 103],
    [140, 140, 140, 104],
    [250, 250, 250, 105],
    [120, 120, 120, 106],
  ];
  const rowBuf = new Uint8ClampedArray(rowVals.flat());
  const rowSnap = new Uint8ClampedArray(rowBuf);

  const sortedRow = applyPixelSort(rowBuf, 6, 1, {
    thresholdLow: 50,
    thresholdHigh: 220,
    direction: 'row',
  });
  assert.deepEqual(rowBuf, rowSnap);

  const expectedRow = [
    [10, 10, 10, 101],
    [90, 90, 90, 103],
    [140, 140, 140, 104],
    [180, 180, 180, 102],
    [250, 250, 250, 105],
    [120, 120, 120, 106],
  ];
  assert.deepEqual(Array.from(sortedRow), expectedRow.flat());

  // Column sorting on 1x6 image with same values
  const sortedCol = applyPixelSort(rowBuf, 1, 6, {
    thresholdLow: 50,
    thresholdHigh: 220,
    direction: 'column',
  });
  assert.deepEqual(Array.from(sortedCol), expectedRow.flat());

  // Edge case: thresholdHigh <= thresholdLow clamps high to low + 1; no pixel in [200, 201] -> unchanged
  const clamped = applyPixelSort(rowBuf, 6, 1, {
    thresholdLow: 200,
    thresholdHigh: 100,
  });
  assert.deepEqual(clamped, rowBuf);
});

test('applyBitplaneSlice applies exact bit masks/inversions across all, r, g, b, and luminance channels', () => {
  // Single pixel: R=0b11010110 (214), G=0b01101001 (105), B=0b10101010 (170), A=240
  const src = new Uint8ClampedArray([0b11010110, 0b01101001, 0b10101010, 240]);
  const snap = new Uint8ClampedArray(src);

  // Default keepBits=[7,6,5] (0b11100000 = 224), invertBits=[]
  const defOut = applyBitplaneSlice(src, 1, 1);
  assert.deepEqual(src, snap);
  assert.deepEqual(Array.from(defOut), [0b11000000, 0b01100000, 0b10100000, 240]);

  // All channels with keepBits=[7,6,5], invertBits=[7] (0b10000000)
  const invOut = applyBitplaneSlice(src, 1, 1, {
    keepBits: [7, 6, 5, -1, 8, 2.5, 'bad'], // invalid entries ignored
    invertBits: [7, 99],
    channel: 'all',
  });
  assert.deepEqual(Array.from(invOut), [0b01000000, 0b11100000, 0b00100000, 240]);

  // Single-channel isolation ('R' case-insensitive)
  const rOnly = applyBitplaneSlice(src, 1, 1, { keepBits: [7], invertBits: [], channel: 'R' });
  assert.deepEqual(Array.from(rOnly), [0b10000000, src[1], src[2], 240]);

  const gOnly = applyBitplaneSlice(src, 1, 1, { keepBits: [], invertBits: [7], channel: 'g' });
  assert.deepEqual(Array.from(gOnly), [src[0], 128, src[2], 240]);

  const bOnly = applyBitplaneSlice(src, 1, 1, { keepBits: [0, 1, 2, 3, 4, 5, 6, 7], invertBits: [0], channel: 'b' });
  assert.deepEqual(Array.from(bOnly), [src[0], src[1], src[2] ^ 1, 240]);

  // Luminance channel writes masked/inverted rounded luminance to R, G, B and preserves A
  const lumVal = Math.round(luminance(src[0], src[1], src[2]));
  const expectedLum = (lumVal & 0b11100000) ^ 0b10000000;
  const lumOut = applyBitplaneSlice(src, 1, 1, {
    keepBits: [7, 6, 5],
    invertBits: [7],
    channel: 'luminance',
  });
  assert.deepEqual(Array.from(lumOut), [expectedLum, expectedLum, expectedLum, 240]);
});

test('applySierpinskiXor evaluates xor, and, or, xor_and formulas with blend and scale clamping', () => {
  const width = 4;
  const height = 4;
  const src = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < src.length; i += 4) {
    src[i] = 100;
    src[i + 1] = 150;
    src[i + 2] = 200;
    src[i + 3] = 222;
  }

  // blend = 0 is exact identity
  const blendZero = applySierpinskiXor(src, width, height, { formula: 'xor', scale: 1, blend: 0 });
  assert.deepEqual(blendZero, src);

  // Check pixel (x=3, y=2) at scale=1, blend=1 for every formula
  const idx = (2 * width + 3) * 4;
  const cases = [
    ['xor', (3 ^ 2) & 255],
    ['and', (3 & 2) & 255],
    ['or', (3 | 2) & 255],
    ['xor_and', ((3 ^ 2) & (3 + 2)) & 255],
    ['unknown_fallback', (3 ^ 2) & 255],
  ];

  for (const [formula, pat] of cases) {
    const out = applySierpinskiXor(src, width, height, { formula, scale: 1.0, blend: 1.0 });
    assert.equal(out[idx], 100 ^ pat, `formula=${formula} R`);
    assert.equal(out[idx + 1], 150 ^ pat, `formula=${formula} G`);
    assert.equal(out[idx + 2], 200 ^ pat, `formula=${formula} B`);
    assert.equal(out[idx + 3], 222, `formula=${formula} A`);
  }

  // Fractional blend check at (x=3, y=2), pat=1, blend=0.5
  const half = applySierpinskiXor(src, width, height, { formula: 'xor', scale: 1.0, blend: 0.5 });
  assert.equal(half[idx], Math.round(0.5 * 100 + 0.5 * (100 ^ 1)));

  // Scale clamped to [0.1, 8.0] and blend clamped to [0.0, 1.0]
  assert.deepEqual(
    applySierpinskiXor(src, width, height, { scale: 99, blend: 5 }),
    applySierpinskiXor(src, width, height, { scale: 8.0, blend: 1.0 })
  );
  assert.deepEqual(
    applySierpinskiXor(src, width, height, { scale: 0.001, blend: -2 }),
    applySierpinskiXor(src, width, height, { scale: 0.1, blend: 0.0 })
  );
});

test('findJpegSosOffset locates entropy scan start and rejects malformed inputs', () => {
  const scanPayload = new Uint8Array(64).fill(0x42);
  const jpeg = buildSyntheticJpeg(scanPayload);

  // Header length: 2 (SOI) + 18 (APP0) + 8 (DQT) + 10 (SOS) = 38
  assert.equal(findJpegSosOffset(jpeg), 38);
  assert.equal(jpeg[38], 0x42);

  // Fill bytes (0xFF 0xFF) and standalone markers (RST0 = 0xD0, TEM = 0x01) are skipped
  const withStandalone = buildSyntheticJpeg(scanPayload, {
    extraMarkers: [[0xff, 0xff, 0xd0], [0xff, 0x01]],
  });
  assert.equal(findJpegSosOffset(withStandalone), 38 + 5);

  // Invalid / edge cases
  assert.equal(findJpegSosOffset(null), -1);
  assert.equal(findJpegSosOffset(undefined), -1);
  assert.equal(findJpegSosOffset(new Uint8Array(10)), -1);
  assert.equal(findJpegSosOffset(new Uint8Array(32).fill(0x00)), -1);

  // Valid SOI but no SOS marker
  const noSos = new Uint8Array(32);
  noSos[0] = 0xff;
  noSos[1] = 0xd8;
  noSos[2] = 0xff;
  noSos[3] = 0xe0;
  noSos[4] = 0x00;
  noSos[5] = 0x10;
  assert.equal(findJpegSosOffset(noSos), -1);

  // Invalid segment length < 2 aborts safely
  const badSeg = new Uint8Array(32);
  badSeg[0] = 0xff;
  badSeg[1] = 0xd8;
  badSeg[2] = 0xff;
  badSeg[3] = 0xe0;
  badSeg[4] = 0x00;
  badSeg[5] = 0x01; // segLen = 1 (< 2)
  assert.equal(findJpegSosOffset(badSeg), -1);
});

test('corruptJpegBytes mutates scan entropy safely, preserves headers/EOI, and handles edge cases', () => {
  const scanPayload = new Uint8Array(400);
  for (let i = 0; i < scanPayload.length; i++) {
    scanPayload[i] = (i * 37 + 11) % 250; // strictly < 0xFF
  }
  // Insert a stuffed marker pair inside scan to verify adjacency guard
  scanPayload[100] = 0xff;
  scanPayload[101] = 0x00;

  const jpeg = buildSyntheticJpeg(scanPayload);
  const originalSnap = new Uint8Array(jpeg);

  const resA = corruptJpegBytes(jpeg, { intensity: 50, seed: 123 });
  const resB = corruptJpegBytes(jpeg, { intensity: 50, seed: 123 });
  const resC = corruptJpegBytes(jpeg, { intensity: 50, seed: 124 });

  assert.deepEqual(jpeg, originalSnap, 'input JPEG buffer must not be mutated');
  assert.equal(resA.headerPreserved, true);
  assert.equal(resA.scanStart, 38);
  assert.equal(resA.scanEnd, jpeg.length - 2);
  assert.ok(resA.mutatedCount >= 1);
  assert.deepEqual(resA.bytes, resB.bytes);
  assert.notDeepEqual(resA.bytes, resC.bytes);

  // Header bytes and EOI are untouched
  assert.deepEqual(resA.bytes.slice(0, resA.scanStart), jpeg.slice(0, resA.scanStart));
  assert.equal(resA.bytes[resA.scanEnd], 0xff);
  assert.equal(resA.bytes[resA.scanEnd + 1], 0xd9);

  // Count actual changed bytes and verify no 0xFF introduced and stuffed marker neighbors untouched
  let actualDiffs = 0;
  for (let i = resA.scanStart; i < resA.scanEnd; i++) {
    if (resA.bytes[i] !== jpeg[i]) {
      actualDiffs++;
      assert.notEqual(resA.bytes[i], 0xff, 'mutated byte must never become 0xFF');
      assert.notEqual(jpeg[i], 0xff);
      assert.notEqual(jpeg[i - 1], 0xff);
      assert.notEqual(jpeg[i + 1], 0xff);
    }
  }
  assert.equal(actualDiffs, resA.mutatedCount);
  assert.equal(resA.bytes[resA.scanStart + 99], jpeg[resA.scanStart + 99]);
  assert.equal(resA.bytes[resA.scanStart + 100], 0xff);
  assert.equal(resA.bytes[resA.scanStart + 101], 0x00);

  // Edge case: non-JPEG bytes
  const nonJpeg = new Uint8Array([1, 2, 3, 4, 5]);
  const badRes = corruptJpegBytes(nonJpeg);
  assert.equal(badRes.scanStart, -1);
  assert.equal(badRes.mutatedCount, 0);
  assert.equal(badRes.headerPreserved, true);
  assert.deepEqual(badRes.bytes, nonJpeg);

  // Edge case: scan span <= 8
  const tinyJpeg = buildSyntheticJpeg(new Uint8Array([1, 2, 3, 4, 5, 6]));
  const tinyRes = corruptJpegBytes(tinyJpeg);
  assert.equal(tinyRes.mutatedCount, 0);
  assert.equal(tinyRes.headerPreserved, true);

  // Edge case: scan filled with 0xFF has no safe mutable positions
  const allFfJpeg = buildSyntheticJpeg(new Uint8Array(64).fill(0xff));
  const allFfRes = corruptJpegBytes(allFfJpeg, { intensity: 100, seed: 7 });
  assert.equal(allFfRes.mutatedCount, 0);
  assert.equal(allFfRes.headerPreserved, true);
});

test('estimateMotionVectors detects zero motion on identical frames and exact displacement on shifted frames', () => {
  const width = 48;
  const height = 48;
  const ref = new Uint8ClampedArray(width * height * 4);

  // High-contrast non-periodic spatial pattern so motion vectors are uniquely identifiable
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      ref[i] = Math.round(((x * x + y * 3) % 256));
      ref[i + 1] = Math.round(((y * y + x * 7) % 256));
      ref[i + 2] = Math.round((((x + 11) * (y + 5)) % 256));
      ref[i + 3] = 255;
    }
  }

  // Identical frames -> 0 magnitude, 0 SAD everywhere
  const staticMv = estimateMotionVectors(ref, ref, width, height, { blockSize: 16, searchRange: 6 });
  assert.equal(staticMv.width, width);
  assert.equal(staticMv.height, height);
  assert.equal(staticMv.blockSize, 16);
  assert.equal(staticMv.totalBlocks, 9);
  assert.equal(staticMv.averageMagnitude, 0);
  for (const v of staticMv.vectors) {
    assert.equal(v.dx, 0);
    assert.equal(v.dy, 0);
    assert.equal(v.sad, 0);
  }

  // Create target where tgt(x, y) = ref(x + 4, y - 2) for interior blocks
  const shiftX = 4;
  const shiftY = -2;
  const tgt = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const sx = Math.max(0, Math.min(width - 1, x + shiftX));
      const sy = Math.max(0, Math.min(height - 1, y + shiftY));
      const dst = (y * width + x) * 4;
      const src = (sy * width + sx) * 4;
      tgt[dst] = ref[src];
      tgt[dst + 1] = ref[src + 1];
      tgt[dst + 2] = ref[src + 2];
      tgt[dst + 3] = 255;
    }
  }

  const shiftedMv = estimateMotionVectors(ref, tgt, width, height, { blockSize: 16, searchRange: 6 });
  const centerBlock = shiftedMv.vectors.find((v) => v.mbX === 16 && v.mbY === 16);
  assert.ok(centerBlock);
  assert.equal(centerBlock.dx, shiftX);
  assert.equal(centerBlock.dy, shiftY);
  assert.equal(centerBlock.sad, 0);
  assert.ok(shiftedMv.averageMagnitude > 0);

  // Edge cases: blockSize clamping and 0x0 image
  const clampedMv = estimateMotionVectors(ref, ref, width, height, { blockSize: 2, searchRange: 100 });
  assert.equal(clampedMv.blockSize, 8);
  assert.equal(clampedMv.totalBlocks, 36);

  const emptyMv = estimateMotionVectors(new Uint8ClampedArray(0), new Uint8ClampedArray(0), 0, 0);
  assert.equal(emptyMv.totalBlocks, 0);
  assert.equal(emptyMv.averageMagnitude, 0);
  assert.deepEqual(emptyMv.vectors, []);
});

test('applyPipeline composes stages in exact order and runs all GLITCH_PRESETS deterministically', () => {
  const width = 32;
  const height = 24;
  const src = makeTestImage(width, height);
  const snap = new Uint8ClampedArray(src);

  // Empty params -> exact non-mutating copy
  const passThrough = applyPipeline(src, width, height, {});
  assert.notEqual(passThrough, src);
  assert.deepEqual(passThrough, src);

  // Full multi-stage composition matches exact manual pipeline order
  const params = {
    pixelSort: true,
    pixelSortLow: 40,
    pixelSortHigh: 210,
    pixelSortDir: 'row',
    sliceHeight: 6,
    shiftMax: 10,
    seed: 2026,
    rgbSplit: 4,
    bitplaneEnabled: true,
    keepBits: [7, 6, 5, 4],
    invertBits: [6],
    bitplaneChannel: 'all',
    sierpinskiEnabled: true,
    sierpinskiFormula: 'xor_and',
    sierpinskiScale: 1.5,
    sierpinskiBlend: 0.4,
    scanIntensity: 35,
  };

  let expected = applyPixelSort(src, width, height, {
    thresholdLow: params.pixelSortLow,
    thresholdHigh: params.pixelSortHigh,
    direction: params.pixelSortDir,
  });
  expected = applySliceShift(expected, width, height, {
    sliceHeight: params.sliceHeight,
    shiftMax: params.shiftMax,
    seed: params.seed,
  });
  expected = applyRgbSplit(expected, width, height, params.rgbSplit);
  expected = applyBitplaneSlice(expected, width, height, {
    keepBits: params.keepBits,
    invertBits: params.invertBits,
    channel: params.bitplaneChannel,
  });
  expected = applySierpinskiXor(expected, width, height, {
    formula: params.sierpinskiFormula,
    scale: params.sierpinskiScale,
    blend: params.sierpinskiBlend,
  });
  expected = applyScanlines(expected, width, height, params.scanIntensity);

  const actual = applyPipeline(src, width, height, params);
  assert.deepEqual(src, snap);
  assert.deepEqual(actual, expected);

  // Every built-in preset executes deterministically and preserves buffer length
  for (const preset of GLITCH_PRESETS) {
    const a = applyPipeline(src, width, height, { ...preset, seed: 777 });
    const b = applyPipeline(src, width, height, { ...preset, seed: 777 });
    assert.equal(a.length, src.length, `preset ${preset.id} length`);
    assert.deepEqual(a, b, `preset ${preset.id} determinism`);
  }
});

test('serializePreset and parsePresetJson clamp values, deduplicate bits, round-trip, and reject invalid inputs', () => {
  // Defaults
  const def = parsePresetJson(serializePreset());
  assert.equal(def.schema, `datamosh-glitch-studio/preset@${DATAMOSH_VERSION}`);
  assert.equal(def.name, 'Custom Datamosh Preset');
  assert.equal(def.sliceHeight, 18);
  assert.equal(def.shiftMax, 0);
  assert.equal(def.rgbSplit, 0);
  assert.equal(def.scanIntensity, 0);
  assert.equal(def.fps, 12);
  assert.equal(def.pixelSort, false);
  assert.equal(def.pixelSortLow, 50);
  assert.equal(def.pixelSortHigh, 220);
  assert.equal(def.pixelSortDir, 'row');
  assert.equal(def.jpegBend, false);
  assert.equal(def.jpegIntensity, 18);
  assert.equal(def.bitplaneEnabled, false);
  assert.deepEqual(def.keepBits, [7, 6, 5]);
  assert.deepEqual(def.invertBits, []);
  assert.equal(def.bitplaneChannel, 'all');
  assert.equal(def.sierpinskiEnabled, false);
  assert.equal(def.sierpinskiFormula, 'xor');
  assert.equal(def.sierpinskiScale, 1);
  assert.equal(def.sierpinskiBlend, 0.5);

  // Clamping, truncation, deduplication, fallback enums, and pixelSortHigh adjustment
  const messy = {
    name: 'A'.repeat(100),
    sliceHeight: 999,
    shiftMax: -50,
    rgbSplit: 120,
    scanIntensity: 150,
    fps: 90,
    pixelSort: 1,
    pixelSortLow: 250,
    pixelSortHigh: 100,
    pixelSortDir: 'column',
    jpegBend: 'yes',
    jpegIntensity: 0,
    bitplaneEnabled: true,
    keepBits: [2, 7, 2, -1, 8, 5, 3.2, '6'],
    invertBits: [0, 7, 0, 99],
    bitplaneChannel: 'invalid-channel',
    sierpinskiEnabled: true,
    sierpinskiFormula: 'bad-formula',
    sierpinskiScale: 42,
    sierpinskiBlend: -0.5,
  };

  const json = serializePreset(messy);
  const parsed = parsePresetJson(json);
  assert.equal(parsed.name.length, 64);
  assert.equal(parsed.sliceHeight, 128);
  assert.equal(parsed.shiftMax, 0);
  assert.equal(parsed.rgbSplit, 64);
  assert.equal(parsed.scanIntensity, 100);
  assert.equal(parsed.fps, 30);
  assert.equal(parsed.pixelSort, true);
  assert.equal(parsed.pixelSortLow, 250);
  assert.equal(parsed.pixelSortHigh, 255); // min(255, 250 + 10)
  assert.equal(parsed.pixelSortDir, 'column');
  assert.equal(parsed.jpegBend, true);
  assert.equal(parsed.jpegIntensity, 1);
  assert.deepEqual(parsed.keepBits, [7, 6, 5, 2]);
  assert.deepEqual(parsed.invertBits, [7, 0]);
  assert.equal(parsed.bitplaneChannel, 'all');
  assert.equal(parsed.sierpinskiFormula, 'xor');
  assert.equal(parsed.sierpinskiScale, 8);
  assert.equal(parsed.sierpinskiBlend, 0);

  // Round-trip idempotency and plain-object acceptance
  assert.deepEqual(parsePresetJson(parsed), parsed);
  assert.deepEqual(parsePresetJson(serializePreset(parsed)), parsed);

  // Valid non-default enum values preserved
  const validEnums = parsePresetJson({
    bitplaneChannel: 'luminance',
    sierpinskiFormula: 'xor_and',
    pixelSortLow: 100,
    pixelSortHigh: 100,
  });
  assert.equal(validEnums.bitplaneChannel, 'luminance');
  assert.equal(validEnums.sierpinskiFormula, 'xor_and');
  assert.equal(validEnums.pixelSortHigh, 110);

  // Error handling
  assert.throws(() => parsePresetJson('{invalid json'), { message: 'Invalid JSON preset file' });
  assert.throws(() => parsePresetJson('null'), { message: 'Preset JSON must be an object' });
  assert.throws(() => parsePresetJson('[]'), { message: 'Preset JSON must be an object' });
  assert.throws(() => parsePresetJson('"hello"'), { message: 'Preset JSON must be an object' });
  assert.throws(() => parsePresetJson('42'), { message: 'Preset JSON must be an object' });
  assert.throws(() => parsePresetJson(null), { message: 'Preset JSON must be an object' });
  assert.throws(() => parsePresetJson([1, 2, 3]), { message: 'Preset JSON must be an object' });
});

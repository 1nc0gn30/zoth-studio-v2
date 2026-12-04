import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COIN_ENGINE_VERSION,
  computeMintCost,
  formatUSD,
  buildSpecSheet,
  serializeDesign,
  hydrateDesign,
  toNonNegative,
  clampPositive,
} from '../src/utils/badge3dCoinEngine.js';

// Computed "by hand" gold coin: 2.57 cm3 x 19.32 g/cm3 = 49.6524 g
// troy oz = 49.6524 / 31.1034768 = 1.596...  Rounding: 1.5965 oz t.
const TROY_OZ = 1.5965;

test('badge3dCoinEngine version is 1.0.0', () => {
  assert.equal(COIN_ENGINE_VERSION, '1.0.0');
});

test('computeMintCost yields exact intrinsic value from troy oz and spot', () => {
  const r = computeMintCost({ troyOz: TROY_OZ, spotPerOzt: 2600 });
  // 1.5965 x 2600 = 4150.90
  assert.equal(r.valid, true);
  assert.equal(Math.round(r.intrinsicPerUnit * 100) / 100, 4150.90);
  assert.equal(Math.round(r.unitCost * 100) / 100, 4150.90);
  assert.equal(r.quantity, 1);
  assert.equal(Math.round(r.batchMintCost * 100) / 100, 0);
});

test('computeMintCost folds in per-unit surcharge', () => {
  const r = computeMintCost({ troyOz: 1, spotPerOzt: 1000, surchargePerUnit: 25 });
  assert.equal(r.unitCost, 1025);
  assert.equal(r.batchMintCost, 25);
  assert.equal(r.batchTotalExMarkup, 1025);
});

test('computeMintCost scales linearly with quantity', () => {
  const r = computeMintCost({ troyOz: 1, spotPerOzt: 1000, surchargePerUnit: 5, quantity: 100 });
  assert.equal(r.batchMintCost, 500);
  assert.equal(r.batchTotalExMarkup, 100500);
  assert.equal(r.perUnitFinal, 1005);
  assert.equal(r.quantity, 100);
});

test('computeMintCost applies additive markup on the batch list total', () => {
  const r = computeMintCost({ troyOz: 1, spotPerOzt: 1000, surchargePerUnit: 0, quantity: 10, markupPct: 20 });
  assert.equal(r.batchTotalExMarkup, 10000);
  assert.equal(r.markdownAmt, 2000);
  assert.equal(r.batchListTotal, 12000);
  assert.equal(r.perUnitFinal, 1200);
});

test('computeMintCost rejects NaN/lossy inputs and reports errors', () => {
  const bad = computeMintCost({ troyOz: undefined, spotPerOzt: 'nope', surchargePerUnit: -5 });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.length >= 1);
  // Negative surcharge is clamped to 0, not echoed.
  assert.equal(bad.surchargePerUnit, 0);
  // Zero mass is finite (valid), yet surcharge still clamped negative->0.
  const ok = computeMintCost({ troyOz: 0, spotPerOzt: 1000, surchargePerUnit: -5 });
  assert.equal(ok.valid, true);
  assert.equal(ok.surchargePerUnit, 0);
  assert.equal(ok.intrinsicPerUnit, 0);
});

test('quantity is floored to a positive integer', () => {
  assert.equal(computeMintCost({ troyOz: 1, spotPerOzt: 1000, quantity: 0 }).quantity, 1);
  assert.equal(computeMintCost({ troyOz: 1, spotPerOzt: 1000, quantity: -3 }).quantity, 1);
  assert.equal(computeMintCost({ troyOz: 1, spotPerOzt: 1000, quantity: 12 }).quantity, 12);
});

test('formatUSD rounds to cents and never emits NaN', () => {
  assert.equal(formatUSD(4150.905), '$4,150.91');
  assert.equal(formatUSD(0), '$0.00');
  assert.equal(formatUSD(NaN), '$0.00');
  assert.equal(formatUSD('garbage'), '$0.00');
});

test('buildSpecSheet returns a deterministic multi-line spec', () => {
  const s1 = buildSpecSheet({
    shape: 'octagon', radius: 22, thickness: 4.0, serrations: 120,
    materialName: '999 Fine Bullion Silver', density: 10.49,
    volumeCm3: 3.1, massGrams: 32.5, troyOz: 1.0449,
    spotPerOzt: 30, surchargePerUnit: 8, quantity: 50, markupPct: 15,
  });
  const s2 = buildSpecSheet({
    shape: 'octagon', radius: 22, thickness: 4.0, serrations: 120,
    materialName: '999 Fine Bullion Silver', density: 10.49,
    volumeCm3: 3.1, massGrams: 32.5, troyOz: 1.0449,
    spotPerOzt: 30, surchargePerUnit: 8, quantity: 50, markupPct: 15,
  });
  assert.equal(s1, s2, 'spec must be deterministic (stable across calls)');
  assert.ok(s1.includes('ZOTH BADGE3D COIN — DESIGN SPEC'));
  assert.ok(s1.includes('octagon'));
  assert.ok(s1.includes('50'));
  assert.ok(s1.includes('$'));
});

test('serializeDesign / hydrateDesign round-trip an exact design and scrub unknowns', () => {
  const serialized = serializeDesign({
    materialKey: 'silver', crestKey: 'cipher', shape: 'hexagon',
    radius: 21, thickness: 4.5, serrations: 60,
    obverseText: 'LIBERTAS', reverseText: '2026', bumpScale: 0.2,
  });
  assert.equal(serialized.materialKey, 'silver');
  assert.equal(serialized.shape, 'hexagon');
  assert.equal(serialized.serrations, 60);

  // hydrateDesign of stored JSON (with a rogue key) must drop the rogue key.
  const stored = { ...serialized, evilExtra: 'DROP_ME', radius: '30' };
  const restored = hydrateDesign(JSON.parse(JSON.stringify(stored)));
  assert.equal(restored.radius, 30);
  assert.equal(restored.evilExtra, undefined);
  assert.equal(restored.objectID_UNSAFE, undefined);
});

test('hydrateDesign falls back safely on null or garbage input', () => {
  const fb = { materialKey: 'gold', radius: 16 };
  const fromNull = hydrateDesign(null, fb);
  assert.equal(fromNull.materialKey, 'gold');
  assert.equal(fromNull.radius, 16);
  const fromGarbage = hydrateDesign('garbage', fb);
  assert.equal(fromGarbage.materialKey, 'gold');
});

test('numeric guards clamp non-finite values to safe fallbacks', () => {
  assert.equal(toNonNegative('12.5', 0), 12.5);
  assert.equal(toNonNegative(Infinity, 7), 7);
  assert.equal(clampPositive(-3, 9), 9);
  assert.equal(clampPositive(3, 9), 3);
});

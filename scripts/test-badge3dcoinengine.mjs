import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  COIN_ENGINE_VERSION,
  toNonNegative,
  clampPositive,
  computeMintCost,
  formatUSD,
  buildSpecSheet,
  serializeDesign,
  hydrateDesign,
} from '../src/utils/badge3dCoinEngine.js';

describe('COIN_ENGINE_VERSION', () => {
  it('exports a semantic version string', () => {
    assert.equal(COIN_ENGINE_VERSION, '1.0.0');
    assert.match(COIN_ENGINE_VERSION, /^\d+\.\d+\.\d+$/);
  });
});

describe('toNonNegative', () => {
  it('returns finite non-negative numbers including zero and numeric strings', () => {
    assert.equal(toNonNegative(0, 99), 0);
    assert.equal(toNonNegative(42.5, 99), 42.5);
    assert.equal(toNonNegative('18.75', 99), 18.75);
    assert.equal(toNonNegative(null, 99), 0);
    assert.equal(toNonNegative('', 99), 0);
    assert.equal(toNonNegative(false, 99), 0);
    assert.equal(toNonNegative(true, 99), 1);
  });

  it('returns fallback for negative, NaN, infinite, and non-numeric values', () => {
    assert.equal(toNonNegative(-0.0001, 5), 5);
    assert.equal(toNonNegative(-100, 0), 0);
    assert.equal(toNonNegative(NaN, 12), 12);
    assert.equal(toNonNegative(undefined, 12), 12);
    assert.equal(toNonNegative('abc', 12), 12);
    assert.equal(toNonNegative(Infinity, 12), 12);
    assert.equal(toNonNegative(-Infinity, 12), 12);
    assert.equal(toNonNegative({}, 12), 12);
    assert.ok(Number.isNaN(toNonNegative(-1, NaN)));
  });
});

describe('clampPositive', () => {
  it('enforces default min = 0', () => {
    assert.equal(clampPositive(0, 10), 0);
    assert.equal(clampPositive(25.5, 10), 25.5);
    assert.equal(clampPositive(-1, 10), 10);
    assert.equal(clampPositive(NaN, 10), 10);
    assert.equal(clampPositive(Infinity, 10), 10);
  });

  it('enforces custom inclusive minimum bounds', () => {
    assert.equal(clampPositive(5, 99, 5), 5);
    assert.equal(clampPositive(5.01, 99, 5), 5.01);
    assert.equal(clampPositive(4.99, 99, 5), 99);
    assert.equal(clampPositive('10', 99, 5), 10);
    assert.equal(clampPositive(-5, 0, -10), -5);
    assert.equal(clampPositive(-11, 0, -10), 0);
    assert.equal(clampPositive(-Infinity, 7, -10), 7);
  });
});

describe('computeMintCost', () => {
  it('returns valid zeroed economics with default arguments', () => {
    const res = computeMintCost();
    assert.deepEqual(res, {
      intrinsicPerUnit: 0,
      surchargePerUnit: 0,
      unitCost: 0,
      batchMintCost: 0,
      batchTotalExMarkup: 0,
      markdownAmt: 0,
      batchListTotal: 0,
      perUnitFinal: 0,
      quantity: 1,
      spotPerOzt: 0,
      valid: true,
      errors: [],
    });
  });

  it('computes exact intrinsic, batch, and markup economics', () => {
    const res = computeMintCost({
      troyOz: 1.5,
      spotPerOzt: 2000,
      surchargePerUnit: 50,
      quantity: 10,
      markupPct: 20,
    });

    assert.equal(res.valid, true);
    assert.deepEqual(res.errors, []);
    assert.equal(res.intrinsicPerUnit, 3000);
    assert.equal(res.surchargePerUnit, 50);
    assert.equal(res.unitCost, 3050);
    assert.equal(res.batchMintCost, 500);
    assert.equal(res.batchTotalExMarkup, 30500);
    assert.equal(res.markdownAmt, 6100);
    assert.equal(res.batchListTotal, 36600);
    assert.equal(res.perUnitFinal, 3660);
    assert.equal(res.quantity, 10);
    assert.equal(res.spotPerOzt, 2000);
  });

  it('zeroes returned spotPerOzt when intrinsic metal value is zero', () => {
    const res = computeMintCost({
      troyOz: 0,
      spotPerOzt: 2400,
      surchargePerUnit: 25,
      quantity: 4,
    });
    assert.equal(res.valid, true);
    assert.equal(res.intrinsicPerUnit, 0);
    assert.equal(res.spotPerOzt, 0);
    assert.equal(res.unitCost, 25);
    assert.equal(res.batchMintCost, 100);
    assert.equal(res.batchTotalExMarkup, 100);
    assert.equal(res.perUnitFinal, 25);
  });

  it('clamps and rounds quantity, negative surcharge, and negative markup', () => {
    const res = computeMintCost({
      troyOz: 1,
      spotPerOzt: 100,
      surchargePerUnit: -15,
      quantity: 2.6,
      markupPct: -50,
    });
    assert.equal(res.valid, true);
    assert.equal(res.surchargePerUnit, 0);
    assert.equal(res.quantity, 3);
    assert.equal(res.markdownAmt, 0);
    assert.equal(res.batchListTotal, 300);
    assert.equal(res.perUnitFinal, 100);

    const zeroQty = computeMintCost({ troyOz: 1, spotPerOzt: 100, quantity: 0 });
    assert.equal(zeroQty.quantity, 1);

    const negQty = computeMintCost({ troyOz: 1, spotPerOzt: 100, quantity: -10 });
    assert.equal(negQty.quantity, 1);

    const nanQty = computeMintCost({ troyOz: 1, spotPerOzt: 100, quantity: 'abc' });
    assert.equal(nanQty.quantity, 1);
  });

  it('reports validation errors for invalid troyOz, spotPerOzt, and out-of-range surcharge', () => {
    const invalidAll = computeMintCost({
      troyOz: -1,
      spotPerOzt: Infinity,
      surchargePerUnit: 1_000_001,
    });
    assert.equal(invalidAll.valid, false);
    assert.deepEqual(invalidAll.errors, [
      'troyOz must be a finite number',
      'spotPerOzt must be a finite number',
      'surchargePerUnit out of range',
    ]);
    assert.ok(Number.isNaN(invalidAll.intrinsicPerUnit));

    const boundarySurcharge = computeMintCost({
      troyOz: 1,
      spotPerOzt: 10,
      surchargePerUnit: 1e6,
    });
    assert.equal(boundarySurcharge.valid, true);
    assert.deepEqual(boundarySurcharge.errors, []);
    assert.equal(boundarySurcharge.unitCost, 1_000_010);
  });

  it('is strictly deterministic across repeated invocations', () => {
    const input = {
      troyOz: 0.3215,
      spotPerOzt: 2650.75,
      surchargePerUnit: 18.25,
      quantity: 25,
      markupPct: 12.5,
    };
    assert.deepEqual(computeMintCost(input), computeMintCost(input));
  });
});

describe('formatUSD', () => {
  it('formats finite USD amounts rounded to two decimal places', () => {
    assert.equal(formatUSD(0), '$0.00');
    assert.equal(formatUSD(1234.5), '$1,234.50');
    assert.equal(formatUSD(1234.567), '$1,234.57');
    assert.equal(formatUSD(-42.1), '-$42.10');
    assert.equal(formatUSD('99.9'), '$99.90');
  });

  it('never emits scientific notation or NaN for extreme or invalid inputs', () => {
    const huge = formatUSD(1e12);
    assert.equal(huge, '$1,000,000,000,000.00');
    assert.doesNotMatch(huge, /e[+-]?\d+/i);

    const tiny = formatUSD(1e-9);
    assert.equal(tiny, '$0.00');
    assert.doesNotMatch(tiny, /e[+-]?\d+/i);

    assert.equal(formatUSD(NaN), '$0.00');
    assert.equal(formatUSD(Infinity), '$0.00');
    assert.equal(formatUSD(-Infinity), '$0.00');
    assert.equal(formatUSD(undefined), '$0.00');
    assert.equal(formatUSD('not-a-number'), '$0.00');
  });

  it('falls back gracefully when Intl.NumberFormat throws on invalid locale', () => {
    assert.equal(formatUSD(12.345, 'invalid_locale_!!!'), '$12.35');
    assert.equal(formatUSD(0, 'invalid_locale_!!!'), '$0.00');
  });
});

describe('buildSpecSheet', () => {
  it('renders the exact deterministic default template', () => {
    const sheet = buildSpecSheet();
    const expected = [
      'ZOTH BADGE3D COIN — DESIGN SPEC',
      '--------------------------------',
      'Material      : 24K Sovereign Gold (19.32 g/cm3)',
      'Geometry      : circle, R 16mm x 3.2mm',
      'Edge reeding  : 84 teeth',
      'Volume        : 0.000 cm3',
      'Mass          : 0.00 g',
      'Bullion       : 0.0000 oz t',
      '--------------------------------',
      'Intrinsic/unit: $0.00',
      'Surcharge     : $0.00',
      'Unit cost     : $0.00',
      'Batch x1 mint  : $0.00',
      'Batch total   : $0.00',
      'List / unit   : $0.00',
    ].join('\n');

    assert.equal(sheet, expected);
    assert.equal(sheet, buildSpecSheet());
  });

  it('renders custom geometry, material, mass, and batch economics accurately', () => {
    const sheet = buildSpecSheet({
      shape: 'octagon',
      radius: 20,
      thickness: 4,
      serrations: 120,
      materialName: 'Fine Silver .999',
      density: 10.49,
      volumeCm3: 2.9654,
      massGrams: 31.1035,
      troyOz: 1,
      spotPerOzt: 30,
      surchargePerUnit: 10,
      quantity: 5,
      markupPct: 25,
    });

    const expected = [
      'ZOTH BADGE3D COIN — DESIGN SPEC',
      '--------------------------------',
      'Material      : Fine Silver .999 (10.49 g/cm3)',
      'Geometry      : octagon, R 20mm x 4mm',
      'Edge reeding  : 120 teeth',
      'Volume        : 2.965 cm3',
      'Mass          : 31.10 g',
      'Bullion       : 1.0000 oz t',
      '--------------------------------',
      'Intrinsic/unit: $30.00',
      'Surcharge     : $10.00',
      'Unit cost     : $40.00',
      'Batch x5 mint  : $50.00',
      'Batch total   : $200.00',
      'List / unit   : $50.00',
    ].join('\n');

    assert.equal(sheet, expected);
  });
});

describe('serializeDesign', () => {
  it('returns default whitelisted design state when called with no arguments', () => {
    assert.deepEqual(serializeDesign(), {
      materialKey: 'gold',
      crestKey: 'realityBot',
      shape: 'circle',
      radius: 16,
      thickness: 3.2,
      serrations: 84,
      obverseText: '',
      reverseText: '',
      bumpScale: 0.12,
    });
  });

  it('strips unknown keys, sanitizes numeric bounds, and truncates text to 120 chars', () => {
    const longText = 'A'.repeat(150);
    const serialized = serializeDesign({
      materialKey: 'silver',
      crestKey: 'phoenix',
      shape: 'hex',
      radius: -5,
      thickness: NaN,
      serrations: 42.6,
      obverseText: longText,
      reverseText: 98765,
      bumpScale: Infinity,
      injectedKey: 'should-be-stripped',
      __proto__: { polluted: true },
    });

    assert.deepEqual(serialized, {
      materialKey: 'silver',
      crestKey: 'phoenix',
      shape: 'hex',
      radius: 16,
      thickness: 3.2,
      serrations: 43,
      obverseText: 'A'.repeat(120),
      reverseText: '98765',
      bumpScale: 0.12,
    });
    assert.equal('injectedKey' in serialized, false);
    assert.equal('polluted' in serialized, false);
  });

  it('accepts zero values for numeric dimensions and serrations', () => {
    const serialized = serializeDesign({
      radius: 0,
      thickness: 0,
      serrations: 0,
      bumpScale: 0,
    });
    assert.equal(serialized.radius, 0);
    assert.equal(serialized.thickness, 0);
    assert.equal(serialized.serrations, 0);
    assert.equal(serialized.bumpScale, 0);
  });
});

describe('hydrateDesign', () => {
  it('returns sanitized fallback when raw input is null, undefined, or non-object', () => {
    const fallback = { materialKey: 'platinum', radius: 22, extra: 'ignored' };
    const expected = serializeDesign(fallback);

    assert.deepEqual(hydrateDesign(null, fallback), expected);
    assert.deepEqual(hydrateDesign(undefined, fallback), expected);
    assert.deepEqual(hydrateDesign('corrupt-json', fallback), expected);
    assert.deepEqual(hydrateDesign(42, fallback), expected);
    assert.deepEqual(hydrateDesign(false, fallback), expected);
  });

  it('merges partial raw state over fallback, strips unknown keys, and does not mutate inputs', () => {
    const fallback = Object.freeze({
      materialKey: 'silver',
      radius: 20,
      obverseText: 'FALLBACK',
    });
    const raw = Object.freeze({
      crestKey: 'eagle',
      thickness: 4.5,
      serrations: 99.4,
      unknownProp: 'drop-me',
    });

    const hydrated = hydrateDesign(raw, fallback);
    assert.deepEqual(hydrated, {
      materialKey: 'silver',
      crestKey: 'eagle',
      shape: 'circle',
      radius: 20,
      thickness: 4.5,
      serrations: 99,
      obverseText: 'FALLBACK',
      reverseText: '',
      bumpScale: 0.12,
    });
    assert.equal('unknownProp' in hydrated, false);
  });

  it('sanitizes invalid numeric fields in raw and is idempotent on round-trip', () => {
    const hydrated = hydrateDesign(
      { radius: -10, thickness: 'bad', serrations: -4, bumpScale: NaN },
      { radius: 24, thickness: 5 },
    );
    assert.equal(hydrated.radius, 16);
    assert.equal(hydrated.thickness, 3.2);
    assert.equal(hydrated.serrations, 84);
    assert.equal(hydrated.bumpScale, 0.12);

    const roundTripped = hydrateDesign(serializeDesign(hydrated));
    assert.deepEqual(roundTripped, hydrated);
  });
});

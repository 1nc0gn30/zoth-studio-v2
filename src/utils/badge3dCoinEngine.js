/**
 * badge3dCoinEngine.js — pure, zero-dependency client-side economics for the
 * Badge3D Coin Generator. Converts the exact watertight mesh mass the 3D
 * engine already computes (volumeCm3 x material density) into real mint
 * economics: intrinsic precious-metal value, per-unit machining surcharge,
 * batch mint cost, and a final unit price with optional markup.
 *
 * 100% deterministic: no network, no Date.now, no Math.random. All inputs are
 * explicit so the unit tests (scripts/test-badge3d-coin-engine.mjs) can lock
 * exact money figures.
 */

export const COIN_ENGINE_VERSION = '1.0.0';

/** Clamp helpers — guard against NaN, negative, and non-finite money input. */
export function toNonNegative(x, fallback) {
  const n = Number(x);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function clampPositive(x, fallback, min = 0) {
  const n = Number(x);
  return Number.isFinite(n) && n >= min ? n : fallback;
}

/**
 * Compute intrinsic metal value + mint production economics for a batch.
 *
 * @param {object} opt
 * @param {number} opt.troyOz         exact mass in troy ounces (from mesh stats)
 * @param {number} opt.spotPerOzt     user spot price, USD per troy oz
 * @param {number} opt.surchargePerUnit  fixed machining/mint surcharge per coin (USD)
 * @param {number} opt.quantity       coins in the batch (integer >= 1)
 * @param {number} opt.markupPct      optional add-on margin on total, percent (0..1000)
 * @returns {{intrinsicPerUnit, surchargePerUnit, unitCost, batchMintCost,
 *            batchTotalExMarkup, markdownAmt, batchListTotal, perUnitFinal,
 *            quantity, spotPerOzt, valid, errors: string[]}}
 */
export function computeMintCost({
  troyOz = 0,
  spotPerOzt = 0,
  surchargePerUnit = 0,
  quantity = 1,
  markupPct = 0,
} = {}) {
  const errors = [];

  const oz = toNonNegative(troyOz, NaN);
  const spot = toNonNegative(spotPerOzt, NaN);
  const surcharge = toNonNegative(surchargePerUnit, 0);
  const qty = Math.max(1, Math.round(toNonNegative(quantity, 1)));
  const markup = clampPositive(markupPct, 0);

  if (!Number.isFinite(oz)) errors.push('troyOz must be a finite number');
  if (!Number.isFinite(spot)) errors.push('spotPerOzt must be a finite number');
  if (surcharge > 1e6) errors.push('surchargePerUnit out of range');

  const intrinsicPerUnit = oz * spot;
  const unitCost = intrinsicPerUnit + surcharge;
  const batchMintCost = qty * surcharge;
  const batchTotalExMarkup = qty * unitCost;
  const markupAmt = markup > 0 ? batchTotalExMarkup * (markup / 100) : 0;
  const batchListTotal = batchTotalExMarkup + markupAmt;
  const perUnitFinal = qty > 0 ? batchListTotal / qty : 0;

  return {
    intrinsicPerUnit,
    surchargePerUnit: surcharge,
    unitCost,
    batchMintCost,
    batchTotalExMarkup,
    markdownAmt: markupAmt,
    batchListTotal,
    perUnitFinal,
    quantity: qty,
    spotPerOzt: oz * spot === 0 ? 0 : spot,
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Format a money figure for USD display. Rounds to cents but never emits a
 * bare scientific-notation or NaN string.
 */
export function formatUSD(n, locale = 'en-US') {
  const v = Number(n);
  if (!Number.isFinite(v)) return '$0.00';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(v);
  } catch {
    return `$${v.toFixed(2)}`;
  }
}

/**
 * Build a fixed-template text spec sheet for the current design + economics.
 * Deterministic (no timestamps) so it is stable across renders and copy ops.
 */
export function buildSpecSheet({
  shape = 'circle',
  radius = 16,
  thickness = 3.2,
  serrations = 84,
  materialName = '24K Sovereign Gold',
  density = 19.32,
  volumeCm3 = 0,
  massGrams = 0,
  troyOz = 0,
  spotPerOzt = 0,
  surchargePerUnit = 0,
  quantity = 1,
  markupPct = 0,
} = {}) {
  const eco = computeMintCost({
    troyOz,
    spotPerOzt,
    surchargePerUnit,
    quantity,
    markupPct,
  });
  const lines = [
    'ZOTH BADGE3D COIN — DESIGN SPEC',
    '--------------------------------',
    `Material      : ${materialName} (${density} g/cm3)`,
    `Geometry      : ${shape}, R ${radius}mm x ${thickness}mm`,
    `Edge reeding  : ${serrations} teeth`,
    `Volume        : ${Number(volumeCm3).toFixed(3)} cm3`,
    `Mass          : ${Number(massGrams).toFixed(2)} g`,
    `Bullion       : ${Number(troyOz).toFixed(4)} oz t`,
    '--------------------------------',
    `Intrinsic/unit: ${formatUSD(eco.intrinsicPerUnit)}`,
    `Surcharge     : ${formatUSD(eco.surchargePerUnit)}`,
    `Unit cost     : ${formatUSD(eco.unitCost)}`,
    `Batch x${eco.quantity} mint  : ${formatUSD(eco.batchMintCost)}`,
    `Batch total   : ${formatUSD(eco.batchTotalExMarkup)}`,
    `List / unit   : ${formatUSD(eco.perUnitFinal)}`,
  ];
  return lines.join('\n');
}

/**
 * Serialize the design controls to a plain object (safe to persist to
 * localStorage). Only whitelisted keys; unknown keys stripped.
 */
export function serializeDesign({
  materialKey = 'gold',
  crestKey = 'realityBot',
  shape = 'circle',
  radius = 16,
  thickness = 3.2,
  serrations = 84,
  obverseText = '',
  reverseText = '',
  bumpScale = 0.12,
} = {}) {
  return {
    materialKey, crestKey, shape,
    radius: toNonNegative(radius, 16),
    thickness: toNonNegative(thickness, 3.2),
    serrations: Math.max(0, Math.round(toNonNegative(serrations, 84))),
    obverseText: String(obverseText).slice(0, 120),
    reverseText: String(reverseText).slice(0, 120),
    bumpScale: toNonNegative(bumpScale, 0.12),
  };
}

/** Coerce a persisted object (or null) back into a safe design state. */
export function hydrateDesign(raw, fallback = {}) {
  if (!raw || typeof raw !== 'object') return serializeDesign(fallback);
  const base = serializeDesign(fallback);
  const src = { ...base, ...raw };
  return serializeDesign(src);
}

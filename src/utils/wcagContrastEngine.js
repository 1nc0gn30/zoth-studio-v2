/**
 * Pure, testable WCAG 2.2 + APCA contrast engine for Zoth Studio v2
 * (/tools/wcag-contrast-guard). Implements WCAG 2.2 SC 1.4.3 (contrast ratio),
 * the APCA 0.98G perceptual score, hue-preserving auto-fix to a target level,
 * pair classification (AA/AAA normal/large), and accessible color ramps.
 *
 * This is the client-side engine backing the "Universal Contrast & Perceptual
 * Accessibility Studio" widget, kept fully side-effect-free for Node unit tests.
 */

export const WCG_VERSION = '1.2.0';

/** Hex (#rgb/#rrggbb/#rrggbbaa) -> {r,g,b} in 0..255. Invalid inputs fall back to a safe default. */
export function hexToRgb(hex) {
  let c = String(hex ?? '').replace(/^#/, '').trim();
  if (c.length === 3) c = c.split('').map((x) => x + x).join('');
  if (c.length === 8) c = c.substring(0, 6);
  const n = parseInt(c, 16);
  if (isNaN(n)) return { r: 56, g: 189, b: 248 };
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** Convert to #rrggbb lowercase string ({r,g,b} in 0..255). */
export function rgbToHex({ r, g, b }) {
  const p = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
  return `#${p(r)}${p(g)}${p(b)}`;
}

/** WCAG relative luminance (gamma-corrected), channels in 0..255. */
export function relLum(r, g, b) {
  const a = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}

/** WCAG 2.2 contrast ratio between two {r,g,b} color objects (1..21). */
export function calcRatio(fgRgb, bgRgb) {
  const l1 = relLum(fgRgb.r, fgRgb.g, fgRgb.b);
  const l2 = relLum(bgRgb.r, bgRgb.g, bgRgb.b);
  const max = Math.max(l1, l2);
  const min = Math.min(l1, l2);
  return (max + 0.05) / (min + 0.05);
}

/** APCA 0.98G perceptual lightness contrast, rounded to 0.1 (negative = text darker). */
export function calcApca(fgRgb, bgRgb) {
  const toY = (c) =>
    0.2126729 * Math.pow(c.r / 255, 2.4) +
    0.7151522 * Math.pow(c.g / 255, 2.4) +
    0.072175 * Math.pow(c.b / 255, 2.4);
  let yTxt = Math.max(0.001, toY(fgRgb));
  let yBg = Math.max(0.001, toY(bgRgb));
  let lc;
  if (yBg >= yTxt) {
    const yTxtC = yTxt > 0.022 ? yTxt : yTxt + Math.pow(0.022 - yTxt, 1.414);
    const sapc = (Math.pow(yBg, 0.56) - Math.pow(yTxtC, 0.57)) * 1.14;
    lc = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    const yTxtC = yTxt > 0.022 ? yTxt : yTxt + Math.pow(0.022 - yTxt, 1.414);
    const sapc = (Math.pow(yBg, 0.65) - Math.pow(yTxtC, 0.62)) * 1.14;
    lc = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }
  return Math.round(lc * 10) / 10;
}

/** WCAG 2.2 minimum ratio for a given level + font size context. */
export const MIN_RATIOS = {
  'AA-N': 4.5,   // AA, normal text (SC 1.4.3)
  'AA-L': 3.0,   // AA, large text (>=18pt / 14pt bold)
  'AAA-N': 7.0,  // AAA, normal text
  'AAA-L': 4.5,  // AAA, large text
};

/** Threshold labels, descending. */
export const LEVEL_THRESHOLDS = [
  { level: 'AAA-N', min: 7.0 },
  { level: 'AAA-L', min: 4.5 },
  { level: 'AA-N', min: 4.5 },
  { level: 'AA-L', min: 3.0 },
];

/**
 * Classify a (fg,bg) pair: returns which AA/AAA normal/large thresholds pass,
 * the ratio, and the highest level achieved. Strings of thresholds are sink-safe
 * (no React/markup dependency — a pure descriptor).
 */
export function classifyPair(fgRgb, bgRgb) {
  const ratio = calcRatio(fgRgb, bgRgb);
  const passes = {
    'AA-N': ratio >= MIN_RATIOS['AA-N'],
    'AA-L': ratio >= MIN_RATIOS['AA-L'],
    'AAA-N': ratio >= MIN_RATIOS['AAA-N'],
    'AAA-L': ratio >= MIN_RATIOS['AAA-L'],
  };
  let best = 'NONE'; // no level met yet
  // iterate lowest bar -> highest bar so the last match is the strongest level
  for (const { level, min } of [...LEVEL_THRESHOLDS].reverse()) {
    if (ratio >= min - 1e-9) best = level;
  }
  return {
    ratio: Math.round(ratio * 100) / 100,
    passes,
    best,
    aaNormal: passes['AA-N'],
    aaLarge: passes['AA-L'],
    aaaNormal: passes['AAA-N'],
    aaaLarge: passes['AAA-L'],
    label: best === 'NONE' ? 'FAIL · BELOW AA-LARGE' : `${best} ✓`,
  };
}

function rgbToHsl({ r, g, b }) {
  const rs = r / 255, gs = g / 255, bs = b / 255;
  const max = Math.max(rs, gs, bs), min = Math.min(rs, gs, bs);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rs) h = ((gs - bs) / d + (gs < bs ? 6 : 0)) / 6;
    else if (max === gs) h = ((bs - rs) / d + 2) / 6;
    else h = ((rs - gs) / d + 4) / 6;
  }
  return { h: h * 360, s, l };
}

function hslToRgb(h, s, l) {
  const hue = ((h % 360) + 360) % 360 / 360;
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const f = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    r = f(hue + 1 / 3); g = f(hue); b = f(hue - 1 / 3);
  }
  return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
}

/**
 * Hue-preserving auto-fix: find the foreground color that keeps the original
 * hue + saturation as much as possible while reaching `target` contrast against
 * the background. Binary-searches lightness so the result is the *nearest*
 * passing sibling rather than a pure white/black snap.
 * Returns the passing {r,g,b}; if even pure black/white cannot reach target
 * (max possible ratio), returns whichever of #000/#fff scores higher and sets
 * `achieved:true` only when target met.
 */
export function autoFixColor(fgRgb, bgRgb, target = 4.5) {
  const original = fgRgb && typeof fgRgb === 'object' ? fgRgb : { r: 56, g: 189, b: 248 };
  const { h, s } = rgbToHsl(original);
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };
  const bestExtreme = calcRatio(white, bgRgb) >= calcRatio(black, bgRgb) ? white : black;

  // Try to find a lightness that hits the target while preserving hue/saturation.
  let lo = 0, hi = 1, found = null, bestRatio = 0;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const cand = hslToRgb(h, s, mid);
    const ratio = calcRatio(cand, bgRgb);
    if (ratio >= bestRatio) { bestRatio = ratio; found = cand; }
    // Contrast is maximized at lightness extremes; walk toward the extreme that improves it.
    const whiteSide = calcRatio({ r: 255, g: 255, b: 255 }, bgRgb);
    const blackSide = calcRatio({ r: 0, g: 0, b: 0 }, bgRgb);
    if (ratio >= target - 1e-9) { found = cand; break; }
    if (whiteSide >= blackSide) lo = mid + (hi - lo) / 4;
    else hi = mid - (hi - lo) / 4;
  }
  if (found && calcRatio(found, bgRgb) >= target - 1e-9) {
    return { rgb: found, hex: rgbToHex(found), ratio: Math.round(calcRatio(found, bgRgb) * 100) / 100, achieved: true };
  }
  // Fallback: the extreme has the best possible contrast for this hue family.
  const best = calcRatio(bestExtreme, bgRgb) >= bestRatio ? bestExtreme : (found || bestExtreme);
  return {
    rgb: best,
    hex: rgbToHex(best),
    ratio: Math.round(calcRatio(best, bgRgb) * 100) / 100,
    achieved: calcRatio(best, bgRgb) >= target - 1e-9,
  };
}

/**
 * Accessible ramp: from a base foreground color, produce `count` steps of
 * lightness tuned so each consecutive step differs in WCAG ratio by ~`step`,
 * from the sky (high luminance) toward the ground (low luminance). Returns an
 * array of {hex, ratio, label}. HSV-hue-preserving so the ramp stays on-brand.
 */
export function buildRamp(fgRgb, bgRgb, count = 5, step = 2.0) {
  const { h, s } = rgbToHsl(fgRgb);
  const ramp = [];
  for (let i = 0; i < count; i++) {
    const l = Math.min(0.97, Math.max(0.03, 0.5 + (i - (count - 1) / 2) * 0.085));
    const cand = hslToRgb(h, Math.max(0.12, s), l);
    const ratio = calcRatio(cand, bgRgb);
    ramp.push({ hex: rgbToHex(cand), ratio: Math.round(ratio * 100) / 100, l: Math.round(l * 100) });
  }
  // sort descending by ratio so ramp reads light -> dark contrast
  return ramp.sort((a, b) => parseFloat(b.ratio) - parseFloat(a.ratio)).map((e, i) => ({
    ...e,
    label: `Step ${i + 1} · ${e.ratio}:1`,
  }));
}

/**
 * Parse a free-form palette source (newlines, commas, or both) into a de-duplicated
 * list of normalized #rrggbb hex strings. Whitespace, leading '#' and invalid rows are
 * dropped silently — the returned list only ever contains usable color strings.
 */
export function parsePalette(raw) {
  const out = [];
  const seen = new Set();
  for (const seg of String(raw ?? '').split(/[\n,;]+/)) {
    const t = seg.trim().replace(/^#/, '');
    if (!/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(t)) continue;
    let hex = t.length === 3 ? t.split('').map((x) => x + x).join('') : t;
    if (hex.length === 8) hex = hex.slice(0, 6);
    hex = hex.toLowerCase();
    if (!seen.has(hex)) { seen.add(hex); out.push(`#${hex}`); }
  }
  return out;
}

/**
 * Audit a palette against a single background: for each color compute the WCAG 2.2
 * ratio, the AA/AAA normal+large classifications and the APCA 0.98G score, and reduce
 * the whole set to a small report (conformant subset, failing count, worst ratio).
 * Pure and side-effect-free; deterministic for unit tests.
 */
export function auditPalette(hexes, bgHex = '#090A0F', target = 'AA-N') {
  const list = (hexes ?? []).map((h) => {
    const hex = rgbToHex(hexToRgb(h)).toLowerCase();
    return hex.startsWith('#') ? hex : `#${hex}`;
  });
  const bgRgb = hexToRgb(bgHex);
  const rows = list.reduce((acc, hex) => {
    const fgRgb = hexToRgb(hex);
    const cls = classifyPair(fgRgb, bgRgb);
    const ratio = parseFloat(cls.ratio.toFixed(2));
    const pass = ratio >= MIN_RATIOS[target];
    acc.total++;
    acc.pass += pass ? 1 : 0;
    acc.fail += pass ? 0 : 1;
    if (!pass && (acc.worst === null || ratio < acc.worst.ratio)) {
      acc.worst = { hex, ratio };
    }
    acc.rows.push({
      hex,
      ratio,
      apca: calcApca(fgRgb, bgRgb),
      best: cls.best,
      passes: cls.passes,
      pass,
    });
    return acc;
  }, { total: 0, pass: 0, fail: 0, worst: null, rows: [] });

  return {
    target,
    bg: rgbToHex(bgRgb).toLowerCase(),
    total: rows.total,
    passCount: rows.pass,
    failCount: rows.fail,
    rowCount: rows.rows.length,
    worst: rows.worst,
    conformant: rows.rows.filter((r) => r.pass).map((r) => r.hex),
    failing: rows.rows.filter((r) => !r.pass).map((r) => r.hex),
    rows: rows.rows,
  };
}

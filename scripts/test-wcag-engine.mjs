import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WCG_VERSION,
  hexToRgb,
  rgbToHex,
  relLum,
  calcRatio,
  calcApca,
  classifyPair,
  autoFixColor,
  buildRamp,
  MIN_RATIOS,
  parsePalette,
  auditPalette,
} from '../src/utils/wcagContrastEngine.js';

test('wcagContrastEngine version is 1.2.0 and hex round-trips', () => {
  assert.equal(WCG_VERSION, '1.2.0');
  assert.deepEqual(hexToRgb('#38BDF8'), { r: 56, g: 189, b: 248 });
  assert.deepEqual(hexToRgb('#0af'), { r: 0, g: 170, b: 255 });
  assert.equal(rgbToHex({ r: 56, g: 189, b: 248 }), '#38bdf8');
  // invalid hex falls back to the safe sky default, does not throw
  assert.deepEqual(hexToRgb('garbage'), { r: 56, g: 189, b: 248 });
});

test('relLum matches WCAG reference white (1.0) and black (0.0)', () => {
  assert.equal(relLum(255, 255, 255), 1.0);
  assert.equal(relLum(0, 0, 0), 0.0);
  const mid = relLum(128, 128, 128);
  assert.ok(mid > 0.21 && mid < 0.22, `expected ~0.2158, got ${mid}`);
});

test('calcRatio: black-on-white is 21:1, same color is 1:1', () => {
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };
  assert.ok(Math.abs(calcRatio(black, white) - 21.0) < 0.01);
  assert.equal(calcRatio(black, black), 1.0);
  assert.ok(calcRatio(white, white) > 0.999 && calcRatio(white, white) < 1.001);
});

test('calcApca: magnitude tracks contrast both directions, 0 for identical', () => {
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };
  // Matching the widget: signed, LED score magnitude ~>100 for pure black/white
  assert.ok(Math.abs(calcApca(white, black)) > 100);
  assert.ok(Math.abs(calcApca(black, white)) > 100);
  assert.equal(calcApca(white, white), 0);
  assert.equal(calcApca(black, black), 0);
  // Sky-on-near-black (the widget default) must be a strong positive LED contrast
  assert.ok(Math.abs(calcApca(hexToRgb('#38BDF8'), hexToRgb('#090A0F'))) > 60);
});

test('classifyPair: default sky-on-near-black passes AA normal AND AAA normal', () => {
  const fg = hexToRgb('#38BDF8');
  const bg = hexToRgb('#090A0F');
  const c = classifyPair(fg, bg);
  assert.equal(c.ratio, 9.23); // deterministic against the live widget defaults
  assert.equal(c.passes['AA-N'], true);
  assert.equal(c.passes['AAA-N'], true); // 9.23 >= 7.0
  assert.equal(c.passes['AA-L'], true);
  assert.equal(c.best, 'AAA-N');
});

test('classifyPair on a failing low-contrast pair reports false AA', () => {
  const fg = hexToRgb('#AAAAAA');
  const bg = hexToRgb('#FFFFFF');
  const c = classifyPair(fg, bg);
  assert.equal(c.ratio, 2.32); // grey on white is ~2.32:1
  assert.equal(c.passes['AA-N'], false);
  assert.equal(c.passes['AA-L'], false); // 2.32 < 3.0, fails even large AA
  assert.equal(c.passes['AAA-L'], false);
  assert.equal(c.best, 'NONE');
});

test('autoFixColor: failing pair is repaired hue-preservingly to the target ratio', () => {
  const fg = hexToRgb('#AAAAAA'); // grey on white ~3.0:1
  const bg = hexToRgb('#FFFFFF');
  const failing = classifyPair(fg, bg);
  assert.equal(failing.passes['AA-N'], false);

  const fix = autoFixColor(fg, bg, MIN_RATIOS['AA-N']);
  assert.equal(fix.achieved, true, `expected achieved, got ratio ${fix.ratio}`);
  assert.ok(fix.ratio >= 4.5 - 1e-9, `auto-fix must reach 4.5+, got ${fix.ratio}`);
  const fixed = classifyPair(hexToRgb(fix.hex), bg);
  assert.equal(fixed.passes['AA-N'], true);
});

test('autoFixColor is hue-preserving: keeps the original hue channel', () => {
  const fg = hexToRgb('#7C3AED'); // violet
  const bg = hexToRgb('#18181B');
  const fix = autoFixColor(fg, bg, 4.5);
  assert.equal(fix.achieved, true);
  // Parsing the hex back: B channel must stay the dominant blue/violet family (> R,G).
  const out = hexToRgb(fix.hex);
  assert.ok(out.b > out.r && out.b > out.g, `expected violet family, got ${fix.hex}`);
  assert.ok(fix.ratio >= 4.5);
});

test('buildRamp returns count descending-ratio steps with hex+label', () => {
  const fg = hexToRgb('#38BDF8');
  const bg = hexToRgb('#090A0F');
  const ramp = buildRamp(fg, bg, 5, 2.0);
  assert.equal(ramp.length, 5);
  for (let i = 1; i < ramp.length; i++) {
    assert.ok(ramp[i - 1].ratio >= ramp[i].ratio, 'ramp must sort descending by ratio');
  }
  for (const s of ramp) {
    assert.match(s.hex, /^#[0-9a-f]{6}$/);
    assert.match(s.label, /^Step \d+ · \d+(\.\d+)?:1$/);
    assert.ok(s.ratio > 0);
  }
});

test('parsePalette normalizes mixed delimiters, short hex, and dedupes', () => {
  const p = parsePalette(' #FFF\nfff;  #38BDF8,  38BDF8 \n not-a-color \n #a1b2c3\n ff\n rgb(1,2,3)');
  // fff dedupes FFF, #a1b2c3 survives, 'ff' (2 chars) + rgb(...) are dropped
  assert.deepEqual(p, ['#ffffff', '#38bdf8', '#a1b2c3']);
});

test('parsePalette drops empty/garbage input', () => {
  assert.deepEqual(parsePalette(''), []);
  assert.deepEqual(parsePalette('   \n , ;  '), []);
  assert.deepEqual(parsePalette('zzzzzz,##12345'), []);
});

test('auditPalette: reports AA-normal pass/fail counts and worst ratio', () => {
  const res = auditPalette(['#FFFFFF', '#777777', '#38BDF8'], '#090A0F', 'AA-N');
  assert.equal(res.total, 3);
  assert.equal(res.rowCount, 3);
  // white on near-black ~19.6:1, sky ~9.2:1 pass; mid-grey on near-black fails AA normal
  assert.equal(res.passCount, 2);
  assert.equal(res.failCount, 1);
  assert.equal(res.conformant.length, 2);
  assert.deepEqual(res.failing, ['#777777']);
  assert.equal(res.worst.hex, '#777777');
  assert.ok(res.worst.ratio < 4.5);
  assert.equal(res.bg, '#090a0f');
  assert.equal(res.target, 'AA-N');
});

test('auditPalette: target AAA-normal tightens the conformant subset', () => {
  const res = auditPalette(['#FFFFFF', '#777777'], '#090A0F', 'AAA-N');
  // only pure white clears 7.0 against near-black
  assert.equal(res.passCount, 1);
  assert.equal(res.failCount, 1);
  assert.deepEqual(res.conformant, ['#ffffff']);
});

test('auditPalette: every row carries ratio, apca, best level and pass flag', () => {
  const res = auditPalette(['#38BDF8'], '#090A0F', 'AA-N');
  const row = res.rows[0];
  assert.equal(row.ratio, 9.23);
  assert.ok(Math.abs(row.apca) > 60);
  assert.equal(row.best, 'AAA-N');
  assert.equal(row.pass, true);
  assert.equal(row.passes['AA-N'], true);
});

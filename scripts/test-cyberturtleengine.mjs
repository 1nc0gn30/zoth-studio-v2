import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  VERSION,
  MAX_REPEAT,
  MAX_STEPS,
  MAX_RECURSION_DEPTH,
  MAX_CIRCLE_STEPS,
  MAX_ITERATIONS,
  MAX_SYMBOLS,
  LSYSTEM_PRESETS,
  LOGO_SAMPLES,
  sanitizeSvgColor,
  escapeXml,
  expandLSystem,
  interpretLSystem,
  executeLogoDsl,
  computeGeometry,
  optimizeToolpath2Opt,
  exportAutoFitGCode,
  exportThemeAwareSvg,
  rasterizeBraille,
} from '../src/utils/cyberTurtleEngine.js';

describe('cyberTurtleEngine — constants & presets', () => {
  it('exports expected version and safety limit constants', () => {
    assert.equal(VERSION, '2.6.0');
    assert.equal(MAX_REPEAT, 10000);
    assert.equal(MAX_STEPS, 100000);
    assert.equal(MAX_RECURSION_DEPTH, 64);
    assert.equal(MAX_CIRCLE_STEPS, 720);
    assert.equal(MAX_ITERATIONS, 14);
    assert.equal(MAX_SYMBOLS, 250000);
  });

  it('exports well-formed LSYSTEM_PRESETS and LOGO_SAMPLES', () => {
    assert.equal(LSYSTEM_PRESETS.length, 7);
    for (const p of LSYSTEM_PRESETS) {
      assert.equal(typeof p.id, 'string');
      assert.equal(typeof p.name, 'string');
      assert.equal(typeof p.axiom, 'string');
      assert.equal(typeof p.angle, 'number');
      assert.equal(typeof p.iter, 'number');
      assert.ok(p.iter >= 0 && p.iter <= MAX_ITERATIONS);
      assert.equal(typeof p.rules, 'object');
    }

    assert.equal(LOGO_SAMPLES.length, 4);
    for (const s of LOGO_SAMPLES) {
      assert.equal(typeof s.id, 'string');
      assert.equal(typeof s.name, 'string');
      assert.equal(typeof s.code, 'string');
      assert.ok(s.code.trim().length > 0);
    }
  });
});

describe('sanitizeSvgColor & escapeXml', () => {
  it('accepts valid hex, rgb/rgba, hsl/hsla, and named SVG colors', () => {
    assert.equal(sanitizeSvgColor('  #abc  '), '#abc');
    assert.equal(sanitizeSvgColor('#abcd'), '#abcd');
    assert.equal(sanitizeSvgColor('#10B981'), '#10B981');
    assert.equal(sanitizeSvgColor('#10B98180'), '#10B98180');
    assert.equal(sanitizeSvgColor('rgb(255, 128, 0)'), 'rgb(255, 128, 0)');
    assert.equal(sanitizeSvgColor('rgba(16, 185, 129, 0.75)'), 'rgba(16, 185, 129, 0.75)');
    assert.equal(sanitizeSvgColor('hsl(160, 84%, 39%)'), 'hsl(160, 84%, 39%)');
    assert.equal(sanitizeSvgColor('hsla(45.5, 90%, 50%, 0.5)'), 'hsla(45.5, 90%, 50%, 0.5)');
    assert.equal(sanitizeSvgColor('none'), 'none');
    assert.equal(sanitizeSvgColor('transparent'), 'transparent');
    assert.equal(sanitizeSvgColor('currentColor'), 'currentColor');
    assert.equal(sanitizeSvgColor('rebeccapurple'), 'rebeccapurple');
  });

  it('rejects non-strings and unsafe/malformed color strings with fallback', () => {
    assert.equal(sanitizeSvgColor(null), '#10B981');
    assert.equal(sanitizeSvgColor(undefined, '#FFFFFF'), '#FFFFFF');
    assert.equal(sanitizeSvgColor(12345, '#000'), '#000');
    assert.equal(sanitizeSvgColor('', '#123'), '#123');
    assert.equal(sanitizeSvgColor('#12345', '#123'), '#123');
    assert.equal(sanitizeSvgColor('red" onload="alert(1)', '#000'), '#000');
    assert.equal(sanitizeSvgColor('url(javascript:alert(1))', '#000'), '#000');
    assert.equal(sanitizeSvgColor('ab', '#000'), '#000');
    assert.equal(sanitizeSvgColor('a'.repeat(25), '#000'), '#000');
  });

  it('escapes all five XML special characters and handles falsy values', () => {
    assert.equal(escapeXml(`<tag attr="a&b" single='c'>`), '&lt;tag attr=&quot;a&amp;b&quot; single=&#39;c&#39;&gt;');
    assert.equal(escapeXml(''), '');
    assert.equal(escapeXml(null), '');
    assert.equal(escapeXml(undefined), '');
    assert.equal(escapeXml(0), '');
    assert.equal(escapeXml('Plain Title 123'), 'Plain Title 123');
  });
});

describe('expandLSystem', () => {
  it('expands deterministic rules including Koch and Pythagoras 0/1', () => {
    assert.equal(expandLSystem('F', { F: 'F+F--F+F' }, 0), 'F');
    assert.equal(expandLSystem('F', { F: 'F+F--F+F' }, 1), 'F+F--F+F');
    assert.equal(expandLSystem('0', { '1': '11', '0': '1[+0]-0' }, 2), '11[+1[+0]-0]-1[+0]-0');
    // Floors fractional iterations
    assert.equal(expandLSystem('A', { A: 'AB' }, 2.9), 'ABB');
  });

  it('handles missing/null rules and empty axiom safely', () => {
    assert.equal(expandLSystem('F+F', null, 3), 'F+F');
    assert.equal(expandLSystem('', { F: 'FF' }, 5), '');
    assert.equal(expandLSystem(null, { F: 'FF' }, 2), '');
  });

  it('enforces iteration bounds and MAX_SYMBOLS limits', () => {
    assert.throws(() => expandLSystem('F', { F: 'FF' }, -1), /out of bounds/);
    assert.throws(() => expandLSystem('F', { F: 'FF' }, MAX_ITERATIONS + 1), /out of bounds/);
    assert.throws(() => expandLSystem('F', { F: 'FF' }, Number.NaN), /out of bounds/);
    assert.throws(() => expandLSystem('F', { F: 'FF' }, Number.POSITIVE_INFINITY), /out of bounds/);
    assert.throws(() => expandLSystem('F'.repeat(MAX_SYMBOLS + 1), {}, 0), /exceeds max symbols/);
    // 4^10 = 1,048,576 > MAX_SYMBOLS (250,000)
    assert.throws(() => expandLSystem('F', { F: 'FFFF' }, 10), /exceeded max symbols/);
  });

  it('expands and interprets every built-in LSYSTEM_PRESETS deterministically', () => {
    for (const preset of LSYSTEM_PRESETS) {
      const a = expandLSystem(preset.axiom, preset.rules, preset.iter);
      const b = expandLSystem(preset.axiom, preset.rules, preset.iter);
      assert.equal(a, b, `Preset ${preset.id} must be deterministic`);
      const geo = interpretLSystem(a, preset.angle, 10);
      assert.ok(geo.stats.segments > 0, `Preset ${preset.id} must produce draw segments`);
      assert.ok(geo.pathD.startsWith('M '), `Preset ${preset.id} must produce SVG path`);
    }
  });
});

describe('interpretLSystem', () => {
  it('draws upward along +Y for F/G/A/B/0/1 and turns clockwise on + / CCW on -', () => {
    const drawChars = ['F', 'G', 'A', 'B', '0', '1'];
    for (const ch of drawChars) {
      const geo = interpretLSystem(ch, 90, 10);
      assert.equal(geo.segments.length, 1);
      assert.equal(geo.segments[0].is_draw, true);
      assert.ok(Math.abs(geo.segments[0].x2 - 0) < 1e-9);
      assert.ok(Math.abs(geo.segments[0].y2 - 10) < 1e-9);
    }

    // F (0,0 -> 0,10), '+' turns -90deg to 0deg (+X), F (0,10 -> 10,10), '-' turns +90deg to 90deg (+Y), F (10,10 -> 10,20)
    const geo = interpretLSystem('F+F-F', 90, 10);
    assert.equal(geo.stats.segments, 3);
    assert.equal(geo.stats.drawDistance, 30);
    assert.equal(geo.stats.rapidTravel, 0);
    const last = geo.segments[geo.segments.length - 1];
    assert.ok(Math.abs(last.x2 - 10) < 1e-9);
    assert.ok(Math.abs(last.y2 - 20) < 1e-9);
  });

  it('handles f pen-up moves, [ ] branching with rapid jumps, unmatched ], and no-op symbols', () => {
    const geo = interpretLSystem('F[+F]fF]X', 90, 10);
    // Segments: F(draw), +F(draw), pop rapid back to (0,10), f(rapid to 0,20), F(draw to 0,30)
    assert.equal(geo.stats.segments, 3);
    const rapids = geo.segments.filter((s) => s.is_draw === false);
    assert.equal(rapids.length, 2);

    // Popping without having moved emits no redundant rapid segment
    const noMovePop = interpretLSystem('F[]F', 90, 10);
    assert.equal(noMovePop.segments.length, 2);
    assert.equal(noMovePop.segments.every((s) => s.is_draw === true), true);
  });

  it('handles empty instructions and enforces MAX_STEPS', () => {
    const empty = interpretLSystem('', 60, 10);
    assert.equal(empty.stats.segments, 0);
    assert.equal(empty.pathD, '');
    assert.deepEqual(empty.bounds, { minX: -100, maxX: 100, minY: -100, maxY: 100, width: 200, height: 200 });

    assert.throws(() => interpretLSystem('F'.repeat(MAX_STEPS + 1), 60, 10), /Turtle step limit exceeded/);
  });
});

describe('executeLogoDsl', () => {
  it('executes basic turtle primitives, pen state, comments, and color tokens', () => {
    const script = `
      ; Semicolon comment
      // Slash comment
      # Hash comment
      color #10B981
      pensize 2
      fd 100
      lt 90
      forward 50
      bk 0
      pu
      rt 90
      fd 25
      pd
      back 25
    `;
    const geo = executeLogoDsl(script);
    assert.equal(geo.stats.segments, 3);
    const drawSegs = geo.segments.filter((s) => s.is_draw !== false);
    assert.ok(Math.abs(drawSegs[0].x2 - 100) < 1e-9);
    assert.ok(Math.abs(drawSegs[0].y2 - 0) < 1e-9);
    assert.ok(Math.abs(drawSegs[1].x2 - 100) < 1e-9);
    assert.ok(Math.abs(drawSegs[1].y2 - 50) < 1e-9);
    // After pu + rt 90 (heading 0) + fd 25 -> (125,50), pd + back 25 -> (100,50)
    assert.ok(Math.abs(drawSegs[2].x1 - 125) < 1e-9);
    assert.ok(Math.abs(drawSegs[2].x2 - 100) < 1e-9);
  });

  it('supports push/pop state stack and ignores unmatched pop', () => {
    const geo = executeLogoDsl('pop push fd 40 lt 90 fd 30 pop fd 20');
    const draws = geo.segments.filter((s) => s.is_draw !== false);
    const rapids = geo.segments.filter((s) => s.is_draw === false);
    assert.equal(draws.length, 3);
    assert.equal(rapids.length, 1);
    // Final segment starts at restored (0,0) heading 0 -> (20,0)
    assert.ok(Math.abs(draws[2].x1 - 0) < 1e-9);
    assert.ok(Math.abs(draws[2].y1 - 0) < 1e-9);
    assert.ok(Math.abs(draws[2].x2 - 20) < 1e-9);
    assert.ok(Math.abs(draws[2].y2 - 0) < 1e-9);
  });

  it('evaluates variables, arithmetic precedence, constants, negative numbers, and safe div/mod by zero', () => {
    const geo = executeLogoDsl(`
      make "a 10
      set :b :a + 5 * 2
      let c :b - 4 / 2
      make "zeroDiv 10 / 0
      make "zeroMod 10 % 0
      fd :c + :zeroDiv + :zeroMod
    `);
    assert.equal(geo.stats.segments, 1);
    // b = 10 + 5*2 = 20, c = 20 - 4/2 = 18, zeroDiv = 0, zeroMod = 0 -> fd 18
    assert.ok(Math.abs(geo.segments[0].x2 - 18) < 1e-9);

    const constGeo = executeLogoDsl('fd pi + e');
    assert.ok(Math.abs(constGeo.segments[0].x2 - (Math.PI + Math.E)) < 1e-9);

    const negGeo = executeLogoDsl('fd -15');
    assert.ok(Math.abs(negGeo.segments[0].x2 - -15) < 1e-9);
  });

  it('supports repeat with :repcount and all if comparison operators', () => {
    const repGeo = executeLogoDsl('repeat 4 [ fd :repcount * 10 ]');
    assert.equal(repGeo.stats.segments, 4);
    // 10 + 20 + 30 + 40 = 100
    assert.ok(Math.abs(repGeo.segments[3].x2 - 100) < 1e-9);

    const condGeo = executeLogoDsl(`
      make "x 5
      if :x = 5 [ fd 10 ]
      if :x == 5 [ fd 10 ]
      if :x != 4 [ fd 10 ]
      if :x < 6 [ fd 10 ]
      if :x <= 5 [ fd 10 ]
      if :x > 4 [ fd 10 ]
      if :x >= 5 [ fd 10 ]
      if :x [ fd 10 ]
      if 0 [ fd 999 ]
      if :x > 10 [ fd 999 ]
    `);
    assert.equal(condGeo.stats.segments, 8);
    assert.equal(condGeo.stats.drawDistance, 80);
  });

  it('supports recursive procedures, scoped parameters, stop, and circle', () => {
    const procGeo = executeLogoDsl(`
      make "n 99
      to steps :n
        if :n <= 0 [ stop ]
        fd 10
        steps :n - 1
      end
      steps 3
      fd :n
    `);
    // 3 segments of 10 from recursion, then restored outer :n = 99
    assert.equal(procGeo.stats.segments, 4);
    assert.ok(Math.abs(procGeo.segments[3].x2 - 129) < 1e-9);

    // Top-level stop halts execution cleanly
    const stopGeo = executeLogoDsl('fd 15 stop fd 500');
    assert.equal(stopGeo.stats.segments, 1);
    assert.equal(stopGeo.stats.drawDistance, 15);

    // Circle returns near origin and clamps steps
    const circGeo = executeLogoDsl('circle 50');
    assert.ok(circGeo.stats.segments >= 16 && circGeo.stats.segments <= MAX_CIRCLE_STEPS);
    const lastSeg = circGeo.segments[circGeo.segments.length - 1];
    assert.ok(Math.hypot(lastSeg.x2, lastSeg.y2) < 1e-6);
  });

  it('enforces repeat bounds, recursion depth, and step budget limits', () => {
    assert.throws(() => executeLogoDsl('repeat -1 [ fd 1 ]'), /out of bounds/);
    assert.throws(() => executeLogoDsl(`repeat ${MAX_REPEAT + 1} [ fd 1 ]`), /out of bounds/);
    assert.throws(
      () => executeLogoDsl('to inf :n inf :n + 1 end inf 1'),
      /Logo recursion limit exceeded/,
    );
    assert.throws(
      () => executeLogoDsl('repeat 500 [ repeat 500 [ fd 1 ] ]'),
      /Logo step budget exceeded/,
    );
  });

  it('handles empty/null scripts and executes all LOGO_SAMPLES deterministically', () => {
    const empty = executeLogoDsl('');
    assert.equal(empty.stats.segments, 0);
    assert.equal(executeLogoDsl(null).stats.segments, 0);

    for (const sample of LOGO_SAMPLES) {
      const g1 = executeLogoDsl(sample.code);
      const g2 = executeLogoDsl(sample.code);
      assert.deepEqual(g1.stats, g2.stats, `Sample ${sample.id} must be deterministic`);
      assert.ok(g1.stats.segments > 0, `Sample ${sample.id} must draw segments`);
    }
  });
});

describe('computeGeometry', () => {
  it('returns fallback bounds for empty or rapid-only segments', () => {
    const gEmpty = computeGeometry([]);
    assert.equal(gEmpty.pathD, '');
    assert.equal(gEmpty.viewBox, '-120.00 -120.00 240.00 240.00');
    assert.deepEqual(gEmpty.stats, { segments: 0, drawDistance: 0, rapidTravel: 0 });

    const gRapidOnly = computeGeometry([{ x1: 0, y1: 0, x2: 50, y2: 50, is_draw: false }]);
    assert.equal(gRapidOnly.pathD, '');
    assert.equal(gRapidOnly.stats.segments, 0);
    assert.equal(gRapidOnly.segments.length, 1);
  });

  it('computes accurate bounds, SVG inverted-Y pathD, drawDistance, and rapidTravel', () => {
    const segs = [
      { x1: 0, y1: 0, x2: 30, y2: 40, is_draw: true },   // dist 50
      { x1: 30, y1: 40, x2: 30, y2: 50, is_draw: true }, // continuous, dist 10
      { x1: 30, y1: 50, x2: 100, y2: 50, is_draw: false }, // rapid marker (ignored in bounds)
      { x1: 100, y1: 50, x2: 100, y2: 80, is_draw: true }, // jump 70 from (30,50), dist 30
    ];
    const geo = computeGeometry(segs);
    assert.deepEqual(geo.bounds, { minX: 0, maxX: 100, minY: 0, maxY: 80, width: 100, height: 80 });
    assert.deepEqual(geo.stats, { segments: 3, drawDistance: 90, rapidTravel: 70 });
    assert.equal(geo.viewBox, '-20.00 -100.00 140.00 120.00');
    assert.ok(geo.pathD.includes('M 0.00 0.00 L 30.00 -40.00'));
    assert.ok(geo.pathD.includes('M 100.00 -50.00 L 100.00 -80.00'));
  });
});

describe('optimizeToolpath2Opt', () => {
  it('handles empty input and single continuous polyline', () => {
    const empty = optimizeToolpath2Opt([]);
    assert.deepEqual(empty, {
      segments: [],
      airMovesBefore: [],
      airMovesAfter: [],
      initialAirTravel: 0,
      optimizedAirTravel: 0,
      savedMm: 0,
      reductionPercent: 0,
      polylines: 0,
    });

    const single = optimizeToolpath2Opt([
      { x1: 0, y1: 0, x2: 10, y2: 0, is_draw: true },
      { x1: 10, y1: 0, x2: 10, y2: 10, is_draw: true },
    ]);
    assert.equal(single.polylines, 1);
    assert.equal(single.savedMm, 0);
    assert.equal(single.reductionPercent, 0);
    assert.equal(single.segments.length, 2);
  });

  it('reduces air travel on poorly ordered disconnected polylines while preserving draw geometry', () => {
    // Deliberately scrambled order jumping far back and forth along X
    const scrambled = [
      { x1: 100, y1: 0, x2: 110, y2: 0, is_draw: true },
      { x1: 10, y1: 0, x2: 20, y2: 0, is_draw: true },
      { x1: 200, y1: 0, x2: 210, y2: 0, is_draw: true },
      { x1: 30, y1: 0, x2: 40, y2: 0, is_draw: true },
      { x1: 150, y1: 0, x2: 160, y2: 0, is_draw: true },
    ];
    const opt = optimizeToolpath2Opt(scrambled);
    assert.equal(opt.polylines, 5);
    assert.ok(opt.optimizedAirTravel < opt.initialAirTravel, '2-opt + NN should reduce air travel');
    assert.ok(opt.savedMm > 0);
    assert.ok(opt.reductionPercent > 0);

    const drawAfter = opt.segments.filter((s) => s.is_draw !== false);
    assert.equal(drawAfter.length, 5);
    const totalDrawBefore = scrambled.reduce((acc, s) => acc + Math.hypot(s.x2 - s.x1, s.y2 - s.y1), 0);
    const totalDrawAfter = drawAfter.reduce((acc, s) => acc + Math.hypot(s.x2 - s.x1, s.y2 - s.y1), 0);
    assert.ok(Math.abs(totalDrawAfter - totalDrawBefore) < 1e-6);
  });

  it('reverses polyline orientation when end point is closer than start point', () => {
    // Starts at origin: segment 1 ends at (10,0); segment 2 goes (100,0)->(12,0) so reversing starts at (12,0)
    const segs = [
      { x1: 0, y1: 0, x2: 10, y2: 0, is_draw: true },
      { x1: 100, y1: 0, x2: 12, y2: 0, is_draw: true },
    ];
    const opt = optimizeToolpath2Opt(segs);
    // Initial air travel: 90; reversed air travel: 2
    assert.equal(opt.initialAirTravel, 90);
    assert.equal(opt.optimizedAirTravel, 2);
    assert.equal(opt.savedMm, 88);
  });

  it('optimizes the tsp_grid Logo sample deterministically', () => {
    const sample = LOGO_SAMPLES.find((s) => s.id === 'tsp_grid');
    const geo = executeLogoDsl(sample.code);
    const o1 = optimizeToolpath2Opt(geo.segments);
    const o2 = optimizeToolpath2Opt(geo.segments);
    assert.deepEqual(o1, o2);
    assert.ok(o1.polylines >= 6);
    assert.ok(o1.optimizedAirTravel <= o1.initialAirTravel);
  });
});

describe('exportAutoFitGCode', () => {
  it('returns minimal safe G-code for empty or rapid-only segments', () => {
    const gcode = exportAutoFitGCode([]);
    assert.ok(gcode.includes(`v${VERSION}`));
    assert.ok(gcode.includes('G21 ; Millimeters'));
    assert.ok(gcode.includes('G90 ; Absolute coordinates'));
    assert.ok(gcode.includes('G0 Z5.000 F3000 ; Pen up'));
    assert.ok(gcode.endsWith('G0 X0.000 Y0.000\nM2'));
  });

  it('auto-fits coordinates within bed margins and gates pen up/down properly', () => {
    const segs = [
      { x1: -50, y1: -50, x2: 50, y2: -50, is_draw: true },
      { x1: 50, y1: -50, x2: 50, y2: 50, is_draw: false },
      { x1: 50, y1: 50, x2: -50, y2: 50, is_draw: true },
    ];
    const gcode = exportAutoFitGCode(segs, { bedWidth: 200, bedHeight: 200, margin: 10, title: 'Test Plot' });
    assert.ok(gcode.includes('; Pattern: Test Plot | Segments: 2'));
    assert.ok(gcode.includes('G1 Z0.000 F600 ; Pen down'));
    assert.ok(gcode.includes('G0 Z5.000 ; Pen up'));
    assert.ok(gcode.includes('; Rapid travel'));
    assert.ok(gcode.endsWith('G0 X0.000 Y0.000 ; Origin\nM2 ; End'));

    // Every G1 XY coordinate must lie within [10, 190] (margin=10 on 200x200 bed)
    const drawMatches = [...gcode.matchAll(/^G1 X([0-9.-]+) Y([0-9.-]+)/gm)];
    assert.equal(drawMatches.length, 2);
    for (const [, xs, ys] of drawMatches) {
      const x = Number(xs);
      const y = Number(ys);
      assert.ok(x >= 10 - 1e-3 && x <= 190 + 1e-3, `X=${x} out of margin bounds`);
      assert.ok(y >= 10 - 1e-3 && y <= 190 + 1e-3, `Y=${y} out of margin bounds`);
    }
  });

  it('handles zero-span degenerate lines without NaN or Infinity', () => {
    const gcode = exportAutoFitGCode([{ x1: 5, y1: 5, x2: 5, y2: 25, is_draw: true }]);
    assert.ok(!gcode.includes('NaN'));
    assert.ok(!gcode.includes('Infinity'));
  });
});

describe('exportThemeAwareSvg', () => {
  it('renders dark and light theme defaults and optional airMoves overlay', () => {
    const geo = executeLogoDsl('fd 50');
    const darkSvg = exportThemeAwareSvg(geo, { isDark: true, title: 'Dark Plot' });
    assert.ok(darkSvg.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
    assert.ok(darkSvg.includes('fill="#08080B"'));
    assert.ok(darkSvg.includes('stroke="#D4AF37"'));
    assert.ok(!darkSvg.includes('stroke-dasharray="4 4"'));

    const lightSvg = exportThemeAwareSvg(geo, {
      isDark: false,
      title: 'Light Plot',
      airMoves: [{ x1: 0, y1: 0, x2: 10, y2: 20 }],
    });
    assert.ok(lightSvg.includes('fill="#FAF8F3"'));
    assert.ok(lightSvg.includes('stroke="#0F172A"'));
    assert.ok(lightSvg.includes('stroke="#F59E0B"'));
    assert.ok(lightSvg.includes('M 0.00 0.00 L 10.00 -20.00'));
  });

  it('sanitizes malicious stroke colors and escapes XML in title/viewBox/pathD', () => {
    const geo = {
      viewBox: '0 0 100 100" onclick="evil()',
      pathD: 'M 0 0 L 10 10" onmouseover="evil()',
    };
    const svg = exportThemeAwareSvg(geo, {
      isDark: true,
      title: '<script>alert("xss")</script>',
      stroke: 'red" onload="xss()',
    });
    assert.ok(svg.includes('<title>&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;</title>'));
    assert.ok(svg.includes('stroke="#D4AF37"'));
    assert.ok(!svg.includes('<script>'));
    assert.ok(!svg.includes('onload="xss()'));
    assert.ok(!svg.includes('onclick="evil()'));
  });
});

describe('rasterizeBraille', () => {
  it('returns placeholder for empty or rapid-only segments', () => {
    assert.equal(rasterizeBraille([]), '[Empty Vector Canvas]');
    assert.equal(
      rasterizeBraille([{ x1: 0, y1: 0, x2: 20, y2: 20, is_draw: false }]),
      '[Empty Vector Canvas]',
    );
  });

  it('clamps dimensions and renders deterministic Unicode Braille characters', () => {
    const geo = executeLogoDsl('repeat 4 [ fd 40 rt 90 ]');

    const small = rasterizeBraille(geo.segments, 2, 1);
    const smallLines = small.split('\n');
    assert.equal(smallLines.length, 6);
    assert.ok(smallLines.every((l) => l.length === 12));

    const large = rasterizeBraille(geo.segments, 500, 500);
    const largeLines = large.split('\n');
    assert.equal(largeLines.length, 48);
    assert.ok(largeLines.every((l) => l.length === 100));

    const std1 = rasterizeBraille(geo.segments, 30, 12);
    const std2 = rasterizeBraille(geo.segments, 30, 12);
    assert.equal(std1, std2);
    const chars = [...std1.replaceAll('\n', '')];
    assert.ok(chars.every((ch) => ch === ' ' || (ch.charCodeAt(0) >= 0x2801 && ch.charCodeAt(0) <= 0x28ff)));
    assert.ok(chars.some((ch) => ch !== ' '), 'Square geometry must plot visible Braille dots');
  });

  it('handles degenerate zero-span single-point geometry without error', () => {
    const out = rasterizeBraille([{ x1: 5, y1: 5, x2: 5, y2: 5, is_draw: true }], 16, 8);
    const lines = out.split('\n');
    assert.equal(lines.length, 8);
    assert.ok(lines.every((l) => l.length === 16));
    assert.ok([...out].some((ch) => ch.charCodeAt(0) >= 0x2801 && ch.charCodeAt(0) <= 0x28ff));
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  sanitizeHex,
  escapeXml,
  sanitizeText,
  hexToRgb,
  relativeLuminance,
  contrastRatio,
  wcagBadge,
  BRAND_SEAL_TEMPLATES,
  BRAND_TOKENS,
  evaluateTokenMatrix,
  generateSealSvg,
  exportCssVariables,
  exportTokensJson,
  exportTailwindConfig,
  exportBrandAttributionSnippets,
  rasterizeSvgToPngDataUrl,
  getBrandApiManifest,
  BRAND_TAB_COUNT,
  BRAND_LINK_SPEC_CAP,
  parseBrandDeepLink,
  buildBrandDeepLink,
} from '../src/utils/brandAssetEngine.js';

describe('brandAssetEngine — sanitization & escaping helpers', () => {
  it('sanitizeHex normalizes valid 6-digit hex colors and rejects invalid inputs', () => {
    assert.equal(sanitizeHex('#d4af37'), '#D4AF37');
    assert.equal(sanitizeHex('  #38bdf8  '), '#38BDF8');
    assert.equal(sanitizeHex('#000000'), '#000000');
    assert.equal(sanitizeHex('#ffffff'), '#FFFFFF');

    // Invalid formats fall back to provided valid fallback
    assert.equal(sanitizeHex('#FFF', '#112233'), '#112233');
    assert.equal(sanitizeHex('D4AF37', '#abcdef'), '#ABCDEF');
    assert.equal(sanitizeHex('#D4AF37FF', ' #08080b '), '#08080B');
    assert.equal(sanitizeHex('#GGGGGG', '#10b981'), '#10B981');
    assert.equal(sanitizeHex('#D4AF37" onload="alert(1)', '#010203'), '#010203');
    assert.equal(sanitizeHex(null, '#0a0b0c'), '#0A0B0C');
    assert.equal(sanitizeHex(undefined, '#0a0b0c'), '#0A0B0C');
    assert.equal(sanitizeHex(123456, '#0a0b0c'), '#0A0B0C');

    // Invalid fallback falls back to canonical gold #D4AF37
    assert.equal(sanitizeHex('not-a-color', 'also-invalid'), '#D4AF37');
    assert.equal(sanitizeHex('not-a-color', '#123'), '#D4AF37');
    assert.equal(sanitizeHex('', null), '#D4AF37');
  });

  it('escapeXml escapes all XML special characters and coerces nullish values safely', () => {
    assert.equal(
      escapeXml(`<script attr="x" single='y'>a & b</script>`),
      '&lt;script attr=&quot;x&quot; single=&#39;y&#39;&gt;a &amp; b&lt;/script&gt;'
    );
    assert.equal(escapeXml('&amp;'), '&amp;amp;');
    assert.equal(escapeXml(null), '');
    assert.equal(escapeXml(undefined), '');
    assert.equal(escapeXml(42), '42');
    assert.equal(escapeXml('Plain Title 2026'), 'Plain Title 2026');
  });

  it('sanitizeText strips ASCII control chars, collapses whitespace, and enforces maxLen', () => {
    assert.equal(sanitizeText('  Zoth\x00\x07\n\t  Studio\x7F  '), 'Zoth Studio');
    assert.equal(sanitizeText('A'.repeat(100)), 'A'.repeat(48));
    assert.equal(sanitizeText('Hello   World   Extra', 11), 'Hello World');
    // Truncation right before a space trims trailing whitespace
    assert.equal(sanitizeText('Hello World', 6), 'Hello');
    // Fractional maxLen is floored
    assert.equal(sanitizeText('ABCDEFGH', 4.9), 'ABCD');
    // Invalid maxLen falls back to 48
    assert.equal(sanitizeText('B'.repeat(60), 0), 'B'.repeat(48));
    assert.equal(sanitizeText('B'.repeat(60), -10), 'B'.repeat(48));
    assert.equal(sanitizeText('B'.repeat(60), Number.NaN), 'B'.repeat(48));
    assert.equal(sanitizeText('B'.repeat(60), Number.POSITIVE_INFINITY), 'B'.repeat(48));
    assert.equal(sanitizeText(null), '');
    assert.equal(sanitizeText(undefined), '');
    assert.equal(sanitizeText(12345), '12345');
  });
});

describe('brandAssetEngine — color math & WCAG 2.1 evaluator', () => {
  it('hexToRgb parses valid hex and uses fallback for invalid inputs', () => {
    assert.deepEqual(hexToRgb('#000000'), { r: 0, g: 0, b: 0 });
    assert.deepEqual(hexToRgb('#FFFFFF'), { r: 255, g: 255, b: 255 });
    assert.deepEqual(hexToRgb('#d4af37'), { r: 212, g: 175, b: 55 });
    assert.deepEqual(hexToRgb(' #38bdf8 '), { r: 56, g: 189, b: 248 });
    assert.deepEqual(hexToRgb('invalid'), { r: 212, g: 175, b: 55 });
    assert.deepEqual(hexToRgb('invalid', '#010203'), { r: 1, g: 2, b: 3 });
  });

  it('relativeLuminance matches WCAG 2.1 specification endpoints, primaries, and piecewise cutoff', () => {
    assert.equal(relativeLuminance('#000000'), 0);
    assert.equal(relativeLuminance('#FFFFFF'), 1);
    assert.ok(Math.abs(relativeLuminance('#FF0000') - 0.2126) < 1e-12);
    assert.ok(Math.abs(relativeLuminance('#00FF00') - 0.7152) < 1e-12);
    assert.ok(Math.abs(relativeLuminance('#0000FF') - 0.0722) < 1e-12);

    // Linear segment (10 / 255 = 0.0392156... <= 0.03928)
    const expectedLinear = (10 / 255) / 12.92;
    assert.ok(Math.abs(relativeLuminance('#0A0A0A') - expectedLinear) < 1e-12);

    // Gamma segment (11 / 255 = 0.043137... > 0.03928)
    const expectedGamma = Math.pow((11 / 255 + 0.055) / 1.055, 2.4);
    assert.ok(Math.abs(relativeLuminance('#0B0B0B') - expectedGamma) < 1e-12);

    // Invalid hex falls back to #000000
    assert.equal(relativeLuminance('not-hex'), 0);
  });

  it('contrastRatio is symmetric, bounded in [1, 21], and accurate on brand pairs', () => {
    assert.equal(contrastRatio('#000000', '#FFFFFF'), 21);
    assert.equal(contrastRatio('#FFFFFF', '#000000'), 21);
    assert.equal(contrastRatio('#D4AF37', '#D4AF37'), 1);

    const a = '#7A5808';
    const b = '#FAF8F3';
    assert.equal(contrastRatio(a, b), contrastRatio(b, a));
    assert.equal(contrastRatio(a, b), 6.13);

    assert.equal(contrastRatio('#101828', '#FAF8F3'), 16.72);
    assert.equal(contrastRatio('#D4AF37', '#08080B'), 9.51);

    // Invalid inputs coerce to #000000
    assert.equal(contrastRatio('bad', '#FFFFFF'), 21);
  });

  it('wcagBadge classifies exact WCAG threshold boundaries and non-numeric inputs', () => {
    assert.deepEqual(wcagBadge(21), {
      level: 'AAA',
      passAA: true,
      passAAA: true,
      passLarge: true,
      label: 'AAA (≥ 7.0:1)',
    });
    assert.equal(wcagBadge(7.0).level, 'AAA');
    assert.equal(wcagBadge(6.99).level, 'AA');
    assert.deepEqual(wcagBadge(4.5), {
      level: 'AA',
      passAA: true,
      passAAA: false,
      passLarge: true,
      label: 'AA (≥ 4.5:1)',
    });
    assert.equal(wcagBadge(4.49).level, 'AA Large');
    assert.deepEqual(wcagBadge(3.0), {
      level: 'AA Large',
      passAA: false,
      passAAA: false,
      passLarge: true,
      label: 'AA Large (≥ 3.0:1)',
    });
    assert.deepEqual(wcagBadge(2.99), {
      level: 'FAIL',
      passAA: false,
      passAAA: false,
      passLarge: false,
      label: 'FAIL (< 3.0:1)',
    });
    assert.equal(wcagBadge('7.5').level, 'AAA');
    assert.equal(wcagBadge(0).level, 'FAIL');
    assert.equal(wcagBadge(-5).level, 'FAIL');
    assert.equal(wcagBadge(Number.NaN).level, 'FAIL');
    assert.equal(wcagBadge(null).level, 'FAIL');
  });
});

describe('brandAssetEngine — canonical catalogs & WCAG matrix', () => {
  it('BRAND_SEAL_TEMPLATES is frozen with 6 unique canonical seal templates', () => {
    assert.equal(Object.isFrozen(BRAND_SEAL_TEMPLATES), true);
    assert.equal(BRAND_SEAL_TEMPLATES.length, 6);

    const ids = BRAND_SEAL_TEMPLATES.map((t) => t.id);
    assert.deepEqual(ids, [
      'ghostbyte-sanctum',
      'ouroboros-ring',
      'metatron-hex',
      'azoth-archon',
      'zoth-monogram',
      'cyber-sigil',
    ]);

    for (const tpl of BRAND_SEAL_TEMPLATES) {
      assert.ok(tpl.name.length > 0);
      assert.ok(tpl.category.length > 0);
      assert.ok(tpl.description.length > 0);
      assert.ok(tpl.defaultTitle.length > 0);
      assert.ok(tpl.defaultSubtitle.length > 0);
      assert.match(tpl.defaultPrimary, /^#[0-9A-F]{6}$/);
      assert.match(tpl.defaultSecondary, /^#[0-9A-F]{6}$/);
    }
  });

  it('BRAND_TOKENS is frozen and contains valid dual-theme colors, typography, and assets', () => {
    assert.equal(Object.isFrozen(BRAND_TOKENS), true);
    assert.equal(Object.isFrozen(BRAND_TOKENS.light), true);
    assert.equal(Object.isFrozen(BRAND_TOKENS.dark), true);
    assert.equal(Object.isFrozen(BRAND_TOKENS.typography), true);
    assert.equal(Object.isFrozen(BRAND_TOKENS.officialAssets), true);

    assert.equal(BRAND_TOKENS.version, '2.3.0');
    assert.equal(BRAND_TOKENS.light.length, 10);
    assert.equal(BRAND_TOKENS.dark.length, 10);
    assert.equal(BRAND_TOKENS.typography.length, 3);
    assert.equal(BRAND_TOKENS.officialAssets.length, 5);

    for (const list of [BRAND_TOKENS.light, BRAND_TOKENS.dark]) {
      const keys = new Set();
      const vars = new Set();
      for (const t of list) {
        assert.match(t.hex, /^#[0-9A-F]{6}$/);
        assert.match(t.cssVar, /^--zoth-/);
        assert.equal(keys.has(t.key), false, `duplicate key ${t.key}`);
        assert.equal(vars.has(t.cssVar), false, `duplicate cssVar ${t.cssVar}`);
        keys.add(t.key);
        vars.add(t.cssVar);
      }
    }

    for (const asset of BRAND_TOKENS.officialAssets) {
      assert.ok(asset.id.length > 0);
      assert.ok(asset.path.startsWith('/'));
      assert.ok(asset.alt.trim().length > 10);
      assert.ok(asset.themeVariant === 'light' || asset.themeVariant === 'dark');
    }
  });

  it('evaluateTokenMatrix evaluates 15 canonical light/dark pairs and all pass WCAG AA', () => {
    const matrix = evaluateTokenMatrix();
    assert.equal(matrix.length, 15);
    assert.equal(matrix.filter((m) => m.theme === 'light').length, 7);
    assert.equal(matrix.filter((m) => m.theme === 'dark').length, 8);

    for (const row of matrix) {
      assert.equal(typeof row.ratio, 'number');
      assert.equal(row.ratio, contrastRatio(row.fgHex, row.bgHex));
      assert.equal(row.passAA, true, `expected WCAG AA pass for "${row.label}" (${row.ratio}:1)`);
      assert.equal(row.passLarge, true);
    }

    // Deterministic across calls
    assert.deepEqual(evaluateTokenMatrix(), matrix);
  });
});

describe('brandAssetEngine — generateSealSvg', () => {
  it('generates distinct deterministic standalone SVG documents for all 6 templates', () => {
    const outputs = new Map();

    for (const tpl of BRAND_SEAL_TEMPLATES) {
      const svgA = generateSealSvg({ templateId: tpl.id });
      const svgB = generateSealSvg({ templateId: tpl.id });

      assert.equal(svgA, svgB, `expected deterministic SVG for ${tpl.id}`);
      assert.ok(svgA.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"'));
      assert.ok(svgA.endsWith('</svg>'));
      assert.ok(svgA.includes(`<title>${escapeXml(tpl.defaultTitle)} — ${escapeXml(tpl.name)}</title>`));
      assert.ok(svgA.includes(`fill="${tpl.defaultPrimary}"`));
      assert.ok(svgA.includes(`fill="${tpl.defaultSecondary}"`));
      assert.ok(svgA.includes('<g id="seal-bezel">'));
      assert.ok(svgA.includes('<g id="seal-motif">'));
      assert.ok(svgA.includes('<rect width="512" height="512" rx="32" fill="#08080B" />'));

      // Extract motif block to verify each template produces unique central geometry
      const motifMatch = svgA.match(/<g id="seal-motif">([\s\S]*?)<\/g>/);
      assert.ok(motifMatch && motifMatch[1].trim().length > 0);
      outputs.set(tpl.id, motifMatch[1]);
    }

    assert.equal(new Set(outputs.values()).size, 6);
  });

  it('handles unknown templateId, transparentBg, empty title/subtitle, and parameter clamping', () => {
    // Unknown template falls back to BRAND_SEAL_TEMPLATES[0]
    assert.equal(
      generateSealSvg({ templateId: 'nonexistent-seal' }),
      generateSealSvg({ templateId: BRAND_SEAL_TEMPLATES[0].id })
    );

    // Transparent background removes backdrop rect; empty subtitle removes subtitle <text>
    const transparentSvg = generateSealSvg({
      templateId: 'zoth-monogram',
      title: '   ',
      subtitle: '',
      transparentBg: true,
      rings: 99,
      strokeWidth: 99,
      size: 99999,
    });
    assert.equal(transparentSvg.includes('<rect width="512" height="512"'), false);
    assert.equal(transparentSvg.includes('y="458"'), false);
    // Blank title falls back to template defaultTitle
    assert.ok(transparentSvg.includes('>ZOTH STUDIO</text>'));
    // Size clamped to 2048
    assert.ok(transparentSvg.includes('width="2048" height="2048"'));
    // Rings clamped to 5 circles inside seal-bezel
    const bezel5 = transparentSvg.match(/<g id="seal-bezel">([\s\S]*?)<\/g>/)[1];
    assert.equal((bezel5.match(/<circle /g) || []).length, 5);
    // strokeWidth clamped to 6
    assert.ok(bezel5.includes('stroke-width="6"'));

    // Lower bounds clamping + NaN fallback
    const minSvg = generateSealSvg({
      templateId: 'cyber-sigil',
      rings: -3,
      strokeWidth: 0.1,
      size: 10,
    });
    assert.ok(minSvg.includes('width="128" height="128"'));
    const bezel1 = minSvg.match(/<g id="seal-bezel">([\s\S]*?)<\/g>/)[1];
    assert.equal((bezel1.match(/<circle /g) || []).length, 1);
    assert.ok(bezel1.includes('stroke-width="1"'));

    const nanSvg = generateSealSvg({
      rings: 'not-a-number',
      strokeWidth: Number.NaN,
      size: undefined,
    });
    assert.ok(nanSvg.includes('width="512" height="512"'));
    const bezelDefault = nanSvg.match(/<g id="seal-bezel">([\s\S]*?)<\/g>/)[1];
    assert.equal((bezelDefault.match(/<circle /g) || []).length, 3);
    assert.ok(bezelDefault.includes('stroke-width="2.5"'));
  });

  it('escapes untrusted title/subtitle and neutralizes malicious hex attributes', () => {
    const svg = generateSealSvg({
      templateId: 'metatron-hex',
      title: `A & <script>"alert(1)"</script>`,
      subtitle: `'onmouseover="evil()"'`,
      primaryHex: '#D4AF37" onclick="evil()',
      secondaryHex: 'javascript:alert(1)',
      bgHex: '<svg/onload=alert(1)>',
    });

    assert.equal(svg.includes('<script>'), false);
    assert.equal(svg.includes('onclick='), false);
    assert.equal(svg.includes('onload='), false);
    assert.equal(svg.includes('javascript:'), false);
    assert.ok(svg.includes('&amp; &lt;script&gt;&quot;alert(1)&quot;&lt;/script&gt;'));
    assert.ok(svg.includes('&#39;onmouseover=&quot;evil()&quot;&#39;'));
    // Malicious colors reverted to safe defaults
    assert.ok(svg.includes('fill="#08080B"'));
    assert.ok(svg.includes('fill="#D4AF37"'));
    assert.ok(svg.includes('fill="#10B981"'));
  });
});

describe('brandAssetEngine — exporters & manifest', () => {
  it('exportCssVariables outputs light, dark, semantic aliases, and typography vars', () => {
    const css = exportCssVariables();
    assert.ok(css.includes(':root,\n[data-theme="light"] {'));
    assert.ok(css.includes('[data-theme="dark"] {'));
    assert.ok(css.includes(`/* ${BRAND_TOKENS.systemName} (v${BRAND_TOKENS.version})`));

    for (const t of [...BRAND_TOKENS.light, ...BRAND_TOKENS.dark]) {
      assert.ok(css.includes(`${t.cssVar}: ${t.hex}; /* ${t.name} */`), `missing ${t.cssVar}`);
    }
    for (const f of BRAND_TOKENS.typography) {
      assert.ok(css.includes(`${f.cssVar}: ${f.family};`), `missing ${f.cssVar}`);
    }
  });

  it('exportTokensJson outputs valid W3C Design Tokens JSON matching BRAND_TOKENS', () => {
    const raw = exportTokensJson();
    const parsed = JSON.parse(raw);

    assert.equal(parsed.$schema, 'https://tr.designtokens.org/format/');
    assert.deepEqual(parsed.$metadata, {
      name: BRAND_TOKENS.systemName,
      version: BRAND_TOKENS.version,
      attribution: BRAND_TOKENS.attribution,
    });

    assert.equal(Object.keys(parsed.color.light).length, BRAND_TOKENS.light.length);
    assert.equal(Object.keys(parsed.color.dark).length, BRAND_TOKENS.dark.length);
    for (const t of BRAND_TOKENS.light) {
      assert.equal(parsed.color.light[t.key].$type, 'color');
      assert.equal(parsed.color.light[t.key].$value, t.hex);
      assert.equal(parsed.color.light[t.key].$description, `${t.name} — ${t.role}`);
    }
    for (const t of BRAND_TOKENS.dark) {
      assert.equal(parsed.color.dark[t.key].$type, 'color');
      assert.equal(parsed.color.dark[t.key].$value, t.hex);
    }

    assert.deepEqual(Object.keys(parsed.fontFamily), ['display', 'sans', 'mono']);
    assert.equal(parsed.fontFamily.mono.$type, 'fontFamily');
    assert.ok(parsed.fontFamily.mono.$value.includes('JetBrains Mono'));
  });

  it('exportTailwindConfig outputs a valid ESM Tailwind preset containing all theme tokens', () => {
    const tw = exportTailwindConfig();
    assert.ok(tw.includes('export default {'));
    assert.ok(tw.includes('zothLight: {'));
    assert.ok(tw.includes('zothDark: {'));
    assert.ok(tw.includes('fontFamily: {'));

    for (const t of BRAND_TOKENS.light) {
      assert.ok(tw.includes(`'${t.key}': '${t.hex}',`), `missing light key ${t.key}`);
    }
    for (const t of BRAND_TOKENS.dark) {
      assert.ok(tw.includes(`'${t.key}': '${t.hex}',`), `missing dark key ${t.key}`);
    }
  });

  it('exportBrandAttributionSnippets returns compliant plainText, htmlFooter, markdownFooter, and svgBadge', () => {
    const snippets = exportBrandAttributionSnippets();
    assert.equal(snippets.plainText, BRAND_TOKENS.attribution);
    assert.ok(snippets.htmlFooter.includes('<footer class="zoth-attribution">'));
    const footerHrefs = [...snippets.htmlFooter.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(footerHrefs.some((h) => h === 'https://github.com/1nc0gn30'));
    assert.ok(footerHrefs.some((h) => h === 'https://nullai.tech'));
    assert.ok(snippets.htmlFooter.includes('rel="noopener noreferrer"'));
    assert.ok(snippets.markdownFooter.includes('[@1nc0gn30](https://github.com/1nc0gn30)'));
    assert.ok(snippets.markdownFooter.includes('[NullAI Platform](https://nullai.tech)'));
    assert.ok(snippets.svgBadge.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(snippets.svgBadge.includes('role="img"'));
    assert.ok(snippets.svgBadge.includes(`<title>${escapeXml(BRAND_TOKENS.attribution)}</title>`));
    assert.ok(snippets.svgBadge.endsWith('</svg>'));
  });

  it('getBrandApiManifest returns complete machine-readable manifest', () => {
    const manifest = getBrandApiManifest();
    assert.equal(manifest.schemaVersion, BRAND_TOKENS.version);
    assert.equal(manifest.id, 'brand');
    assert.equal(manifest.openAccess, true);
    assert.equal(manifest.zeroEgress, true);
    assert.equal(manifest.attribution, BRAND_TOKENS.attribution);
    assert.equal(manifest.templates, BRAND_SEAL_TEMPLATES);
    assert.equal(manifest.tokens.light, BRAND_TOKENS.light);
    assert.equal(manifest.tokens.dark, BRAND_TOKENS.dark);
    assert.equal(manifest.typography, BRAND_TOKENS.typography);
    assert.equal(manifest.officialAssets, BRAND_TOKENS.officialAssets);
    assert.deepEqual(manifest.wcagMatrix, evaluateTokenMatrix(BRAND_TOKENS));
  });
});

describe('brandAssetEngine — rasterizeSvgToPngDataUrl', () => {
  it('rejects cleanly in non-browser Node.js environments', async () => {
    const svg = generateSealSvg();
    await assert.rejects(
      () => rasterizeSvgToPngDataUrl(svg, 512),
      { message: 'SVG rasterization requires a browser DOM environment.' }
    );
  });

  it('rasterizes with mocked browser DOM, clamps size, revokes object URL, and handles image decode error', async () => {
    const origWindow = globalThis.window;
    const origDocument = globalThis.document;
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;

    let revokedUrls = [];
    let capturedCanvasSize = null;
    let triggerError = false;

    class MockImage {
      set src(val) {
        this._src = val;
        queueMicrotask(() => {
          if (triggerError) {
            this.onerror?.();
          } else {
            this.onload?.();
          }
        });
      }
    }

    try {
      URL.createObjectURL = () => 'blob:mock-seal-url';
      URL.revokeObjectURL = (u) => revokedUrls.push(u);
      globalThis.window = { Image: MockImage };
      globalThis.document = {
        createElement(tag) {
          assert.equal(tag, 'canvas');
          const canvas = {
            width: 0,
            height: 0,
            getContext(kind) {
              assert.equal(kind, '2d');
              return {
                drawImage(_img, x, y, w, h) {
                  assert.equal(x, 0);
                  assert.equal(y, 0);
                  capturedCanvasSize = [w, h];
                },
              };
            },
            toDataURL(mime) {
              assert.equal(mime, 'image/png');
              return `data:image/png;base64,MOCK_${canvas.width}x${canvas.height}`;
            },
          };
          return canvas;
        },
      };

      const dataUrl = await rasterizeSvgToPngDataUrl(generateSealSvg(), 9999);
      assert.equal(dataUrl, 'data:image/png;base64,MOCK_2048x2048');
      assert.deepEqual(capturedCanvasSize, [2048, 2048]);
      assert.deepEqual(revokedUrls, ['blob:mock-seal-url']);

      // Image decode error rejects and still revokes blob URL
      triggerError = true;
      revokedUrls = [];
      await assert.rejects(
        () => rasterizeSvgToPngDataUrl('<svg />', 64),
        { message: 'Failed to decode generated SVG for PNG rasterization.' }
      );
      assert.deepEqual(revokedUrls, ['blob:mock-seal-url']);
    } finally {
      if (origWindow === undefined) delete globalThis.window;
      else globalThis.window = origWindow;
      if (origDocument === undefined) delete globalThis.document;
      else globalThis.document = origDocument;
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });
});

describe('brandAssetEngine — deep-link parsing & building', () => {
  it('exports expected deep-link bounds constants', () => {
    assert.equal(BRAND_TAB_COUNT, 4);
    assert.equal(BRAND_LINK_SPEC_CAP, 200);
  });

  it('parseBrandDeepLink returns defaults on empty or invalid query strings', () => {
    const defaults = { tab: 0, seal: 'ghostbyte-sanctum', fg: null, bg: null };
    assert.deepEqual(parseBrandDeepLink(''), defaults);
    assert.deepEqual(parseBrandDeepLink(null), defaults);
    assert.deepEqual(parseBrandDeepLink(undefined), defaults);
    assert.deepEqual(
      parseBrandDeepLink('?tab=-1&seal=unknown&fg=red&bg=#123'),
      defaults
    );
    assert.deepEqual(
      parseBrandDeepLink(`?tab=${BRAND_TAB_COUNT}&seal=${'a'.repeat(300)}&fg=%23GGGGGG&bg=08080B`),
      defaults
    );
  });

  it('parseBrandDeepLink parses valid parameters and normalizes hex case', () => {
    assert.deepEqual(
      parseBrandDeepLink('?tab=3&seal=cyber-sigil&fg=%23d4af37&bg=%2308080b'),
      { tab: 3, seal: 'cyber-sigil', fg: '#D4AF37', bg: '#08080B' }
    );
    assert.deepEqual(
      parseBrandDeepLink('tab=1&seal=metatron-hex&fg=%2310b981'),
      { tab: 1, seal: 'metatron-hex', fg: '#10B981', bg: null }
    );
  });

  it('buildBrandDeepLink constructs clean URLs, drops invalid options, and round-trips with parseBrandDeepLink', () => {
    assert.equal(
      buildBrandDeepLink('https://zoth.nullai.tech', '/tools/brand', {}),
      'https://zoth.nullai.tech/tools/brand'
    );
    assert.equal(
      buildBrandDeepLink('https://zoth.nullai.tech', '/tools/brand', {
        tab: 99,
        seal: 'invalid-seal',
        fg: '#123',
        bg: 'javascript:alert(1)',
      }),
      'https://zoth.nullai.tech/tools/brand'
    );
    assert.equal(buildBrandDeepLink(null, undefined, { tab: 0 }), '?tab=0');

    const built = buildBrandDeepLink('https://zoth.nullai.tech', '/tools/brand', {
      tab: 2,
      seal: 'azoth-archon',
      fg: ' #f5e6ab ',
      bg: '#0b0b12',
    });
    const parsedUrl = new URL(built);
    assert.equal(parsedUrl.origin, 'https://zoth.nullai.tech');
    assert.equal(parsedUrl.pathname, '/tools/brand');
    assert.deepEqual(parseBrandDeepLink(parsedUrl.search), {
      tab: 2,
      seal: 'azoth-archon',
      fg: '#F5E6AB',
      bg: '#0B0B12',
    });
  });
});

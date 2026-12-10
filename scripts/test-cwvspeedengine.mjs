import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CWV_VERSION,
  DEFAULT_SAMPLE_HTML,
  escapeAttr,
  rateMetric,
  auditHtml,
  transformHtml,
  compareDiff,
  generateSpeculationRules,
  auditPerformanceBudget,
  auditThirdParties,
  auditBfcache,
} from '../src/utils/cwvSpeedEngine.js';

describe('cwvSpeedEngine constants & escapeAttr', () => {
  it('exports CWV_VERSION and DEFAULT_SAMPLE_HTML fixture', () => {
    assert.equal(CWV_VERSION, '2.9.0');
    assert.equal(typeof DEFAULT_SAMPLE_HTML, 'string');
    assert.match(DEFAULT_SAMPLE_HTML, /<!DOCTYPE html>/i);
    const sampleHosts = [...DEFAULT_SAMPLE_HTML.matchAll(/https:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1]);
    assert.ok(sampleHosts.some((h) => h === 'fonts.googleapis.com'));
    assert.match(DEFAULT_SAMPLE_HTML, /\/checkout/);
    assert.match(DEFAULT_SAMPLE_HTML, /\/logout/);
  });

  it('escapeAttr escapes HTML attribute metacharacters and handles nullish/non-string inputs', () => {
    assert.equal(escapeAttr('a&b<c>d"e'), 'a&amp;b&lt;c&gt;d&quot;e');
    assert.equal(escapeAttr('/hero.png?w=1200&q=80'), '/hero.png?w=1200&amp;q=80');
    assert.equal(escapeAttr(null), '');
    assert.equal(escapeAttr(undefined), '');
    assert.equal(escapeAttr(42), '42');
    assert.equal(escapeAttr("safe'single-quotes"), "safe'single-quotes");
  });
});

describe('rateMetric', () => {
  it('rates LCP, CLS, INP, FCP, and TTFB across exact CWV thresholds', () => {
    assert.equal(rateMetric('lcp', 2.5), 'GOOD');
    assert.equal(rateMetric('lcp', 2.51), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('lcp', 4.0), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('lcp', 4.01), 'POOR');

    assert.equal(rateMetric('cls', 0.1), 'GOOD');
    assert.equal(rateMetric('cls', 0.101), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('cls', 0.25), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('cls', 0.251), 'POOR');

    assert.equal(rateMetric('inp', 200), 'GOOD');
    assert.equal(rateMetric('inp', 201), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('inp', 500), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('inp', 501), 'POOR');

    assert.equal(rateMetric('fcp', 1.8), 'GOOD');
    assert.equal(rateMetric('fcp', 1.81), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('fcp', 3.0), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('fcp', 3.01), 'POOR');

    assert.equal(rateMetric('ttfb', 800), 'GOOD');
    assert.equal(rateMetric('ttfb', 801), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('ttfb', 1800), 'NEEDS_IMPROVEMENT');
    assert.equal(rateMetric('ttfb', 1801), 'POOR');
  });

  it('coerces numeric strings and defaults unknown metrics to GOOD', () => {
    assert.equal(rateMetric('lcp', '2.4'), 'GOOD');
    assert.equal(rateMetric('lcp', '4.5'), 'POOR');
    assert.equal(rateMetric('unknown-metric', 9999), 'GOOD');
  });
});

describe('auditHtml', () => {
  it('returns POOR zero-score fallback for empty, whitespace, or nullish HTML', () => {
    for (const input of ['', '   \n\t  ', null, undefined]) {
      const res = auditHtml(input, 'mobile');
      assert.equal(res.score, 0);
      assert.equal(res.rating, 'POOR');
      assert.equal(res.device, 'mobile');
      assert.deepEqual(res.issues, []);
      assert.equal(res.metrics.lcp.value, 5.0);
      assert.equal(res.metrics.cls.value, 0.35);
      assert.equal(res.metrics.inp.value, 450);
      assert.equal(res.metrics.fcp.value, 3.2);
      assert.equal(res.metrics.ttfb.value, 1200);
    }

    const desktopEmpty = auditHtml('', 'DESKTOP');
    assert.equal(desktopEmpty.device, 'desktop');
  });

  it('flags all expected issues on DEFAULT_SAMPLE_HTML and differentiates mobile vs desktop', () => {
    const mobile = auditHtml(DEFAULT_SAMPLE_HTML, 'mobile');
    const desktop = auditHtml(DEFAULT_SAMPLE_HTML, 'desktop');

    const issueIds = new Set(mobile.issues.map((i) => i.id));
    assert.deepEqual(issueIds, new Set([
      'render-blocking-scripts',
      'unsized-images',
      'hero-fetchpriority',
      'unlazy-images',
      'font-display-swap',
      'missing-font-preconnect',
      'missing-viewport',
    ]));

    assert.equal(mobile.issues.find((i) => i.id === 'render-blocking-scripts').severity, 'CRITICAL');
    assert.equal(mobile.issues.find((i) => i.id === 'unsized-images').severity, 'CRITICAL');

    assert.equal(mobile.device, 'mobile');
    assert.equal(desktop.device, 'desktop');
    assert.ok(mobile.metrics.lcp.value > desktop.metrics.lcp.value);
    assert.ok(mobile.metrics.inp.value > desktop.metrics.inp.value);
    assert.ok(mobile.metrics.ttfb.value > desktop.metrics.ttfb.value);
    assert.ok(desktop.score >= mobile.score);
  });

  it('normalizes unknown devices to mobile and honors script/image severity thresholds', () => {
    const singleBlocking = `<!DOCTYPE html><html><head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <script src="/a.js"></script>
      <script defer src="/b.js"></script>
      <script async src="/c.js"></script>
      <script type="module" src="/d.js"></script>
      <script>window.__inline = true;</script>
    </head><body>
      <img src="/1.png" fetchpriority="high">
      <img src="/2.png" loading="lazy">
      <script src="/body-sync.js"></script>
    </body></html>`;

    const res = auditHtml(singleBlocking, 'tablet');
    assert.equal(res.device, 'mobile');

    const scriptIssue = res.issues.find((i) => i.id === 'render-blocking-scripts');
    assert.ok(scriptIssue);
    assert.equal(scriptIssue.severity, 'WARNING');
    assert.match(scriptIssue.title, /^1 Render-Blocking/);

    const imgIssue = res.issues.find((i) => i.id === 'unsized-images');
    assert.ok(imgIssue);
    assert.equal(imgIssue.severity, 'WARNING');
    assert.match(imgIssue.title, /^2 <img>/);
    assert.equal(res.issues.find((i) => i.id === 'hero-fetchpriority'), undefined);
    assert.equal(res.issues.find((i) => i.id === 'unlazy-images'), undefined);
  });

  it('awards GOOD score with zero issues on clean HTML and accounts for >2 stylesheets', () => {
    const clean = `<!DOCTYPE html><html><head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter&display=swap">
      <script defer src="/app.js"></script>
    </head><body>
      <img src="/hero.webp" width="1280" height="720" fetchpriority="high">
      <img src="/sub.webp" width="640" height="400" loading="lazy">
    </body></html>`;

    const res = auditHtml(clean, 'mobile');
    assert.deepEqual(res.issues, []);
    assert.equal(res.rating, 'GOOD');
    assert.ok(res.score >= 90 && res.score <= 100);
    assert.equal(res.metrics.lcp.rating, 'GOOD');
    assert.equal(res.metrics.cls.rating, 'GOOD');
    assert.equal(res.metrics.inp.rating, 'GOOD');

    const extraCss = clean.replace(
      '</head>',
      '<link rel="stylesheet" href="/a.css"><link rel="stylesheet" href="/b.css"><link rel="stylesheet" href="/c.css"></head>',
    );
    const resExtraCss = auditHtml(extraCss, 'mobile');
    assert.ok(resExtraCss.metrics.lcp.value > res.metrics.lcp.value);
  });

  it('clamps worst-case non-empty HTML score to at least 5', () => {
    const scripts = Array.from({ length: 20 }, (_, i) => `<script src="/s${i}.js"></script>`).join('');
    const imgs = Array.from({ length: 15 }, (_, i) => `<img src="/i${i}.png">`).join('');
    const heavy = `<html><head>${scripts}<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Inter"></head><body>${imgs}</body></html>`;
    const res = auditHtml(heavy, 'mobile');
    assert.ok(res.score >= 5);
    assert.equal(res.rating, 'POOR');
  });
});

describe('transformHtml', () => {
  it('returns empty output and no changes for empty or nullish HTML', () => {
    assert.deepEqual(transformHtml(''), { transformed: '', changes: [] });
    assert.deepEqual(transformHtml('   \n  '), { transformed: '', changes: [] });
    assert.deepEqual(transformHtml(null), { transformed: '', changes: [] });
  });

  it('applies all default CWV optimizations and leaves <body> scripts untouched', () => {
    const htmlWithBodyScript = DEFAULT_SAMPLE_HTML.replace(
      '</body>',
      '  <script src="/assets/body-widget.js"></script>\n</body>',
    );
    const { transformed, changes } = transformHtml(htmlWithBodyScript);

    assert.match(transformed, /<meta name="viewport" content="width=device-width, initial-scale=1\.0">/);
    assert.match(transformed, /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">/);
    assert.match(transformed, /<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>/);
    assert.match(transformed, /fonts\.googleapis\.com\/css\?family=Inter:400,700&display=swap/);
    assert.match(transformed, /<script defer src="https:\/\/cdn\.example\.com\/analytics-heavy\.js"><\/script>/);
    assert.match(transformed, /<script defer src="\/assets\/app-main\.js"><\/script>/);
    assert.match(transformed, /<script src="\/assets\/body-widget\.js"><\/script>/);
    assert.match(transformed, /hero-dashboard-4k\.png" alt="Hero Dashboard" width="1280" height="720" fetchpriority="high" loading="eager"/);
    assert.match(transformed, /feature-1\.png" alt="Feature 1" width="640" height="400" loading="lazy" decoding="async"/);
    assert.match(transformed, /<link rel="preload" as="image" href="\/assets\/hero-dashboard-4k\.png" fetchpriority="high">/);

    assert.ok(changes.some((c) => /viewport/i.test(c)));
    assert.ok(changes.some((c) => /preconnect/i.test(c)));
    assert.ok(changes.some((c) => /display=swap/i.test(c)));
    assert.ok(changes.some((c) => /Deferred 2 render-blocking/i.test(c)));
    assert.ok(changes.some((c) => /preload hint/i.test(c)));
  });

  it('respects individual disable flags', () => {
    const { transformed, changes } = transformHtml(DEFAULT_SAMPLE_HTML, {
      optDeferScripts: false,
      optHeroPriority: false,
      optImageDims: false,
      optFontSwap: false,
      optPreconnect: false,
    });

    assert.doesNotMatch(transformed, /rel="preconnect"/);
    assert.doesNotMatch(transformed, /display=swap/);
    assert.doesNotMatch(transformed, /<script defer/);
    assert.doesNotMatch(transformed, /fetchpriority="high"/);
    assert.doesNotMatch(transformed, /width="1280"/);
    assert.doesNotMatch(transformed, /rel="preload"/);
    // Viewport meta injection and below-the-fold lazy loading still apply
    assert.match(transformed, /name="viewport"/);
    assert.match(transformed, /loading="lazy"/);
    assert.equal(changes.length, 1);
  });

  it('escapes hero preload href, skips data: URIs, preserves existing dims, and is idempotent', () => {
    const dataHero = `<html><head><meta name="viewport" content="width=device-width"></head><body><img src="data:image/png;base64,AAAA" width="300" height="200"></body></html>`;
    const resData = transformHtml(dataHero);
    assert.doesNotMatch(resData.transformed, /rel="preload"/);
    assert.match(resData.transformed, /width="300" height="200"/);
    assert.doesNotMatch(resData.transformed, /width="1280"/);

    const ampHero = `<html><head><meta name="viewport" content="width=device-width"></head><body><img src="/hero.jpg?w=1200&fit=cover"></body></html>`;
    const resAmp = transformHtml(ampHero);
    assert.match(resAmp.transformed, /href="\/hero\.jpg\?w=1200&amp;fit=cover"/);

    const firstPass = transformHtml(DEFAULT_SAMPLE_HTML);
    const secondPass = transformHtml(firstPass.transformed);
    assert.equal(secondPass.transformed, firstPass.transformed);
  });
});

describe('compareDiff', () => {
  it('measures positive score delta, resolved issues, and improved metrics after transformHtml', () => {
    const { transformed } = transformHtml(DEFAULT_SAMPLE_HTML);
    const diff = compareDiff(DEFAULT_SAMPLE_HTML, transformed, 'mobile');

    assert.ok(diff.candidateScore > diff.baselineScore);
    assert.equal(diff.scoreDelta, diff.candidateScore - diff.baselineScore);
    assert.ok(diff.resolvedCount >= 6);
    assert.equal(diff.resolvedIssues.length, diff.resolvedCount);
    assert.equal(diff.metricDeltas.lcp.improved, true);
    assert.equal(diff.metricDeltas.cls.improved, true);
    assert.equal(diff.metricDeltas.inp.improved, true);
    assert.equal(diff.metricDeltas.fcp.improved, true);
    assert.equal(diff.metricDeltas.ttfb.improved, true);
    assert.match(diff.summary, /^Score increased from \d+ to \d+ \(\+\d+ pts\)/);
  });

  it('handles identical inputs without -0 deltas and reports regressions accurately', () => {
    const same = compareDiff(DEFAULT_SAMPLE_HTML, DEFAULT_SAMPLE_HTML, 'desktop');
    assert.equal(same.scoreDelta, 0);
    assert.equal(same.resolvedCount, 0);
    assert.match(same.summary, /^Identical CWV score/);
    for (const key of ['lcp', 'cls', 'inp', 'fcp', 'ttfb']) {
      assert.equal(Object.is(same.metricDeltas[key].delta, 0), true);
      assert.equal(same.metricDeltas[key].improved, false);
    }

    const { transformed } = transformHtml(DEFAULT_SAMPLE_HTML);
    const regressed = compareDiff(transformed, DEFAULT_SAMPLE_HTML, 'mobile');
    assert.ok(regressed.scoreDelta < 0);
    assert.match(regressed.summary, /^Score regressed from \d+ to \d+ \(-\d+ pts\)\.$/);
  });
});

describe('generateSpeculationRules', () => {
  it('excludes unsafe paths, deduplicates links, ignores external/hash links, and emits valid JSON script tag', () => {
    const html = `
      <a href="/docs">Docs</a>
      <a href="/docs">Docs dup</a>
      <a href="/features">Features</a>
      <a href="/pricing">Pricing</a>
      <a href="/about">About</a>
      <a href="/blog">Blog</a>
      <a href="/logout">Logout</a>
      <a href="/signout">Signout</a>
      <a href="/cart">Cart</a>
      <a href="/checkout">Checkout</a>
      <a href="/admin">Admin</a>
      <a href="/api/v1/user">API</a>
      <a href="/delete">Delete</a>
      <a href="/item?action=drop">Action</a>
      <a href="https://external.example/page">External</a>
      <a href="#top">Hash</a>
    `;

    const res = generateSpeculationRules(html, 'https://app.example.com', 'balanced');
    assert.equal(res.baseUrl, 'https://app.example.com');
    assert.equal(res.aggressiveness, 'balanced');
    assert.deepEqual(res.prerender, ['/docs', '/features', '/pricing']);
    assert.deepEqual(res.prefetch, ['/about', '/blog']);
    assert.deepEqual(res.excluded, [
      '/logout',
      '/signout',
      '/cart',
      '/checkout',
      '/admin',
      '/api/v1/user',
      '/delete',
      '/item?action=drop',
    ]);
    assert.equal(res.rules.prerender[0].eagerness, 'moderate');
    assert.equal(res.rules.prefetch[0].eagerness, 'conservative');

    const jsonBody = res.scriptTag
      .replace(/^<script type="speculationrules">\n/, '')
      .replace(/\n<\/script>$/, '');
    assert.deepEqual(JSON.parse(jsonBody), res.rules);
  });

  it('applies conservative/aggressive limits, omits empty prefetch, and falls back when no internal links exist', () => {
    const emptyRes = generateSpeculationRules('<p>No links</p>', 'https://example.com', 'conservative');
    assert.deepEqual(emptyRes.prerender, ['/docs']);
    assert.deepEqual(emptyRes.prefetch, ['/features']);
    assert.equal(emptyRes.rules.prerender[0].eagerness, 'conservative');

    const aggressiveRes = generateSpeculationRules(DEFAULT_SAMPLE_HTML, 'https://example.com', 'aggressive');
    assert.deepEqual(aggressiveRes.prerender, ['/docs', '/features', '/pricing']);
    assert.deepEqual(aggressiveRes.prefetch, []);
    assert.deepEqual(aggressiveRes.excluded, ['/checkout', '/logout']);
    assert.equal(aggressiveRes.rules.prerender[0].eagerness, 'eager');
    assert.equal('prefetch' in aggressiveRes.rules, false);
  });
});

describe('auditPerformanceBudget', () => {
  it('passes empty HTML and computes resource weights + LoAF risks on DEFAULT_SAMPLE_HTML', () => {
    const empty = auditPerformanceBudget('');
    assert.equal(empty.isPassing, true);
    assert.equal(empty.totalKb, 0);
    assert.deepEqual(empty.loafRisks, []);
    assert.equal(empty.checks.length, 5);
    assert.ok(empty.checks.every((c) => c.status === 'PASS'));

    const res = auditPerformanceBudget(DEFAULT_SAMPLE_HTML);
    const byType = Object.fromEntries(res.checks.map((c) => [c.resourceType, c]));
    assert.equal(byType.script.actualKb, 96);
    assert.equal(byType.stylesheet.actualKb, 48);
    assert.equal(byType.image.actualKb, 255);
    assert.equal(byType.font.actualKb, 32);
    assert.equal(res.isPassing, true);
    assert.equal(res.loafRisks.length, 2);
    assert.equal(res.loafRisks[0].estimatedBlockingMs, 115);
    assert.equal(res.lighthouseBudgetJson[0].path, '/*');
    assert.equal(res.lighthouseBudgetJson[0].resourceSizes.length, 5);
  });

  it('excludes defer/async scripts from LoAF risks, caps font KB at 128, and enforces custom budgets', () => {
    const html = `
      <script defer src="/a.js"></script>
      <script async src="/b.js"></script>
      <style>
        @font-face { src: url(/1.woff2); }
        @font-face { src: url(/2.woff2); }
        @font-face { src: url(/3.woff2); }
        @font-face { src: url(/4.woff2); }
        @font-face { src: url(/5.woff2); }
      </style>
    `;
    const res = auditPerformanceBudget(html, { script: 50, font: 100 });
    const byType = Object.fromEntries(res.checks.map((c) => [c.resourceType, c]));

    assert.deepEqual(res.loafRisks, []);
    assert.equal(byType.script.actualKb, 96);
    assert.equal(byType.script.status, 'OVER');
    assert.equal(byType.font.actualKb, 128);
    assert.equal(byType.font.status, 'OVER');
    assert.equal(res.isPassing, false);
    assert.equal(
      res.lighthouseBudgetJson[0].resourceSizes.find((r) => r.resourceType === 'script').budget,
      50,
    );
  });
});

describe('auditThirdParties', () => {
  it('returns 100 GOOD with zero origins for empty or same-origin/special-scheme HTML', () => {
    const sameOriginHtml = `
      <script src="/local.js"></script>
      <script src="https://example.com/app.js"></script>
      <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
      <img src="blob:https://example.com/1234">
      <link rel="stylesheet" href="#inline">
    `;
    const res = auditThirdParties(sameOriginHtml, 'https://example.com');
    assert.equal(res.origin, 'https://example.com');
    assert.equal(res.externalCount, 0);
    assert.equal(res.distinctOrigins, 0);
    assert.equal(res.weightKb, 0);
    assert.equal(res.insecureCount, 0);
    assert.equal(res.blockingOrigins, 0);
    assert.equal(res.score, 100);
    assert.equal(res.rating, 'GOOD');
    assert.deepEqual(res.origins, []);
    assert.deepEqual(res.issues, []);
  });

  it('classifies third-party origins, mixed content, blocking posture, srcset, and font origins', () => {
    const html = `
      <link rel="preconnect" href="https://cdn.safe.example">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
      <script src="http://insecure.example/track.js"></script>
      <script defer src="https://cdn.safe.example/lib.js"></script>
      <img srcset="https://img.example/hero-2x.webp 2x">
      <iframe src="https://embed.example/player"></iframe>
    `;
    const res = auditThirdParties(html, 'https://mysite.example');

    assert.equal(res.insecureCount, 1);
    assert.equal(res.insecure[0].host, 'insecure.example');
    assert.equal(res.insecure[0].kind, 'script');

    const byHost = Object.fromEntries(res.origins.map((o) => [o.host, o]));
    assert.equal(byHost['insecure.example'].blocking, true);
    assert.equal(byHost['insecure.example'].insecure, true);
    assert.equal(byHost['cdn.safe.example'].blocking, false);
    assert.deepEqual(byHost['cdn.safe.example'].kinds, ['script', 'stylesheet']);
    assert.equal(byHost['img.example'].blocking, false);
    assert.equal(byHost['embed.example'].blocking, true);
    assert.ok(byHost['fonts.googleapis.com'].kinds.includes('font'));
    assert.ok(byHost['fonts.gstatic.com'].kinds.includes('font'));

    assert.ok(res.issues.some((i) => i.id === 'mixed-content' && i.severity === 'CRITICAL'));
    assert.ok(res.issues.some((i) => i.id === 'third-party-blocking' && i.severity === 'WARNING'));
    assert.ok(res.issues.some((i) => i.id === 'third-party-bloat'));
    assert.ok(res.score < 90);
    // Origins sorted descending by resource count
    for (let i = 1; i < res.origins.length; i += 1) {
      assert.ok(res.origins[i - 1].count >= res.origins[i].count);
    }
  });

  it('flags third-party-weight over 700 KB and falls back safely on invalid origin URL', () => {
    const heavyFrames = Array.from(
      { length: 7 },
      (_, i) => `<iframe src="https://vendor${i}.example/widget"></iframe>`,
    ).join('');
    const heavy = auditThirdParties(heavyFrames, 'https://mysite.example');
    assert.ok(heavy.weightKb > 700);
    assert.ok(heavy.issues.some((i) => i.id === 'third-party-weight'));

    const origError = console.error;
    console.error = () => {};
    try {
      const invalid = auditThirdParties('<script src="https://cdn.example/a.js"></script>', 'not a valid url');
      assert.equal(invalid.score, 100);
      assert.equal(invalid.rating, 'GOOD');
      assert.equal(invalid.externalCount, 0);
      assert.deepEqual(invalid.origins, []);
    } finally {
      console.error = origError;
    }
  });
});

describe('auditBfcache', () => {
  it('marks clean or empty HTML as eligible with score 100 and provides instrumentation snippet', () => {
    const clean = `<!DOCTYPE html><html><head>
      <link rel="prefetch" href="/next-a.js">
      <link rel="prefetch" href="/next-b.js">
    </head><body>
      <iframe src="/same-origin-frame"></iframe>
      <iframe src="https://partner.example/frame" allow="fullscreen"></iframe>
      <script>window.addEventListener('pagehide', () => {});</script>
    </body></html>`;

    const res = auditBfcache(clean, 'https://example.com');
    assert.equal(res.bfcacheVersion, '2.9.0');
    assert.equal(res.baseUrl, 'https://example.com');
    assert.equal(res.eligible, true);
    assert.equal(res.score, 100);
    assert.equal(res.rating, 'GOOD');
    assert.equal(res.evictorCount, 0);
    assert.deepEqual(res.evictors, []);
    assert.match(res.snippet, /pagehide/);
    assert.match(res.snippet, /pageshow/);
    assert.match(res.snippet, /event\.persisted/);

    const empty = auditBfcache(null);
    assert.equal(empty.eligible, true);
    assert.equal(empty.score, 100);
  });

  it('detects all 7 bfcache evictor categories with exact penalty weights and severity counts', () => {
    const hostile = `<!DOCTYPE html><html><head>
      <link rel="prefetch" href="/dup.js">
      <link rel="prefetch" href="/dup.js">
    </head><body>
      <iframe src="https://thirdparty.example/ad"></iframe>
      <iframe src="http://[::invalid"></iframe>
      <script>
        window.onunload = function() {};
        window.addEventListener('beforeunload', () => {});
        const db = open('indexeddb');
        const ch = new BroadcastChannel('sync');
        const w = new Worker('/worker.js');
      </script>
    </body></html>`;

    const res = auditBfcache(hostile, 'https://example.com');
    assert.equal(res.eligible, false);
    assert.equal(res.evictorCount, 7);
    assert.equal(res.criticalCount, 2);
    assert.equal(res.warningCount, 2);
    assert.equal(res.deferredCount, 3);
    // 100 - (18 + 14 + 6 + 10 + 8 + 8 + 4) = 32
    assert.equal(res.score, 32);
    assert.equal(res.rating, 'POOR');

    const ids = new Set(res.evictors.map((e) => e.id));
    assert.deepEqual(ids, new Set([
      'unload-listener',
      'beforeunload-listener',
      'unrestored-handle',
      'cross-origin-iframe',
      'broadcast-channel',
      'worker-lifetime',
      'duplicate-prefetch',
    ]));
  });

  it('classifies GOOD vs NEEDS_IMPROVEMENT rating bands and detects attachEvent/SharedWorker variants', () => {
    const minor = `<script>const ch = new BroadcastChannel('tab');</script>`;
    const minorRes = auditBfcache(minor);
    assert.equal(minorRes.eligible, false);
    assert.equal(minorRes.score, 92);
    assert.equal(minorRes.rating, 'GOOD');

    const mid = `<script>window.attachEvent('onunload', fn); const sw = new SharedWorker('/sw.js');</script>`;
    const midRes = auditBfcache(mid);
    assert.equal(midRes.score, 74);
    assert.equal(midRes.rating, 'NEEDS_IMPROVEMENT');
    assert.ok(midRes.evictors.some((e) => e.id === 'unload-listener'));
    assert.ok(midRes.evictors.some((e) => e.id === 'worker-lifetime'));
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CWV_VERSION,
  DEFAULT_SAMPLE_HTML,
  auditHtml,
  transformHtml,
  compareDiff,
  generateSpeculationRules,
  auditPerformanceBudget,
  auditThirdParties,
  auditBfcache,
} from '../src/utils/cwvSpeedEngine.js';

test('cwvSpeedEngine version is 2.9.0 and default sample contains zero banned hype words', () => {
  assert.equal(CWV_VERSION, '2.9.0');
  assert.ok(!/next-gen|revolutionary|world-class|cutting-edge/i.test(DEFAULT_SAMPLE_HTML));
});

test('auditHtml differentiates mobile vs desktop latency and detects bottlenecks', () => {
  const mob = auditHtml(DEFAULT_SAMPLE_HTML, 'mobile');
  const desk = auditHtml(DEFAULT_SAMPLE_HTML, 'desktop');
  assert.ok(mob.metrics.lcp.value > desk.metrics.lcp.value);
  assert.ok(mob.metrics.ttfb.value > desk.metrics.ttfb.value);
  assert.ok(mob.issues.length >= 4);
});

test('transformHtml scopes defer strictly to <head> and improves CWV score', () => {
  const htmlWithBodyScript = DEFAULT_SAMPLE_HTML.replace(
    '</body>',
    '  <script src="/assets/body-widget.js"></script>\n</body>',
  );
  const { transformed } = transformHtml(htmlWithBodyScript);
  assert.ok(transformed.includes('<script defer src="/assets/app-main.js">'));
  assert.ok(transformed.includes('<script src="/assets/body-widget.js"></script>'));
  assert.ok(transformed.includes('display=swap'));
  assert.ok(transformed.includes('fetchpriority="high"'));

  const diff = compareDiff(htmlWithBodyScript, transformed, 'mobile');
  assert.ok(diff.scoreDelta > 0);
  assert.ok(diff.resolvedCount >= 3);
});

test('compareDiff returns exact 0 deltas for identical HTML documents', () => {
  const same = '<!DOCTYPE html><html><head><title>Same</title></head><body><h1>Same</h1></body></html>';
  const diff = compareDiff(same, same, 'mobile');
  assert.equal(diff.scoreDelta, 0);
  assert.equal(diff.metricDeltas.lcp.delta, 0);
  assert.equal(diff.metricDeltas.cls.delta, 0);
  assert.equal(diff.metricDeltas.inp.delta, 0);
  assert.equal(diff.metricDeltas.fcp.delta, 0);
  assert.equal(diff.metricDeltas.ttfb.delta, 0);
  assert.equal(diff.resolvedCount, 0);
});

test('generateSpeculationRules excludes /checkout and /logout while prerendering /docs', () => {
  const spec = generateSpeculationRules(DEFAULT_SAMPLE_HTML, 'https://example.com', 'balanced');
  assert.ok(spec.prerender.includes('/docs'));
  assert.ok(spec.excluded.includes('/checkout'));
  assert.ok(spec.excluded.includes('/logout'));
  assert.ok(spec.scriptTag.includes('type="speculationrules"'));
});

test('auditPerformanceBudget flags synchronous LoAF blockers and outputs Lighthouse budget.json', () => {
  const bud = auditPerformanceBudget(DEFAULT_SAMPLE_HTML);
  assert.equal(bud.loafRisks.length, 2);
  assert.equal(bud.lighthouseBudgetJson[0].path, '/*');
});

test('auditThirdParties isolates external origins, kinds, and same-origin filtering', () => {
  const html = `<!DOCTYPE html><html><head>
    <script src="https://cdn.example.com/analytics-heavy.js"></script>
    <script src="https://bothird.dom/tag.js" async></script>
    <link rel="stylesheet" href="/assets/app.css">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Inter">
  </head><body><img src="https://imgs.example.net/x.png"></body></html>`;
  const r = auditThirdParties(html, 'https://example.com');
  assert.ok(r.distinctOrigins >= 3); // cdn.example.com, bothird.dom, fonts.googleapis.com, imgs.example.net
  assert.ok(r.externalCount >= 4);
  assert.ok(r.origins.every((o) => o.host !== 'example.com')); // same-origin /assets excluded
  assert.ok(!r.origins.some((o) => o.kinds.includes('stylesheet') && o.host === 'example.com'));
  assert.ok(r.origins.some((o) => o.host === 'cdn.example.com' && o.kinds.includes('script') && o.blocking));
  assert.ok(r.origins.some((o) => o.host === 'bothird.dom' && !o.blocking)); // async => non-blocking
  assert.ok(r.origins.some((o) => o.host === 'imgs.example.net' && o.kinds.includes('image')));
});

test('auditThirdParties flags insecure http:// mixed content as a CRITICAL issue and penalizes score', () => {
  const insecureHtml = `<!DOCTYPE html><html><head>
    <script src="http://trackers.dom/pixel.js"></script>
  </head><body></body></html>`;
  const r = auditThirdParties(insecureHtml, 'https://example.com');
  assert.equal(r.insecureCount, 1);
  assert.equal(r.insecure[0].host, 'trackers.dom');
  assert.equal(r.insecure[0].origin, 'http://trackers.dom');
  assert.ok(r.issues.some((i) => i.id === 'mixed-content' && i.severity === 'CRITICAL'));
  assert.ok(r.score < 100);
});

test('auditThirdParties returns a clean 100/100 GOOD report for dependency-free same-origin HTML', () => {
  const clean = `<!DOCTYPE html><html><head>
    <link rel="stylesheet" href="/styles.css">
    <script src="/app.js" defer></script>
  </head><body><img src="/hero.png" alt="hero" width="1280" height="720"></body></html>`;
  const r = auditThirdParties(clean, 'https://example.com');
  assert.equal(r.externalCount, 0);
  assert.equal(r.distinctOrigins, 0);
  assert.equal(r.insecureCount, 0);
  assert.equal(r.score, 100);
  assert.equal(r.rating, 'GOOD');
  assert.equal(r.issues.length, 0);
});

test('auditThirdParties detects Google Fonts by hostname and estimates payload weight', () => {
  const r = auditThirdParties(DEFAULT_SAMPLE_HTML, 'https://example.com');
  assert.ok(r.distinctOrigins >= 2); // cdn.example.com + fonts.googleapis.com
  assert.ok(r.origins.some((o) => o.host === 'fonts.googleapis.com' && o.kinds.includes('font')));
  assert.ok(r.weightKb > 0);
});

// --- Back/Forward Cache (bfcache) Preflight ---

test('auditBfcache flags unload + beforeunload listeners as CRITICAL evictors', () => {
  const html = `<!DOCTYPE html><html><head>
    <script>
      window.addEventListener('unload', function () {});
    </script>
    <script>
      window.onbeforeunload = function () { return 'bye'; };
    </script>
  </head><body></body></html>`;
  const r = auditBfcache(html, 'https://example.com');
  assert.equal(r.eligible, false);
  assert.ok(r.score < 70);
  assert.ok(r.evictors.some((e) => e.id === 'unload-listener' && e.severity === 'CRITICAL'));
  assert.ok(r.evictors.some((e) => e.id === 'beforeunload-listener' && e.severity === 'CRITICAL'));
  assert.ok(r.criticalCount >= 2);
});

test('auditBfcache flags cross-origin iframes without allow as WARNING', () => {
  const html = `<!DOCTYPE html><html><head></head><body>
    <iframe src="https://widgets.thirdparty.com/embed"></iframe>
    <iframe src="/same-origin-panel.html"></iframe>
  </body></html>`;
  const r = auditBfcache(html, 'https://example.com');
  assert.ok(!r.eligible);
  const cross = r.evictors.find((e) => e.id === 'cross-origin-iframe');
  assert.ok(cross);
  assert.equal(cross.severity, 'WARNING');
});

test('auditBfcache tolerates same-origin iframes and lazy cross-origin with allow', () => {
  const html = `<!DOCTYPE html><html><head></head><body>
    <iframe src="/embed.html"></iframe>
    <iframe src="https://cdn.example.com/gadget.html" loading="lazy" allow="clipboard-write"></iframe>
  </body></html>`;
  const r = auditBfcache(html, 'https://example.com');
  assert.ok(!r.evictors.some((e) => e.id === 'cross-origin-iframe'));
  assert.equal(r.score, 100);
  assert.equal(r.rating, 'GOOD');
  assert.equal(r.eligible, true);
});

test('auditBfcache returns an instrumented snippet referencing pagehide/pageshow/persisted', () => {
  const r = auditBfcache('<html><head></head><body></body></html>', 'https://example.com');
  assert.ok(r.snippet.includes('pagehide'));
  assert.ok(r.snippet.includes('pageshow'));
  assert.ok(r.snippet.includes('persisted'));
  assert.ok(r.snippet.includes('back_forward'));
});

test('auditBfcache deduplicates duplicate rel=prefetch hints', () => {
  const html = `<!DOCTYPE html><html><head>
    <link rel="prefetch" href="/next">
    <link rel="prefetch" href="/next">
    <link rel="prefetch" href="/other">
  </head><body></body></html>`;
  const r = auditBfcache(html, 'https://example.com');
  const dup = r.evictors.find((e) => e.id === 'duplicate-prefetch');
  assert.ok(dup);
  assert.equal(dup.severity, 'WARNING');
  assert.ok(dup.evidence.includes('/next'));
});

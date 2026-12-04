/**
 * Zoth Studio v2 — PWA Manifest Builder LIVE Installability Audit — unit tests
 * Covers the security/utility invariants of auditPwaManifest():
 *   - cosmetic score inflation is impossible (no hardcoded pass for the three
 *     former fake checks: 192/512 icons, maskable purpose, offline fallback)
 *   - a manifest with missing icons / bad purposes / non-covering scope FAILS
 *   - icon src/type sanity is enforced (root-relative src, image/* type)
 *   - the offline-navigation fallback check only passes when the SW actually
 *     wires OFFLINE_FALLBACK into a navigate-mode fetch handler
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { auditPwaManifest, PWA_MANIFEST_AUDIT_CHECK_COUNT } from '../src/utils/pwaManifestAudit.js';

const goodManifest = {
  name: 'Shop', short_name: 'Shop',
  start_url: '/', scope: '/',
  display: 'standalone', orientation: 'any',
  theme_color: '#0ea5e9', background_color: '#0f172a',
  lang: 'en-US', dir: 'ltr',
  icons: [
    { src: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icons/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
};

const goodSw = `const OFFLINE_FALLBACK = '/offline.html';
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.match(event.request).then((cached) => {
    const fetchPromise = fetch(event.request).then((r) => r).catch(() => {
      if (event.request.mode === 'navigate') { return caches.match(OFFLINE_FALLBACK); }
    });
    return cached || fetchPromise;
  }));
});`;

function nameOf(obj, title) { return obj.checks.find((c) => c.title === title); }

test('fully-correct manifest + SW is installable and scores 100', () => {
  const a = auditPwaManifest(goodManifest, goodSw);
  assert.equal(a.version, '2.6.0');
  assert.equal(a.total, PWA_MANIFEST_AUDIT_CHECK_COUNT);
  assert.equal(a.score, 100);
  assert.equal(a.installable, true);
  assert.equal(a.passed, 11);
});

test('T1: 192x192 icon check is LIVE (no hardcoded pass)', () => {
  const bad = { ...goodManifest, icons: [{ src: '/i/512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] };
  const a = auditPwaManifest(bad, goodSw);
  assert.equal(nameOf(a, '192x192 root-relative icon declared').pass, false);
  assert.equal(nameOf(a, '512x512 root-relative icon declared').pass, true);
  assert.equal(a.installable, false);
});

test('T2: maskable purpose check is LIVE (no hardcoded pass)', () => {
  const bad = { ...goodManifest, icons: goodManifest.icons.map((i) => ({ ...i, purpose: 'any' })) };
  const a = auditPwaManifest(bad, goodSw);
  assert.equal(nameOf(a, 'Advanced maskable icon purpose declared').pass, false);
  assert.equal(a.installable, false);
});

test('T3: offline fallback check is LIVE (no hardcoded pass)', () => {
  const badSw = `const OFFLINE_FALLBACK = '/offline.html';
self.addEventListener('fetch', (event) => { event.respondWith(caches.match(event.request)); });`; // no navigate wiring
  const a = auditPwaManifest(goodManifest, badSw);
  assert.equal(nameOf(a, 'ServiceWorker registers offline navigation fallback').pass, false);
  assert.equal(a.installable, false);
});

test('T4: scope that does not cover start_url fails the new coverage check', () => {
  const bad = { ...goodManifest, scope: '/app/', start_url: '/' };
  const a = auditPwaManifest(bad, goodSw);
  assert.equal(nameOf(a, 'Scope covers start_url').pass, false);
  assert.equal(a.installable, false);
});

test('T5: absolute (external) icon src is rejected, image/* type is enforced', () => {
  const badAbs = { ...goodManifest, icons: [{ src: 'https://cdn.example.com/i.png', sizes: '192x192', type: 'image/png', purpose: 'any' }] };
  const a1 = auditPwaManifest(badAbs, goodSw);
  assert.equal(nameOf(a1, 'All icon srcs root-relative').pass, false);
  const badType = { ...goodManifest, icons: goodManifest.icons.map((i, n) => (n === 0 ? { ...i, type: 'application/octet-stream' } : i)) };
  const a2 = auditPwaManifest(badType, goodSw);
  assert.equal(nameOf(a2, 'Icon media types are image/*').pass, false);
});

test('T6: malformed / non-object manifest is fail-closed (never a false 100% installable)', () => {
  const a = auditPwaManifest(null, goodSw);
  assert.equal(a.installable, false, 'a null manifest must never be reported installable');
  assert.equal(a.total, 11);
  // the three former HARDCODED-true checks must now FAIL on an empty manifest
  assert.equal(nameOf(a, '192x192 root-relative icon declared').pass, false);
  assert.equal(nameOf(a, '512x512 root-relative icon declared').pass, false);
  assert.equal(nameOf(a, 'Advanced maskable icon purpose declared').pass, false);
  const a2 = auditPwaManifest(goodManifest); // no SW -> SW-dependent check is skipped, not failed
  assert.equal(a2.total, 10);
  assert.equal(a2.passed, 10);
  assert.equal(a2.installable, true);
});

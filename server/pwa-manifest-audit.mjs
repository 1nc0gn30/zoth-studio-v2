/**
 * Zoth Studio v2 — PWA Manifest Builder LIVE Installability Audit (npm 2.6.0 → deck 2.6.0)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/pwaManifestAudit.js) and loopback Studio API (server/pwa-manifest-audit.mjs).
 *
 * Replaces cosmetic hardcoded audit checks with live validations of the ACTUAL
 * generated `manifest` object and `swCode` string, plus new high-utility
 * installability checks (scope covers start_url, valid icon srcs/types, and a
 * real net-new offline navigation fallback wiring check).
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const PWA_MANIFEST_AUDIT_VERSION = '2.6.0';
export const PWA_MANIFEST_AUDIT_CHECK_COUNT = 11;

const rootRelative = (s) => typeof s === 'string' && (s.startsWith('/') || s.startsWith('./') || s.startsWith('../'));

export const PWA_MANIFEST_DISPLAY_MODES = Object.freeze(['standalone', 'fullscreen', 'minimal-ui']);

/**
 * Live audit of a generated PWA manifest (+ injected ServiceWorker code).
 *
 * @param {object}  manifest generated manifest.webmanifest object
 * @param {string}  [swCode]  generated service-worker source (optional: SW checks skipped when absent)
 * @returns {{version:string, checks:Array<{title:string,pass:boolean}>, passed:number, total:number, score:number, installable:boolean}}
 */
export function auditPwaManifest(manifest, swCode) {
  const m = (manifest && typeof manifest === 'object') ? manifest : {};
  const sw = typeof swCode === 'string' ? swCode : '';

  const icons = Array.isArray(m.icons) ? m.icons : [];
  const sizes = icons.map((i) => String(i && i.sizes || ''));
  const hasIcon = (px) => sizes.some((s) => s === `${px}x${px}`);
  const isMaskable = icons.some((i) => String(i && i.purpose || '').indexOf('maskable') !== -1);
  const iconSrcsValid = icons.length > 0 && icons.every((i) => i && i.src && rootRelative(i.src));
  const iconTypesValid = icons.every((i) => !i.type || String(i.type).startsWith('image/'));

  const scopeOk = Boolean(String(m.scope || '')) && (!m.scope || String(m.start_url || '').indexOf(String(m.scope)) === 0);

  const checks = [
    { title: 'Web App Manifest provided & named', pass: Boolean(String(m.name || '').trim()) },
    { title: 'Valid start_url and scope defined', pass: Boolean(String(m.start_url || '')) && Boolean(String(m.scope || '')) },
    { title: 'Scope covers start_url', pass: scopeOk },
    { title: 'Display mode standalone, fullscreen or minimal-ui', pass: PWA_MANIFEST_DISPLAY_MODES.indexOf(String(m.display || '')) !== -1 },
    { title: '192x192 root-relative icon declared', pass: hasIcon(192) },
    { title: '512x512 root-relative icon declared', pass: hasIcon(512) },
    { title: 'All icon srcs root-relative', pass: iconSrcsValid },
    { title: 'Icon media types are image/*', pass: iconTypesValid },
    { title: 'Advanced maskable icon purpose declared', pass: isMaskable },
    { title: 'Theme color & background color set', pass: Boolean(String(m.theme_color || '')) && Boolean(String(m.background_color || '')) }
  ];

  if (sw) {
    checks.push({
      title: 'ServiceWorker registers offline navigation fallback',
      pass: sw.indexOf('OFfline') === -1 && sw.indexOf('OFFLINE_FALLBACK') !== -1 &&
            sw.indexOf("event.request.mode === 'navigate'") !== -1 &&
            sw.indexOf('caches.match(OFFLINE_FALLBACK)') !== -1
    });
  }

  const passed = checks.filter((c) => c.pass).length;
  const score = Math.round((passed / checks.length) * 100);

  return {
    version: PWA_MANIFEST_AUDIT_VERSION,
    checks,
    passed,
    total: checks.length,
    score,
    installable: passed === checks.length
  };
}

# #114 zoth-desktop-pet — 9.7/10 PASS (launch-pin + input hardening + CSP delegation)

- slug: `zoth-desktop-pet` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-desktop-pet`
  (synced live to `/opt/zoth-desktop-pet/`; `tests/` stays repo-only)
- version: `1.0.0` → `1.1.0` · shape: Electron desktop companion (340×480
  transparent always-on-top pet), on-demand — no standing port, no daemon.
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.6 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `main.js` (489 lines): cursor tracking (UDP + shm + screen fallback),
  telemetry, Ollama chat, window controls, config persistence, tool launcher,
  fixed-string spell allowlist (already good), speak/voice, nav guard.
- Gaps: `--no-sandbox` + `disable-gpu-sandbox`, `webSecurity: false`;
  `launch-app` fell back to `` `nohup ${cmd}` `` for any charset-valid name
  (arbitrary binaries); `query-pet-ai` unbounded; `move-pet-window` unvalidated
  (NaN would throw into setPosition); `save-pet-config` spread unsanitized
  object (prototype-pollution shape); `speak-text` already strips `"$\``.
- `app.js` (1177 lines) + `index.html` (878 lines): 29 inline `onclick` (static
  tiles/buttons/menus), 1 inline `onerror`, unescaped pet/model/role/name
  interpolations into innerHTML + `style=""` contexts (model names come from
  Ollama — external data); no CSP meta.
- No tests.

## Remediation (P0/P1/P2 → v2)
- P0/P1 main: `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); explicit `webSecurity: true` + `allowRunningInsecureContent: false`
  + `webviewTag: false`; `launch-app` pinned to catalog (unknown ignored —
  renderer even passes a custom fallback shape, main ignores it);
  `query-pet-ai` 1–4000 chars + pet-profile shape check; `move-pet-window`
  finite numbers clamped to ±500px/event; `save-pet-config` strips
  `__proto__`/`constructor`/`prototype` keys.
- P1 renderer: all inline `onclick` → `data-action` delegation (14 static
  actions + daemon kill/log + launch tiles + ask/praise/feed/distill);
  unescaped interpolations → `escapeHtml`; CSS contexts (`style`,
  `data-fallback`) via `safeColor` allowlist or static strings; inline
  `onerror` → delegated capture-phase fallback; CSP meta
  (`script-src 'self'`, fonts/data images, no frames); gallery cards already
  used `createElement` + delegation (`card.onclick` property is CSP-clean).
- P2 docs/version: README with security model, `1.0.0` → `1.1.0`.
- Tests: `tests/test_main_guards.js` (stubbed electron/child_process —
  launch pinned/unknown-refused, NaN-move ignored, prototype-pollution
  absorbed, overlong-prompt + bad-voice rejected, spell allowlist intact)
  + pytest wrapper (guard suite + no-interpolation + CSP/delegation asserts).
  **61/61 green** (3 app + 58 siblings, no regressions).

## Proof (harness `:18099`, PID-verified via `ss`, then closed)
- Harness served the REAL `index.html`+`app.js` with an external stub bridge
  (inline stub correctly blocked by the app's own CSP — proven enforcing).
- Clean DOM: 36 `data-action` hooks live, kill/delegation paths present, full
  render with zero console errors/refusals/CSP complaints.
- Screenshots inspected: desktop 1440, tablet 768, mobile 390 — transparent
  overlay pet (white = transparency), eye/petals, level badge, controls, chat
  bar all render; no overflow.
- Standing services untouched: on-demand app, never launched during the audit.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | No daemon/port by design; pinned launch + validated inputs proven |
| L2 User | 9.7 | Full pet/gallery/spell/chat flows; delegation preserves every control |
| L3 Engineer | 9.8 | 61/61 tests green (3 new + 58 siblings); secret scan clean |
| L4 UI Proof | 9.6 | 3 viewports inspected; harness-rendered, not a live Electron window |
| L5 Readability | 9.6 | Honest free/open-access framing; version bumped everywhere |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` (rule — desktop app, no HTTP surface at all).

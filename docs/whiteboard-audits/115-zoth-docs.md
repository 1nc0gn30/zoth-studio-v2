# #115 zoth-docs — 9.6/10 PASS (Node removed from renderer + CSP + responsive)

- slug: `zoth-docs` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-docs`
  (synced live to `/opt/zoth-docs/`; `tests/` stays repo-only)
- version: `1.0.0` → `1.1.0` · shape: Electron offline docs codex (static page,
  zero IPC, zero network), on-demand — no standing port, no daemon.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.7 · L3 9.7 · L4 9.6 · L5 9.5.

## Baseline (v1 read-only, no writes)
- `main.js` (87 lines): the worst Electron posture in the marathon so far —
  `nodeIntegration: true` + `contextIsolation: false` (full Node in the
  renderer; the file's own nav-guard comment admits the RCE shape), plus
  `--no-sandbox` + `disable-gpu-sandbox`, no explicit webSecurity.
- `index.html` (983 lines): static knowledge codex, one inline `<script>`
  (~70 lines: nav/filter, ASCII kernel synth, clipboard), 24 inline
  `onclick`, zero Node API usage anywhere (verified by grep — safe to lock
  down with no functional change), no CSP.
- No tests.

## Remediation (P0/P1/P2 → v2)
- P0 renderer: `nodeIntegration: false`, `contextIsolation: true`,
  `webSecurity: true` + `allowRunningInsecureContent: false` + `webviewTag:
  false`; `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); nav guard retained.
- P1 page: inline script extracted to `codex.js`; all 24 `onclick` converted
  to `data-action` delegation (ascii-mode, ascii-copy, copy, nav handled by
  the page's existing `addEventListener` paths or the new dispatcher);
  dead global `copy()` (implicit-`event` footgun) removed in favor of the
  explicit `copyText(text, btn)`; CSP meta (`script-src 'self'`, fonts/data
  images, no frames/connect); old clipboard path preserved.
- P2 responsive: fixed 320px sidebar overflowed at 390px viewports — added a
  720px stacking query (column layout, capped sidebar, reduced padding),
  re-shot and verified.
- Tests: `tests/test_main_guards.js` (stubbed electron — window prefs +
  sandbox flags asserted) + pytest wrapper (guard suite + CSP/delegation +
  no-Node-in-page asserts). **8 passed** (2 app + 6 siblings rerun).
- Version `1.0.0` → `1.1.0`; README with security model.

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- Screenshots inspected: desktop 1440 (nav, search, live ASCII kernel,
  delegated mode buttons), tablet 768, mobile 390 (stacked post-fix, no
  overflow) — all with `--enable-logging=stderr` and **zero console
  errors/violations**.
- No live occupant existed or was touched (on-demand app, never launched;
  `node --check` on both scripts, real page JS executes in-browser).
- Standing services untouched: no Electron launch, no daemon interaction.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | No daemon/port by design; renderer unprivileged, sandbox on |
| L2 User | 9.7 | Full codex/search/synth flows; every control still dispatches |
| L3 Engineer | 9.7 | 8/8 tests green; no Node API in page (verified); README accurate |
| L4 UI Proof | 9.6 | 3 viewports inspected; mobile overflow found and fixed |
| L5 Readability | 9.5 | Honest offline framing; extraction keeps page readable |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — desktop app, no HTTP surface at all).

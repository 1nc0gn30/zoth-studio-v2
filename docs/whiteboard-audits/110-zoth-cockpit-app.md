# #110 zoth-cockpit-app — 9.7/10 PASS (kill-gate + launch-pin + CSP hardening)

- slug: `zoth-cockpit-app` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-cockpit-app`
  (synced live to `/opt/zoth-cockpit-app/`; `tests/` stays repo-only)
- version: `2.5.0` → `2.6.0` · shape: Electron desktop OS app, on-demand via desktop launcher —
  no standing port, no daemon, no studio `/tools` route (like #098/#099, correctly absent).
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.6 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `main.js` (972 lines): full telemetry sampler (`/proc`, `ps`, network), 14-daemon
  supervisor with fixed shell start/stop/log commands, 21-agent pantheon dispatch,
  reality-mode switching, process termination, tool launcher; preload already
  allowlisted (SEND 3 / INVOKE 7 / RECEIVE 1).
- Gaps: `--no-sandbox` + `disable-gpu-sandbox`, `webSecurity: false`, no
  navigation guard beyond the shared file-only one; `launch-tool` fell back to
  `` `nohup ${toolId} …` `` for any charset-valid name (arbitrary binaries);
  `kill-process` accepted **any PID > 1** — including OBS, init, systemd, and
  every standing daemon (renderer-side greying is UX only, no main-side check);
  `dispatch-agent-prompt` unbounded; `switch-reality-mode` charset-gated
  (already fine).
- `app.js` (861 lines) + `index.html` (1739 lines): 29 inline `onclick` (17
  static tiles/modes + kill/daemon templates), 1 inline `onerror`, unescaped
  daemon/agent/model/role interpolations (agent model names come from Ollama —
  external data), no CSP meta.

## Remediation (P0/P1/P2 → v2)
- P0 kill gate: new `isProtectedPid` — PID ≤ 1, self, and `/proc`-verified
  comm/cmdline against a protected set (init, display stack, OBS, broadcast
  chain, standing daemons, cockpit/Electron itself; unreadable PIDs fail
  closed) — `kill-process` refuses with `Protected process` before any signal.
  Verified live-shape via stubbed `/proc` (sleep killable, obs/cockpit/dead
  PIDs refused, zero exec).
- P0 launch pin: unknown ids rejected; only the 17-entry catalog map spawns
  (fixed strings, no interpolation anywhere).
- P1 Electron: `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); explicit `webSecurity: true` + `allowRunningInsecureContent: false`
  + `webviewTag: false`; loopback-only will-navigate/will-redirect guards +
  window-open handler.
- P1 renderer: all 29 inline handlers → `data-action` delegation (kill,
  daemon start/restart/stop/logs, mode tiles, tool tiles), inline `onerror` →
  delegated capture-phase fallback, `escapeHtml` on every dynamic interpolation
  + safe `cadre-*` class token + escaped `data-*` attributes; CSP meta
  (`script-src 'self'`, fonts/data/images, no frames); page badge `2.5.0` →
  `2.6.0` to match package.
- P2: prompt cap 4000 + agent-id length gate; README with security model.
- Tests: `tests/test_main_guards.js` (node, stubbed electron/child_process +
  `/proc`-proxy fs that persists past require — the plain property-patch
  pattern silently stops working after module load) + pytest wrapper
  (guard suite + no-interpolation + CSP/delegation asserts). **55 passed**
  (3 app + 52 siblings, no regressions).

## Proof (harness `:18099`, never a live window; no standing Electron existed)
- Harness served the REAL `index.html`+`app.js` with an external stub bridge
  (inline stub correctly blocked by the app's own CSP — proven enforcing).
- Clean DOM: 2 kill buttons (pid 101 enabled, pid 102 cockpit DISABLED),
  6 daemon action buttons, 1 agent card, all delegation attributes present,
  zero console errors end-to-end (stub gaps fixed iteratively, all failures
  were harness-side, never app-side).
- Screenshots inspected: desktop 1440 (dials, kill table with dimmed
  protected row, specs), tablet 768, mobile 390 (stacked, no overflow).
- Standing services untouched: on-demand app, never launched during the audit.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | No daemon/port by design; kill-gate + pinned launch proven live-shape |
| L2 User | 9.7 | Full telemetry/daemon/agent flows; protected rows honestly dimmed |
| L3 Engineer | 9.8 | 55/55 tests green; secret scan clean; README documents model |
| L4 UI Proof | 9.6 | 3 viewports inspected; harness-rendered, not a live Electron window |
| L5 Readability | 9.6 | Honest Ring/authority copy kept; version bumped everywhere |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` (rule — desktop app, no HTTP surface at all).

# #121 zoth-ghost-app — 9.6/10 PASS (spoof-gate + CSP delegation)

- slug: `zoth-ghost-app` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-ghost-app`
  (synced live to `/opt/zoth-ghost-app/`; `tests/` stays repo-only)
- version: `4.0.0` → `4.1.0` · shape: Electron privacy console (Tor cloak,
  AnonSurf status, MAC spoofing, panic scrub, circuit rotation, interface
  inventory), on-demand — no standing port, no daemon (the system
  `zoth-ghost.service` stays `inactive` unless the owner enables it).
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.6 · L3 9.7 · L4 9.6 · L5 9.5.

## Baseline (v1 read-only, no writes)
- `main.js` (181 lines): fixed-string actions (start/stop/circuit/panic/log/offline status),
  validated `spoof-mac` (charset gate), offline-first state (Tor-gated fetch
  with silent fallback), Tor `check.torproject.org` probes.
- Gaps: `--no-sandbox` + `disable-gpu-sandbox`, no explicit webSecurity;
  spoof gate lacked the `..` reject; renderer used `innerHTML` with
  unescaped system-enumerated interface names/MACs + an inline `onclick`
  carrying the raw name into JS (XSS substrate); 4 static inline `onclick`;
  no CSP.
- No tests.

## Remediation (P0/P1/P2 → v2)
- P1 main: `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); explicit `webSecurity: true` + `allowRunningInsecureContent: false`
  + `webviewTag: false`; spoof gate adds `..` rejection (fail-closed before
  any shell — the one remaining `${iface}` interpolation sits strictly
  behind this gate).
- P1 renderer: all 5 inline `onclick` → `data-action` delegation
  (cloak/panic/circuit/audit/spoof); interface names/MACs via `escapeHtml`;
  CSP meta (`script-src 'self'`).
- P2 docs/version: README with security model, `4.0.0` → `4.1.0`.
- Tests: `tests/test_main_guards.js` (stubbed electron/child_process/https —
  6 hostile iface names refused with zero exec, valid `wlan0` executes the
  exact fixed pipeline, fixed-string actions asserted byte-exact, offline
  state path delivers arrays) + pytest wrapper (guard suite + CSP/delegation
  asserts). **75/75 green** (3 app + 72 siblings).

## Proof (harness `:18099`, PID-verified via `ss`, then closed)
- Clean DOM: 2 iface cards rendered from stub state (one carrying an
  `<img>`/`<script>` canary name), **canary escaped as text, 0 live script
  elements**, zero console errors/refusals.
- Screenshots inspected: desktop 1440 (cloak ACTIVE, both iface cards with
  working SPOOF buttons, telemetry log), tablet 768, mobile 390 (stacked)
  — interval re-renders show live state transitions (CLEARNET variant).
- Standing services untouched: on-demand app + `inactive` system unit, both
  never started/restarted; the `zoth-ghost` system binary was only read about.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | No daemon/port by design; gated spoof + fixed actions proven live-shape |
| L2 User | 9.6 | Full cloak/scrub/spoof/audit flows; delegation preserves every control |
| L3 Engineer | 9.7 | 75/75 tests green; secret scan clean; README documents model |
| L4 UI Proof | 9.6 | 3 viewports inspected; canary proven inert; zero console errors |
| L5 Readability | 9.5 | Honest anonymous framing; gate rationale commented |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — desktop app, no HTTP surface at all).

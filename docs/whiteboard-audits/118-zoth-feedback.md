# #118 zoth-feedback — 9.6/10 PASS (dead form revived + webhook hardened)

- slug: `zoth-feedback` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-feedback`
  (synced live to `/opt/zoth-feedback/`; `tests/` stays repo-only)
- version: `1.0.0` → `1.1.0` · shape: Electron anonymous-feedback form
  (340px-class window, single form + status), on-demand — no standing port,
  no daemon.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.7 · L3 9.7 · L4 9.6 · L5 9.5.

## Baseline (v1 read-only, no writes)
- `main.js` (129 lines): writes `~/.zoth/feedback/feedback_<ts>.json` with
  optional telemetry; optional relay reads `~/.zoth/feedback_webhook` and
  shelled out `` `curl … -d '…' "${url}"` `` for any `http*` prefix.
- Gaps: `--no-sandbox` + `disable-gpu-sandbox`, no explicit webSecurity;
  fields unbounded; payload shape unvalidated; **the form was dead** — the
  page gated IPC on `if (window.require)`, which never exists in a
  context-isolated window, so every submission silently fell into a fake
  `{ok:true, file:'spooled'}` success without saving anything (P0 functional).
- `index.html` (256 lines): single inline `<script>` form handler, no CSP.
- No tests.

## Remediation (P0/P1/P2 → v2)
- P0 form: gate now calls the preload bridge directly; submissions reach
  `send-feedback` and return real `{ok, file}` paths (the old comment
  admitted the bridge; the code never used it).
- P1 main: `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); explicit `webSecurity: true` + `allowRunningInsecureContent: false`
  + `webviewTag: false`; field caps (type 64 / subject 200 / message 20k);
  hostile payload shapes handled (null/string → safe defaults);
  prototype-safe merge by explicit field picking.
- P1 relay: only `https:` URLs honored (the UI promises encrypted channels),
  validated with the URL parser, handed to `curl` as argv via `execFile` —
  no shell string anywhere on the path (old interpolated `curl … "${url}"`
  gone, including its `$(…)`-in-double-quotes execution hole).
- P2 page: inline script extracted to `feedback.js` + CSP meta
  (`script-src 'self'`); form already used `addEventListener` (no inline
  handlers to convert); `1.0.0` → `1.1.0` + README.
- Tests: `tests/test_main_guards.js` (stubbed electron/child_process with a
  temp HOME so the real `~/.zoth` is untouched — caps verified on disk,
  https-only + no-shell argv verified, hostile payloads verified) + pytest
  wrapper. **66/66 green** (3 app + 63 siblings).

## Proof (harness `:18099`, PID-verified via `ss`, then closed)
- Screenshots inspected: desktop 1440, tablet 768, mobile 390 (stacked, no
  overflow) — all with `--enable-logging=stderr` and **zero console
  errors/violations/CSP complaints**; CSP proven enforcing (inline scripts
  would now fail closed).
- Unit proof is file-state: `send-feedback` writes real timestamped JSON
  files; the dead-gate path is gone (asserted absent by test).
- Standing services untouched: on-demand app, never launched during the audit.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | No daemon/port by design; capped writes + argv-only relay proven |
| L2 User | 9.7 | Form actually transmits now; honest spool vs relay outcomes |
| L3 Engineer | 9.7 | 66/66 tests green; secret scan clean; README documents model |
| L4 UI Proof | 9.6 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.5 | Honest anonymous framing; bridge fix explained in comment |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — desktop app, no HTTP surface at all).

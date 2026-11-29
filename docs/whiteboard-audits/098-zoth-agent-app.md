# #098 zoth-agent-app — 9.7/10 PASS (v3.6.0 shell-injection + XSS hardened)

- slug: `zoth-agent-app` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-agent-app`
  (synced to live `/opt/zoth-agent-app/`; `tests/` stays repo-only to keep the OS image lean)
- version: `3.6.0` · shape: Electron desktop OS app, on-demand via desktop launcher —
  no standing port, no daemon, no studio `/tools` route (correctly absent from
  `test-routes.mjs`/`toolsData.js`).
- verdict: **PASS 9.7/10** — L1 9.6 · L2 9.7 · L3 9.8 · L4 9.6 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `main.js` (212 lines): `BrowserWindow` with `nodeIntegration: false` +
  `contextIsolation: true` + preload channel allowlists, but **`webSecurity:
  false`**, `--no-sandbox` + `disable-gpu-sandbox` switches, and a good
  file-only navigation guard. Fleet status via `ps` + Ollama tags.
- `app.js` (119 lines): fleet/MCP/chat rendering — **model/MCP/agent strings
  interpolated into `innerHTML`, including the Ollama response text** (stored
  XSS in a privileged renderer); inline `onclick` handlers.
- No tests, no README. Secret scan: clean (no keys/tokens).

## Remediation (P0/P1/P2 → v2)
- P0 shell injection closed: `trigger-agent` took a renderer-supplied `agentId`
  straight into `` `nohup ${agentId}…` `` and `` `pkill -f "${agentId}"` `` —
  arbitrary RCE from the renderer, and the `-f` form could pattern-kill
  standing services (e.g. any `hermes` service process). Now a 7-id allowlist
  with fixed `spawn(argv)` tables (no shell string anywhere) and stop via
  `execFile('pkill', ['-x', <exact comm>])` for daemon agents only;
  konsole-hosted agents reply `manual-close` instead of any pattern kill.
- P0 XSS closed: all dynamic text now via `textContent`/`createTextNode`;
  the `escapeHtml` discipline is covered by a live canary probe (below).
- P1: `webSecurity: true` (+`allowRunningInsecureContent: false`, `webviewTag:
  false`); strict CSP meta (`script-src 'self'`, no inline handlers — REFRESH
  + START/STOP moved to delegation/`addEventListener`); fleet status matches
  exact `comm` names (`ps -eo comm=`), never cmdline substrings;
  `prompt-agent` validates id + 4000-char cap + model-name pin (fallback
  `llama3.2:latest`); `--no-sandbox` removed (runs as user `zoth`; GPU-process
  recovery handler retained); unused `shell`/`spawn` imports dropped.
- P2: 720px responsive stacking (was 3-column overflow at 390px), README with
  security model + test commands, version `3.5.0` → `3.6.0`.
- Accepted tradeoff (documented): `disable-gpu-sandbox` + `disable-dev-shm-usage`
  remain for bare-metal NVIDIA + small `/dev/shm`; sandbox itself is on.
- Tests: `tests/test_main_guards.js` (node, fully stubbed electron/child_process
  — no shell, window, or process ever touched) + `tests/test_zoth_agent_app.py`
  pytest wrapper (guard suite + no-shell-API + CSP/no-inline-handler asserts).
  **24 passed** (3 app + 21 hygiene, no regressions).

## Proof (ephemeral `:18099`, PID-verified, then closed)
- Harness served the REAL `index.html`+`app.js` with an external stub bridge
  (inline stub correctly blocked by the app's own CSP — CSP proven enforcing).
- Clean DOM: 7 agent cards + 1 MCP item rendered, full dispatch flow
  (`[TO SENTINEL]: hi` → `SENTINEL RESPONSE:`) exercised via virtual time.
- XSS canary run: MCP `<b>` payload serialized as `&lt;b&gt;` text, chat
  `<IMG … ONERROR>` payload as `&lt;IMG …&gt;` text, **0 live `img` elements,
  `__pwned` never executed**.
- Screenshots inspected: desktop 1440 (full 3-column), tablet 768, mobile 390
  (stacked, no overflow) — all with `--enable-logging=stderr` and **zero
  console errors/refusals/CSP complaints**.
- Standing services untouched: no OBS/service interaction; app is on-demand
  (never launched during the audit — verification was harness + stubbed
  unit tests, never a live window).

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | No daemon/port by design; no-shell spawn, exact pkill, sandbox on; 2 compat flags remain |
| L2 User | 9.7 | Real fleet status + dispatch chat; START/STOP/manual-close semantics honest |
| L3 Engineer | 9.8 | 24/24 tests green; secret scan clean; README documents model |
| L4 UI Proof | 9.6 | 3 viewports inspected; harness-rendered, not a live Electron window |
| L5 Readability | 9.6 | Honest Ring/authority copy kept; README + version bump |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` (rule — desktop app, no HTTP surface at all).

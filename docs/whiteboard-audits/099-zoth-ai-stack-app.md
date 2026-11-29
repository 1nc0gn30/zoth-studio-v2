# #099 zoth-ai-stack-app — 9.7/10 PASS (v3.6.0 arbitrary-launch closed + XSS hardened)

- slug: `zoth-ai-stack-app` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-ai-stack-app`
  (synced to live `/opt/zoth-ai-stack-app/`; `tests/` stays repo-only).
- version: `3.6.0` · shape: Electron desktop OS app, on-demand via desktop launcher —
  no standing port, no daemon, no studio `/tools` route.
- verdict: **PASS 9.7/10** — L1 9.6 · L2 9.7 · L3 9.8 · L4 9.6 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `main.js` (170 lines): 23-entry catalog, `BrowserWindow` with `nodeIntegration:
  false` + `contextIsolation: true` + preload allowlists, but **`webSecurity:
  false`**, `--no-sandbox` + `disable-gpu-sandbox`, good nav guard.
- `launch-ai-tool` accepted **any `[A-Za-z0-9._+-]{1,64}` binary name** and
  shelled out (`nohup ${cmd}`, `konsole … -e '${cmd}'`) — one compromised-renderer
  message from launching any system binary (`reboot`, `pkill`, …). P0.
- `get-ai-tools` shelled `which` per entry; reply leaked full `pkg` pipelines to
  the renderer (re-pinned server-side, but least-privilege violated).
- `app.js` (105 lines): card grid via `innerHTML` with catalog name/desc/domain
  + inline `onclick="launchTool('…')"` / `installTool('…')` + inline tab
  `onclick="filterDomain('…')"` — privileged-renderer XSS substrate. No tests,
  no README. Secret scan: clean (no keys/tokens).

## Remediation (P0/P1/P2 → v2)
- P0 arbitrary-launch closed: handler now takes only a catalog **id**
  (`TOOL_BY_ID.get`); unknown id → `launch-complete { success: false }`, zero
  spawn. GUI tools via fixed detached `spawn(argv)`; terminal tools via
  `konsole --title … -e <catalog-cmd>` argv — no shell string anywhere.
- P1 renderer closed: all card text via `textContent`; LAUNCH/INSTALL + tabs via
  delegation (`data-tool-id`/`data-domain`); list reply is a display-only
  projection (`{id,name,domain,desc,installed,path}` — no `pkg`/`cmd` leak);
  renderer sends `{ id }` only.
- P1: `webSecurity: true` (+`allowRunningInsecureContent: false`, `webviewTag:
  false`); strict CSP meta (`script-src 'self'`); probes via
  `execFile('/usr/bin/which', [catalogCmd])`; `install-ai-tool` stays
  catalog-pinned (single `bash -c` under konsole argv, renderer `{id}` only);
  `--no-sandbox` removed (runs as user `zoth`); unused `shell`/`exec` imports
  dropped; new `launch-complete` channel added to preload RECEIVE.
- P2: 720px responsive stacking, README with security model, `3.5.0` → `3.6.0`.
- Accepted tradeoff (documented): `disable-gpu-sandbox` + `disable-dev-shm-usage`
  remain for bare-metal NVIDIA + small `/dev/shm`; sandbox itself is on.
- Tests: `tests/test_main_guards.js` (stubbed electron/child_process — hostile
  ids `reboot`/`rm`/`pkill`/quote-breakout spawn nothing; smuggled `pkg`
  ignored; every probe uses `/usr/bin/which`) + pytest wrapper (guard suite +
  no-shell-API + CSP/no-inline asserts). **6 passed** (3 app + 3 agent-app;
  hygiene suite: 21 passed, no regressions).

## Proof (ephemeral `:18099`, PID-verified, then closed)
- Harness served the REAL `index.html`+`app.js` with an external stub bridge.
- Clean DOM: cards + stats rendered; dispatch-adjacent flows (filter tabs,
  search input, delegated buttons) present with zero console errors.
- XSS canary run: name `<b>` payload → `Evil &lt;b&gt;Tool&lt;/b&gt; Name`
  text; desc `<IMG … ONERROR>` payload → `pwn &lt;IMG …&gt;` text;
  **0 live `img`/`b` elements** from payload data.
- Screenshots inspected: desktop 1440 (3-card grid, live 3/2/1 stats), tablet
  768 (2-column), mobile 390 (stacked, no overflow) — all with
  `--enable-logging=stderr` and **zero console errors/refusals/CSP complaints**.
- Standing services untouched: on-demand app, never launched during the audit.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | No daemon/port by design; id-pinned no-shell launch/install; sandbox on |
| L2 User | 9.7 | Real probe/launch/install flows; honest INSTALLED/AVAILABLE states |
| L3 Engineer | 9.8 | 6/6 + 21/21 tests green; secret scan clean; least-privilege IPC |
| L4 UI Proof | 9.6 | 3 viewports inspected; harness-rendered, not a live Electron window |
| L5 Readability | 9.6 | Honest backend strip; README documents model + commands |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` (rule — desktop app, no HTTP surface at all).

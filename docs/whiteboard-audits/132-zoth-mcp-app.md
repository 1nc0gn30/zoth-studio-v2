# #132 `zoth-mcp-app` — Zoth MCP Management Hub (Electron, desktop)

- **Roster:** `#132` · OS App · `desktop` · on-demand ·
  `chroot /opt/zoth-mcp-app` (source:
  `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-mcp-app/`, in-sync
  working copy; **no git repo / no remote** — working tree only)
- **Stack:** Electron (`main.js` MCP config/ops IPC, `preload.js` bridge,
  `app.js` registry UI, `index.html` cockpit)
- **Baseline:** `5.60 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `9 / 9` green (`node --test tests/`, `npm test` wired — was zero)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed — three shell injections:** `health-mcp-check` ran
  ``exec(`which ${cmd}`)`` with `cmd` from the **user-writable MCP config**;
  `test-mcp-server` and `execute-tool-prompt` interpolated the renderer-
  supplied server name into `exec()` (quotes don't save `"$(...)"`). All
  three now validate through `safeToken()` (`^[A-Za-z0-9_./-]{1,64}$`) and run
  through `execFile` argv arrays. Fixed-string daemon/sync commands keep
  `exec` (no input — test-pinned). Live-proven: hostile names/commands
  execute nothing; valid names resolve via argv `which`.
- **P0 fixed:** `webSecurity: false` removed — the renderer makes zero direct
  requests (verified: no `fetch(`/XHR in app code; all ops are IPC).
- `save-mcp-config` now validates object shape and enforces a 1 MiB cap
  (was unbounded write of arbitrary renderer JSON).

## L2 — User (9.7/10)

- **P1 fixed — dead control:** the tester server dropdown called
  `updateTesterTools()`, which did not exist — every change threw
  `ReferenceError`. It now exists and hints the tool input per server.
- Registry/health/tester/sync/daemon flows all work over the allowlisted
  bridge (SEND set already covered every channel the UI uses; verified).
- Error replies are structured (`{success:false, error}`) so the UI toasts
  instead of hanging.

## L3 — Engineer (9.7/10)

- **P0 fixed — stored XSS:** server cards/matrix interpolated raw config
  values (`id`, `description`, `command`, `sandbox`, ring) into `innerHTML` —
  the MCP config file is attacker-shapeable. Every interpolation now goes
  through `escapeHtml()` (with quote coverage added). Proven by loading the
  REAL `app.js` in a `vm` sandbox with a hostile config: zero raw `<script`,
  zero `onclick`, entities present, `data-*` buttons intact.
- All 14 inline handlers deleted (13 `onclick` + `oninput` + `onchange`) in
  favor of one delegated listener + `data-action`/`data-tab`/`data-id`;
  `window.*` globals converted to plain functions; `switchTab` no longer
  sniffs its own `onclick` attribute.
- Home dir never rendered literally (`displayPath()` → `~`, test-pinned).
- 9 `node:test` tests: shell-injection matrices (config + IPC), save
  validation/cap, fixed-string pin, nav-guard, preload, vm render-path XSS,
  delegation registration. Secret scan clean.

## L4 — UI Proof (9.6/10)

- Served static on ephemeral `:18099`: `mcp-1440/768/390(b).png` — hub shell
  renders fully (stats, rings, tabs, filter, footer), **zero console errors**
  all viewports.
- **P2 fixed (found by screenshot):** header action row clipped STOP DAEMONS
  at ≤768px (no wrap, no media queries anywhere). Added `flex-wrap` + a
  ≤640px stacking query; re-shot 768/390 — all buttons reachable, no bleed.
  Tab row remains an intentional scroll strip on 390 (hub pattern).
- Populated-card proof is via the vm render test (preview has no bridge).

## L5 — Readability (9.6/10)

- Stale `nodeIntegration` nav-guard comment corrected (same fleet wording fix);
  IPC hardening rule + delegation rationale documented in-code; dead
  `updateTesterTools` mystery resolved with a real behavior.

## Files changed

- `opt/zoth-mcp-app/main.js` — execFile argv hardening + token validation +
  save cap + webSecurity removal + comment fix.
- `opt/zoth-mcp-app/app.js` — escapeHtml, delegation, plain functions,
  displayPath, updateTesterTools, bridge shim.
- `opt/zoth-mcp-app/index.html` — 14 inline handlers → data attributes +
  header wrap CSS + mobile stacking query.
- `opt/zoth-mcp-app/preload.js` — unchanged (already correct; verified).
- `opt/zoth-mcp-app/package.json` — `npm test` wired.
- `opt/zoth-mcp-app/tests/mcp.test.js` — new, 9 tests.

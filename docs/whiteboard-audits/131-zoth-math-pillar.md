# #131 `zoth-math-pillar` — Sovereign Math Telemetry & Pillar HUD (`:9995`)

- **Roster:** `#131` · Tool (CLI/Daemon) · `:9995` · on-demand ·
  repo `~/NullAITech/zoth-math-pillar` (**symlink → `/opt/zoth-math-pillar`**,
  single copy; **no git repo / no remote** — working tree only)
- **Surface audited:** Electron `main.js` (1734 lines: live transcript/ollama/
  `ps` scrapers, UDP `:9996` + HTTP `:9995` ingest, IPC actions),
  standalone `server.js`, `measure.js`, `preload.js`, `index.html` (2921-line
  cockpit)
- **Baseline:** `5.20 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `25 / 25` green (`npm test` = 8 node + 17 pytest; was 15 pytest,
  zero node)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed:** `webSecurity: false` removed from the Electron window. The
  renderer no longer needs it: pulse/export/telemetry now travel over the IPC
  bridge (`ingest-pulse` handler added; `fetch` survives only in the
  no-bridge preview shim, same-origin). Zero direct renderer requests in Electron.
- **P0 fixed — prototype pollution:** `agentRegistry[data.agent]` /
  `agentRegistry[targetAgent]` accepted `__proto__`/`constructor` straight onto
  `Object.prototype` via UDP `:9996`, HTTP `/telemetry`, and three IPC
  channels. Now `safeAgentKey()` (token regex + magic-key blocklist,
  `CustomAgent` fallback) for ingest-created keys and `knownAgentKey()`
  (`Object.hasOwn`, else `'ALL'`) for clear/reset/export. Proven: pollution
  attempts leave `({}).logs` undefined.
- **P0 fixed — path traversal in export:** `export-telemetry` IPC +
  `GET /export?agent=` built `telemetry_audit_${target}_…` with raw renderer/
  query input (`../../x` escaped the export dir). Now existing-agent-only +
  sanitized token filename. Proven live: `?agent=../../tmp-evil` → 200 with a
  safe in-dir path; no escaped file created.
- Both HTTP servers (`:9995` ×2): loopback-only CORS reflection (was `*`),
  `nosniff` + `referrer-policy`, pathname routing (query strings no longer
  404), bounded 64 KiB POST bodies → 413 + connection close, non-object JSON
  → 400, `/active` + `/api/*` aliases. Live matrix green.
- UDP `:9996` stays loopback-bound, JSON-guarded, and now lands on validated keys.

## L2 — User (9.6/10)

- **P0 fixed — dead core endpoint:** standalone `server.js POST /telemetry`
  called `measure.shannonBitsPerChar`, which does not exist — EVERY ingest
  with text 400'd, so the "live telemetry" server never measured anything.
  Now `measure.measureText()`; live proof returns real `H=4.239 / PPL=18.881`.
- **P1 fixed — dead UI:** renderer sent `set-compact-mode`, main listened for
  `toggle-compact` — compact buttons did nothing. Wired (preload + main).
  `server.js` log array capped at 60 (was unbounded per POST).
- Real measurement where claimed: transcript entropy, token velocity from
  timestamp deltas, Ollama shape → KV bytes, `ps`-scraped agent presence;
  seed registry is honestly an initial snapshot until live probes land.

## L3 — Engineer (9.7/10)

- Renderer was already escape-disciplined (`escapeHtml` on all telemetry
  interpolations); hardened further: quote coverage added, all 3 inline
  `onclick` sites (log rows ×2, Solana button) converted to one delegated
  listener + one wired button — **zero inline handlers** (test-pinned).
- 25 tests: 8 node (electron-stubbed main incl. pollution/export-traversal/
  nav-guard/CORS-cap proofs + preload bridge) and 17 pytest (incl. a live
  ephemeral-port server matrix: CORS allow/omit, 413, 400, traversal-safe
  export, SPA catch-all pin). `npm test` runs both. Secret scan clean.

## L4 — UI Proof (9.6/10)

- Real `server.js` on ephemeral `:18099`: `pillar-1440/768/390.png` — full
  cockpit (cockpit/pillars/oracle/options/proof-deck, activity feed with the
  live-ingested probe entry), **zero console errors** all viewports; mobile
  stacks cleanly, no bleed.

## L5 — Readability (9.6/10)

- Stale `nodeIntegration` nav-guard comment corrected; IPC rule documented
  ("renderer input never reaches a shell/filesystem raw"); seed-vs-live
  telemetry distinction stated in-report.

## Files changed

- `main.js` — key validators, export sanitize, `ingest-pulse` + compact fix,
  webSecurity removal, server hardening (CORS/headers/pathname/body cap).
- `server.js` — same server hardening + `measureText` fix + log cap.
- `preload.js` — `ingest-pulse` allowlisted. `index.html` — delegated clicks,
  IPC pulse, quote-safe escaping, wired copy button.
- `package.json` — `npm test` wired. `tests/pillar.test.js` — new (8 tests);
  `tests/test_app.py` — +4 tests (25 total).

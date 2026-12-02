# #159 `zoth-usb-bridge` — Zoth USB Bridge (hardware, on-demand, no remote)

- **Roster:** `#159` · OS App / Repo · `hardware` · on-demand ·
  `~/NullAITech/zoth-usb-bridge`
- **Surface audited:** `server.mjs` (loopback adb/scrcpy bridge,
  `:8153`) + `public/app.js` console UI; no git remote — local commits
  only, owner must attach one
- **Baseline:** `7.80 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.6 / 9.5 / 9.5`) — **`PASS`**
- **Tests:** `8 / 8` green in `tests/usb_bridge.test.mjs` (was 6,
  added 2; file renamed for `node --test tests/` discovery)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only bind verified (`127.0.0.1`, PID-verified `:18099`
  proof, killed, port free).
- **P0 fixed:** zero CORS/Origin handling on routes that drive `adb`
  on attached hardware — any website could CSRF `pair/connect/shell/
  tcpip/reverse` via non-preflighted POSTs. Now loopback-only Origin
  reflection on every response + cross-origin POST → 403 (with body
  drain so keep-alive stays in sync — a desync bug my own test caught).
- **P1 fixed:** no fleet headers anywhere → `nosniff` + `no-referrer` +
  CSP `frame-ancestors` on JSON, static, 403, 404, and OPTIONS paths
  (XFO absent per fleet rule).
- **P2 fixed:** oversized bodies rejected without draining (keep-alive
  desync) → `req.resume()` drain added.
- **P2 fixed:** all state-changing routes bypassed the injected
  `execCmd` mock and called live `runCmd` directly → rewired 9 routes
  (helpers and binary probes untouched), making every route hermetically
  testable.

## L2 — User (9.6/10)

- Full console proven against LIVE hardware in screenshots: Quest 3S
  online (serial/Android/battery enriched), 7 USB peripherals, pair/
  connect forms, shell/logcat/packages/screen tabs all rendered.

## L3 — Engineer (9.6/10)

- **P2 fixed (real XSS):** device descriptors (serial/model/state from
  attached hardware via adb) interpolated raw into `innerHTML` — a
  malicious peripheral is exactly this tool's threat model. Added
  `escapeHtml` + pinned all 5 slots (title, state, details, screenshot
  alt, error div).
- Test hygiene: renamed `test_usb_bridge.mjs` → `usb_bridge.test.mjs`
  (same discovery trap as #129 — `node --test tests/` ignores the old
  name) + updated `npm test`.
- 8/8 green; `execFile`-only execution, serial allowlist, clamps, and
  traversal guard all pre-existing and pinned.

## L4 — UI Proof (9.5/10)

- Ephemeral `:18099` + headless Chrome desktop 1280 + mobile 390: full
  console, no overflow, all targets ≥44px, **zero console errors**.
  Screenshots inspected.

## L5 — Readability (9.5/10)

- Fix sites carry the threat-model rationale; report records the
  keep-alive desync the suite caught and the no-remote state.

## Post-Marathon Enhancement (`v1.1.0` — Shareable UI-State Replay Links, 2026-12-02)

Locked scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?tab=&cmd=` replay-links the workstation — a `⧉ Copy replay
  link` button (`data-action` delegation) builds the URL from the active tab +
  shell input; one-shot `applyReplayFromURL()` (consume-guarded) applies the
  allowlisted tab (`shell|logcat|packages|screen`) and the `≤ 200`-char command
  as prefill only — never auto-runs against hardware. Version pinned `v1.1.0`
  (`package.json`, `server.mjs`, deck brand).
- **Tests**: new `tests/usb_replay_links.test.mjs` (5 cases) pins the copy
  control + delegation, the one-shot applier, tab allowlist + cmd bound, and
  the `v1.1.0` pins. Full suite `13/13` green (`node --test tests/`).
- **Verification**: ephemeral staging on `:18153` (live `:8153` down,
  untouched); exact-px headless capture (`390×844`, `834×1112`, `1440×900`)
  of `?tab=logcat&cmd=uname%20-a` + `?tab=shell&cmd=uname%20-a` shows the tab
  switch + prefilled input with no auto-run, no visible overflow; all
  screenshots visually inspected; committed locally as `ca3c394` (no remote).

## Files changed (local `c32a599` — NO remote configured, nothing to push)

- `server.mjs` — fleet CORS/headers, POST gate, body drain, execCmd wiring.
- `public/app.js` — escapeHtml + 5 slots.
- `tests/test_usb_bridge.mjs` → `tests/usb_bridge.test.mjs` (discovery fix) + 2 new tests.
- `package.json` — test path update.

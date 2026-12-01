# #153 `zoth-swarm-multiplexer` — 21-Agent Swarm Multiplexer (`:8141`, on-demand)

- **Roster:** `#153` · Tool (CLI/Daemon) · `daemon` · on-demand ·
  `/tools/zoth-swarm-multiplexer`
- **Surface audited:** `swarm_daemon.py` (21-agent PTY multiplexer +
  loopback JSON API + SSE on `:8141`) + `index.html` /
  `public/index.html` console UI; no standing unit (on-demand tool)
- **Baseline:** `7.60 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.5 / 9.6 / 9.5 / 9.6`) — **`PASS`**
- **Tests:** `17 / 17` green in `tests/test_swarm.py` (was 12, added 5)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only bind verified live (`127.0.0.1:8141`, PID-verified
  ephemeral proof, killed, port free).
- **P0 fixed:** API sent `Access-Control-Allow-Origin: *` on endpoints
  that SPAWN PROCESSES (`/execute`, `/pty_spawn`, `/broadcast`) — any
  website visited by the operator could drive them. Now loopback-only
  Origin reflection + `Vary`.
- **P1 fixed:** no fleet headers → `end_headers` override (`nosniff` +
  `no-referrer` + CSP `frame-ancestors`, XFO absent) on every response
  incl. 404s; verified live including the evil-Origin path.
- **P1 fixed:** unbounded body read + `int()` crash on garbage
  Content-Length → 64 KiB cap with 413, safe-int 400, malformed JSON
  400 (was silent `{}` → confusing downstream 400s).
- Engine mutators (`switch_harness/model`, `set_pwd`, `sync_memory`)
  verified total (dict returns, no raise paths, safe fallbacks).

## L2 — User (9.5/10)

- Full console exercised via screenshots (broadcast bar, cadre tabs,
  per-agent harness/model selects, RUN + quick chips, tutorial).
  PTY spawn paths intentionally not fired in tests (they launch real
  AI CLIs); execution paths proven via the safe/simulated matrix.

## L3 — Engineer (9.6/10)

- **P0 fixed (hygiene, non-boundary):** the "safe inspection commands"
  prefix allowlist was bypassable (`ls; evil` starts with `ls`) under
  `shell=True`. It is a documented UX switch, not the security boundary
  (loopback CORS is) — but it now means what it says: strict-charset
  gate, metachar input falls through to simulation. Proven: `ls …;
  touch` does NOT create the file, plain `ls` still executes.
- **P0 fixed:** 20/21 inline `onclick=` across `index.html` +
  `public/index.html` (public had one extra Solana anchor variant) →
  `data-action` delegation, pinned by test on both pages.
- 5 new committed tests: no-wildcard pin, metachar containment proof,
  plain-exec preserved, ephemeral `:18099` fleet matrix
  (200/404/400/413 + CORS reflection/omission + send flow).

## L4 — UI Proof (9.5/10)

- Ephemeral `:18099` + headless Chrome desktop 1280 + mobile 390: full
  console renders, no overflow, all targets ≥44px, **zero console
  errors**. (Method note: `--virtual-time-budget` hangs this SSE page
  and gets Chrome OOM-killed — plain `--timeout` screenshots work.)

## L5 — Readability (9.6/10)

- Allowlist comment states the boundary honestly; report records the
  screenshot method gotcha and the untested-by-design PTY spawns.

## Files changed (pushed `809c26d` to `1nc0gn30/zoth-swarm-multiplexer`)

- `swarm_daemon.py` — loopback CORS, fleet headers, body caps,
  metachar gate.
- `index.html`, `public/index.html` — 41 inline handlers → delegation.
- `tests/test_swarm.py` — +5 tests (17 total).


## Post-Marathon Enhancement (`v1.1.0` — Shareable Deck Deep Links, 2026-12-01)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `swarm_share.js` (UMD: `window.SwarmShare` in browser,
  `require()` in Node) parses/builds `#cadre=X[&agent=Y]` deep links against
  the 6-deck allowlist with tight token validation (anything else resolves to
  nulls; the page falls back to the full All-Agents deck). Both deck pages load
  it via an allowlisted `/swarm_share.js` daemon route, restore the linked
  cadre tab + agent card (scroll + flash) on load, keep the URL in sync on tab
  switches, and add a `Copy Deck Link` toolbar button with clipboard fallback —
  zero new network calls, zero secrets in URLs.
- **Tests**: `tests/test_swarm_share.mjs` (`3` tests) pins parse/build
  round-trips plus hostile-input rejection and both pages' wiring (script tag,
  opener, hash sync, copy button, flash affordance, no egress sinks);
  `18` pytest still green; server/CLI/MCP version assertions advanced to `1.1.0`.
- **Verification**: `3` node + `18` pytest pass; staging triple-viewport
  screenshots (`390×844`, `768×1024`, `1440×900`) inspected with
  `#cadre=Security` restoring the Security tab directly, plus CDP gate
  showing `overflowPx: 0`, `0` console errors (only pre-existing Google Fonts
  CDN requests — JetBrains Mono/Cinzel, locked with the `9.5` design, zero
  added by this increment); showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

# #129 `zoth-lattice-live` — Lattice Live Nerve Observatory (Netlify Server)

- **Roster:** `#129` · Ecosystem Repo · `web` · repo `~/NullAITech/zoth-lattice-live`
  (**no git repo / no remote** — plain directory like `zoth-fast`; working tree
  only, owner must create/attach a repo)
- **Surface audited:** `netlify/server/index.ts` (1231 lines: lattice state,
  command bus, ingest, WS, SSE, health), `public/app.js` (1106-line console +
  wire doc), `public/index.html`, `netlify.toml`, `scripts/`, `bin/`
- **Baseline:** `6.40 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `12 / 12` green (`node --test`; was 9 tests that **never ran**)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed (process, worse than a bug):** `package.json` test script was
  `node --test`, but the suite file was named `tests/test_app.mjs` — matching
  NO discovery pattern, so `node --test` ran **0 tests, exit 0**. Any gate
  consuming it certified nothing. Renamed to `tests/app.test.mjs` → 12/12 run.
- **P1 fixed:** anonymous `POST /api/cmd` had NO rate limit (the socket path
  enforces `CMD_BURST`/10s per client, but HTTP only recorded metrics) — anyone
  could spin state mutations (`spawn`/`kill`/`reset`/`broadcast`) unbounded.
  Now per-IP burst throttle (`cmdAllowed`, same 45/10s budget, 500-bucket cap)
  → 429 past budget (live-tested: 46 rapid POSTs → 429), plus 2 KiB cmd cap
  → 413.
- `POST /api/ingest` keeps its per-IP 240/min limiter + optional
  `LATTICE_INGEST_KEY` (401 without it when set); all ingest fields sliced and
  typed; `GET` on mutation routes → 405; unknown → 404; `/api/socket` plain
  GET → 426.
- CORS `*` on the JSON API and `X-Frame-Options: SAMEORIGIN` in netlify.toml
  are KEPT deliberately (existing tests pin both): this is a public,
  credential-less, cross-origin-by-design observatory API on its own Netlify
  site — not a loopback daemon, so the loopback-only CORS rule does not apply.

## L2 — User (9.6/10)

- Real observatory: seeded 16-node Zoth-ecosystem lattice, command bus (27
  commands incl. scan/top/reset/claim), ingest→node mutation with live deltas,
  WS welcome/snapshot/repl, SSE stream with keepalive, ORCA health,
  graceful rotation (1012 + bye frames).
- `spawn`/`ingest` kinds now validated against the Kind union (default
  `sensor`); hostile kind `"<script>…"` ingests as a plain sensor node.

## L3 — Engineer (9.7/10)

- Renderer audit: all attacker-controlled data (ingest labels/notes, presence
  labels, events, say text, tab-completion, chips) flows through `textContent`
  or canvas `fillText` — never `innerHTML`.
- **P2 fixed (defense in depth):** the wire-doc panel rendered server-schema
  strings via `innerHTML` unescaped (same-origin + hardcoded today, but one
  schema addition from a stored-XSS). Added `esc()` and wrapped every wire-doc
  interpolation (`row()` k/v, command list, code spans, auth header, fields).
- 12 tests (9 kept + 3 new: throttle/413, kind allowlist, escape-wrap pins);
  secret scan clean (only `LATTICE_INGEST_KEY` env references + header names).

## L4 — UI Proof (9.6/10)

- Static `public/` on ephemeral `:18099`: `live-1440/768/390.png` — nerve
  shell renders fully (canvas viewport, health, ingest form, presence, event
  ring, wire doc, console), **zero console errors** all viewports; honest
  `connecting… / WS lost (1006) / SSE stream closed` states with no backend.
- 390px stacks cleanly, no page-level bleed; tap targets are full-width
  buttons/inputs ≥44px. Dynamic lattice content is covered by handler-level
  tests (in-process `Request`/`Response`); the repo also ships
  `scripts/ui-audit.mjs` (real-CDP overflow/error audit) for live deploys.

## L5 — Readability (9.5/10)

- Server header comment honestly describes the surface (snapshot/ingest/
  commands/WS/SSE/lifecycle); `/api/cmd` throttle comment explains WHY the
  HTTP path needs its own limiter; `row()` escape comment states the invariant.
- Dev tooling intact: `npm run selftest|audit|probe` documented against
  `:8899`.

## Files changed

- `tests/test_app.mjs` → `tests/app.test.mjs` (discovery fix) + 3 new tests.
- `netlify/server/index.ts` — per-IP `/api/cmd` throttle + cmd cap; `Kind`
  allowlist (`validKind`) in `addNode`/`spawn`/ingest path.
- `public/app.js` — `esc()` + escape-wrapped wire-doc interpolations.

# #152 `zoth-studio-v2` — Zoth Studio Core Platform (`:3000`, UP user)

- **Roster:** `#152` · Core Platform · `daemon` · UP (user) ·
  `zoth-studio.service` (standing unit — never touched, restarted, or
  written to by the audit)
- **Surface audited:** `server/serve.mjs` + `server/bolt-proxy.mjs` +
  `server/studio-api.mjs` body/host gates + the served `dist/` UI, live
  `:3000` probed with read-only GETs only
- **Baseline:** `9.20 / 10` (`PASS`-adjacent) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.6 / 9.6 / 9.4`) — **`PASS`**
- **Tests:** `143 / 143` green in `scripts/test-serve.mjs` (incl. the
  nested `test-routes.mjs`, 0 failures) + **2 / 2** new in
  `scripts/test-copy-consistency.mjs` (wired into `npm test`)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Live unit verified read-only: `active (running)` 22h, bound
  `127.0.0.1:3000` only; full fleet header block observed live
  (`SAMEORIGIN` + `nosniff` + strict `Referrer-Policy` + loopback CSP
  with `frame-ancestors` allowlist). `SAMEORIGIN` deliberately kept and
  test-pinned: `:3000` is the top-level app, and nothing cross-origin
  frames it (the fleet XFO-removal rule covers embedded *tools*, not
  the studio shell).
- Traversal (plain + encoded), malformed-URI 403, SPA fallback, 404/405
  shapes, Host + Origin gates on every write route, 64 KiB–512 KiB body
  caps with 413 + drain, SSRF/IMDS rejection — all verified via the
  143-check suite against an ephemeral server (never the live unit).
- One transient `test-routes` failure seen on the first run, green on
  the next two consecutive runs (live + ephemeral) — recorded as flake,
  not a defect.

## L2 — User (9.6/10)

- Full studio UI served (85 tools, 43 workstations, swarm/memory/WebGen
  surfaces); SPA routes, prerendered pages, and JSON APIs all 200.

## L3 — Engineer (9.6/10)

- **P2 fixed (copy truth):** the repo-count was inconsistent — hero +
  arsenal + docs + FAQ said **79** public repos while the Tools page,
  home card, and navbar said **82**. Ground truth is 79 (85 catalog
  tools per `tools.json`; FAQ explicitly defines "79 public tool
  repositories"). Fixed 4 surfaces to 79.
- New `test-copy-consistency.mjs` (2 tests: repo-wide stale-82 ban +
  six-surface 79 pin), wired as `test:copyconsistency` and appended to
  the `npm test` chain. `package.json` diff verified minimal.
- No secrets: this audit also cleared the `zoth-ci-gate` secret scan —
  including redacting a machine-home path leaked in the #126 report and
  a machine-media path in the #151 report (docs-only, no code impact).

## L4 — UI Proof (9.6/10)

- Live `:3000` (current code — source fix ships on next build/restart),
  headless Chrome desktop 1440 + mobile 390: full landing renders, no
  overflow, all targets ≥44px, **zero console errors**. Screenshots
  inspected; they are what surfaced the 79/82 inconsistency.

## L5 — Readability (9.4/10)

- Honest counts now agree on every surface; report records the flake,
  the XFO rationale, and the dist-rebuild caveat.

## Files changed (pushed `944f6ce` to `NullAITech/zoth-studio-v2`, gate PASS)

- `src/pages/{HomePage,ToolsPage}.jsx`, `src/components/Navbar.jsx` —
  79-repo ground truth.
- `scripts/test-copy-consistency.mjs` — new, wired into `npm test`.
- `docs/whiteboard-audits/{126,151}-*.md` — PII-path redactions (gate).

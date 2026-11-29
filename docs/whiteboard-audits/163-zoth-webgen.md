# #163 `zoth-webgen` — Zoth WebGen / Bolt (`:5173/:8092`, UP)

- **Roster:** `#163` · Tool (CLI/Daemon) · `daemon` · UP ·
  `/tools/zoth-webgen`
- **Surface audited:** `server.py` (loopback synthesis/deploy/zip API,
  live `:8092` + ephemeral `:18099` proofs) + `foundry/oneshot.py`
  (output containment) + `index.html` / `public/index.html` studio UI;
  the `:5173` node dev server and live units untouched
- **Baseline:** `7.40 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.5 / 9.6 / 9.5 / 9.5`) — **`PASS`**
- **Tests:** `45 / 45` green (`pytest tests/`: was 41, +1 UI pin test
  extended with delegation coverage; `ZOTH_WEBGEN_ROOT` seam added)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only bind verified live; PID-verified `:18099` proof, killed,
  port free.
- **P0 fixed:** `Access-Control-Allow-Origin: *` on endpoints that
  synthesize code, write project dirs, and deploy to Netlify under the
  owner's token → loopback-only reflection + cross-origin POST → 403
  (socket closed, no keep-alive desync).
- **P1 fixed:** no fleet headers → `nosniff` + `no-referrer` + CSP
  `frame-ancestors` on every response path incl. 404/413/403/sends.
- **P1 fixed (traversal):** zip-download containment used a string
  `startswith` (`generated-sites-evil` bypasses) → proper
  `is_relative_to` + sanitized `Content-Disposition` filename.
- **P0 fixed (arbitrary write):** `synthesize_oneshot(output_dir)`
  `mkdir -p`'d ANY absolute path → constrained to the generated-sites
  root (overridable via `ZOTH_WEBGEN_ROOT` for tests/scripts).
- **P2 fixed:** unguarded `int()` on Content-Length/limit (connection
  kill) → 400s with clamps; malformed JSON → 400 (was silent `{}`).

## L2 — User (9.5/10)

- Full studio proven via screenshots (presets, shader pills, canvas
  preview, asset injection, synthesize flow) on desktop + mobile.

## L3 — Engineer (9.6/10)

- 3 new/adjusted committed tests: `ZOTH_WEBGEN_ROOT` seam in the 3
  oneshot tests (absolute tmp dirs now express, not smuggled), fleet
  matrix test (200/404/400/413/403 + CORS reflect/omit + slug/limit
  guards), zero-inline-handler pin on BOTH pages with copy-sol coverage.
- Existing 41 untouched and green.

## L4 — UI Proof (9.5/10)

- Ephemeral `:18099` + headless Chrome desktop 1280 + mobile 390: full
  console renders, no overflow, all targets ≥44px, **zero console
  errors**. Screenshots inspected. Note: both HTML copies needed the
  same 30+2 handler treatment and differ in clipboard-handler shape
  (one has `.catch`, one doesn't) — both verified independently.

## L5 — Readability (9.5/10)

- Fix sites carry threat-model comments (browser-reachable code
  execution, fund-adjacent deploy token, traversal shape).

## Files changed (local `eee1dc4` — push BLOCKED, non-fast-forward)

- `server.py` — loopback CORS + POST gate, fleet headers, no-listing,
  safe ints, zip containment + slug sanitize.
- `foundry/oneshot.py` — output_dir containment (+ env seam).
- `index.html`, `public/index.html` — 32 inline handlers → delegation.
- `tests/test_oneshot.py`, `tests/test_webgen_guards.py` — seams + pins.

- Push to `1nc0gn30/zoth-webgen` refused (non-fast-forward:
  `origin/main` is 10 commits ahead of this checkout's base —
  owner/parallel batch). No merge or rebase performed per standing
  rule; commit `eee1dc4` stays local until the owner decides the merge.
  The live `:8092` unit runs pre-fix code until then.

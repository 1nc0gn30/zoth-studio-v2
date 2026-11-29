# #151 `zoth-studio-og` — Zoth Studio OG Legacy Repo (static + dev TLS server)

- **Roster:** `#151` · Ecosystem Repo · `repo` ·
  `~/NullAITech/zoth-studio-og`
- **Surface audited:** `serve_https.py` (legacy local HTTPS static
  server, `:8443`) + Netlify header posture for the static site; no
  standing unit (dev helper only, never a live service)
- **Baseline:** `7.40 / 10` (`NEEDS FIX`) → **Final:** `9.40 / 10`
  (`9.5 / 9.0 / 9.5 / 9.5 / 9.5`) — **`PASS`**
- **Tests:** `4 / 4` green, new `scripts/test_serve_https_guards.py`
- **Date:** `2026-11-29`

## L1 — System (9.5/10)

- Loopback-only bind preserved (`ZOTH_BIND_HOST`, default 127.0.0.1);
  single-threaded `TCPServer` kept (legacy dev helper, documented).
- **P1 fixed:** server pointed at a dead machine-specific mount
  (an absent `/media/<host-id>/…` path — it could not start at all) →
  now defaults to the repo's own `public/` with `ZOTH_SERVE_DIR` override.
- **P1 fixed:** no fleet headers → `end_headers` now emits `nosniff` +
  `no-referrer` + CSP `frame-ancestors` allowlist (XFO absent per fleet
  rule); COOP/COEP kept. Proven live over real TLS on `:18099`.
- **P2 fixed:** directory listings rendered → 404 override.
- **P2 fixed:** missing cert/key crashed with traceback → `main()`
  returns 1 with a plain message. `PORT` env-overridable
  (`ZOTH_SERVE_PORT`).
- **P3 fixed:** `allow_reuse_address` so restarts don't EADDRINUSE on
  TIME_WAIT (bit during this audit's own proof cycle).
- Netlify posture already fleet-correct (frame-ancestors allowlist with
  prod + loopback, nosniff) — untouched.

## L2 — User (9.0/10)

- Dev-only server: operator starts it explicitly; TLS-material check
  fails safe with instructions. No background behavior changed.

## L3 — Engineer (9.5/10)

- 4 committed tests: compile + repo-local defaults, ephemeral header/
  CORS/no-listing/404 matrix, missing-TLS exit-1, full TLS e2e on
  `:18099` with throwaway cert against the real `public/`.

## L4 — UI Proof (9.5/10)

- Ephemeral TLS `:18099` + headless Chrome desktop 1440: legacy landing
  renders fully (nav, hero, CTAs), no overflow, **zero console errors**.
  Screenshot inspected.

## L5 — Readability (9.5/10)

- Module docstring states loopback-only + fleet posture; report records
  the dead-mount finding so nobody reverts to it.

## Files changed (local `ccd85a49d` — push REFUSED, upstream archived)

- `serve_https.py` — repo-local defaults, fleet headers, no-listing,
  TLS check, reuse-addr.
- `scripts/test_serve_https_guards.py` — new, 4 tests.

- Push refused: `NullAITech/zoth-studio` is **archived (read-only)** —
  403. Commit `ccd85a49d` stays local by necessity, not choice; owner
  decision needed on where OG fixes should land.

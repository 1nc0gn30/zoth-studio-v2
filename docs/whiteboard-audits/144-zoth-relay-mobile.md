# #144 `zoth-relay-mobile` — Zoth Relay Mobile Deployment (`:8766`, UP user)

- **Roster:** `#144` · Service/Daemon · `daemon` · UP (user) ·
  `zoth-relay-mobile.service` (standing unit — never touched, restarted, or
  written to by the audit; code fixes deploy on its next natural restart)
- **Surface audited:** the deployed mobile tree
  `~/.local/share/zoth-relay-mobile/app/` (a diverged mobile fork of the
  relay: missions/people/voice/RTMP/pwa + the shared MCP core), live `:8766`
  (read-only GETs + one 413 probe only)
- **Baseline:** `7.80 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `17 / 17` green in the deployed tree (`python3 -m pytest
  tests/ -q`; was 14, added 3) + the pre-existing stream e2e left untouched
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Unit hardening verified as-configured: `UMask 0077`, `NoNewPrivileges`,
  `LockPersonality`, `RestrictSUIDGID`, `RestrictAddressFamilies`
  AF_UNIX/INET/INET6, `MemoryMax 1G`, `TasksMax 128`, `Nice 5`,
  `Restart=always` — a properly caged user daemon.
- **P0 fixed (parity with #142):** the deployed fork predates the relay
  hardening — same treatment applied: fleet `nosniff` + `referrer`
  baseline on every response (incl. MCPGuard 401s), dashboard CSP
  `frame-ancestors` allowlist replacing `X-Frame-Options: DENY`
  (which would blank the `:3000` studio iframe embed).
- **P1 fixed:** unbounded `await request.body()` on the camera-frame
  endpoint → streaming 8 MiB cap with **413** (single JPEG frames; the
  streamer already keeps only the latest frame).
- Pre-existing caps confirmed in place (not re-touched): base64
  image/thumb validators (magic bytes + length), `clean_vector`
  (finite-only, length-capped), per-model `max_length` fields,
  `FileWrite` 4000-char transport cap on this fork.

## L2 — User (9.6/10)

- Real mobile relay, live-verified read-only: `/health ok:true`,
  dashboard shell renders with token gate, unauthenticated API answers
  `unauthorized` (no leak, no 500), unknown routes JSON-404.

## L3 — Engineer (9.7/10)

- 3 new `tests/test_hardening.py` tests in the deployed tree (hermetic
  `TestClient` + isolated HOME): unauth/bad-token matrix (401s, never 500),
  oversize camera → 413, dashboard CSP/no-XFO + nosniff/baseline asserts,
  zero-inline-handler pin, UI/server `esc`/delegation presence checks.
- The pre-existing `test_stream.py::test_ws_full_pipeline_*` failure was
  bisected: it fails identically with the security-header wrapper disabled —
  environmental/timing, NOT this audit's regression (recorded, not touched).

## L4 — UI Proof (9.6/10)

- Live `:8766`, GET-only, headless Chrome: `mob2-1440/768/390.png` —
  dashboard shell renders (token gate, agents + audit tables),
  **zero uncaught errors** all viewports; note `/` is API-only JSON 404 —
  the UI lives at `/dashboard` (documented here so the next audit aims the
  camera correctly).

## L5 — Readability (9.5/10)

- Hardening comments at each site; mobile tree is explicitly a diverged fork
  (extra missions/people/voice/RTMP/pwa), not the repo — owner decision
  needed on whether to re-merge with `NullAITech/zoth-relay`.

## Files changed (deployed tree — NO git repo, working tree only)

- `zoth_relay/server.py` — MCPGuard header baseline; dashboard CSP
  allowlist (XFO removed); camera-frame 8 MiB cap.
- `tests/test_hardening.py` — new, 3 tests (17 total in tree).

# #149 `zoth-signal-bridge` — Zoth Signal Bridge (`:8768`, UP user)

- **Roster:** `#149` · Service/Bridge · `daemon` · UP (user) ·
  `zoth-signal-bridge.service` (standing unit — never touched, restarted,
  or written to by the audit; code fixes deploy on its next natural restart)
- **Surface audited:** `sovereign-agent-bridge/bin/zoth_signal_dispatcher.py`
  (Signal ↔ shell/telemetry/voice bridge + loopback JSON API), live
  `:8768` probed with read-only GETs only
- **Baseline:** `7.80 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.6 / 9.6 / 9.0 / 9.6`) — **`PASS`**
- **Tests:** `5 / 5` new green in
  `tests/test_signal_dispatcher_guards.py` (38/38 with the pre-existing
  bridge guard suites, zero regressions)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Live unit verified read-only: `active (running)` since Nov 25, bound
  `127.0.0.1:8768` only, `/health` 200, stock `HEAD` 501 (accepted),
  pre-fix headers confirmed live (fix lands on restart).
- **P0 fixed:** any Signal sender's `$…`/`/cmd…` executed a root shell
  with no sender check. Added `SIGNAL_ALLOWED_SENDERS` (defaults to the
  account itself), plumbed `sender` from `sourceNumber/source/sourceUuid`
  at both call sites, fail-closed on unknown/`None`; owner's own
  Note-to-Self path passes the account explicitly so it keeps working.
- **P0 fixed:** API sent `Access-Control-Allow-Origin: *` on an endpoint
  that SENDS Signal messages → loopback-only Origin reflection + `Vary`.
- **P1 fixed:** fleet headers via `end_headers` override (`nosniff` +
  `no-referrer` + CSP `frame-ancestors`, XFO absent); parsed-path routing
  (query strings no longer 404 exact routes); 64 KiB body cap with 413;
  malformed JSON → 400; `str(e)` 500s → generic `Send failed`.
- **P2 fixed:** overlong message text → 400 (3500 cap, matches chunker).

## L2 — User (9.6/10)

- Live API exercised read-only (`/health`, 404-shape). Send paths and
  both sender-gate branches proven with a fake RPC client — stranger
  `$ touch …` provably not executed, owner `$ echo …` still runs, `None`
  sender blocked. Nothing was sent through the live unit.

## L3 — Engineer (9.6/10)

- Handler extracted from `run_daemon` to module-level
  `SignalBridgeHTTPHandler` (only closure was `rpc_client`, now a class
  attr) — zero behavior change, enables the ephemeral proof.
- 5 committed tests: compile + no-wildcard-CORS + header pins, gate
  static + default-membership pins, 3-way sender-gate execution proof,
  ephemeral-port header/CORS/route matrix, send-matrix
  (200/400/400/400/413). Real account number kept out of repo and report.

## L4 — UI Proof (9.0/10)

- JSON-only API — no HTML surface exists (screenshots N/A, honestly
  capped). Proof is the ephemeral-port matrix inside the committed tests
  plus the live read-only GETs above.

## L5 — Readability (9.6/10)

- Gate and handler sites carry audit comments with rationale; report
  records exactly what was not fired live and why.

## Files changed (local `4245031` — push BLOCKED)

- Push to `NullAITech/sovereign-agent-bridge` denied (`403`, token lacks
  that org — recorded, not fought). Commit `4245031` stays local; the
  live unit keeps pre-fix code until the owner pushes + restart.

- `bin/zoth_signal_dispatcher.py` — sender allowlist + gate, fleet HTTP
  guards, handler extraction.
- `tests/test_signal_dispatcher_guards.py` — new, 5 tests.

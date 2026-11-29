# #150 `zoth-simplex-bridge` — Zoth SimpleX Bridge (`:8767/:5225`, UP user)

- **Roster:** `#150` · Service/Bridge · `daemon` · UP (user) ·
  `zoth-simplex-bridge.service` (standing unit — never touched, restarted,
  or written to by the audit; code fixes deploy on its next natural restart)
- **Surface audited:** `sovereign-agent-bridge/bin/zoth_simplex_dispatcher.py`
  (SimpleX ↔ shell/telemetry/matrix bridge + hardened loopback JSON API
  on `:8767`; `:5225` is the `simplex-chat` binary itself, out of scope),
  live `:8767` probed with read-only GETs only
- **Baseline:** `8.60 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.5 / 9.6 / 9.0 / 9.6`) — **`PASS`**
- **Tests:** `19 / 19` green in `tests/test_simplex_dispatcher_guards.py`
  (was 15, added 4)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Live unit verified read-only: `active (running)` since Nov 25, API on
  `127.0.0.1:8767` only, `/health` + `/api/simplex/status` 200 with the
  chat socket connected.
- Inbound sender gate verified enforced and fail-closed
  (`is_authorized_simplex_sender` before every command; empty allowlist
  refuses everyone) — no change needed, pinned by pre-existing tests.
- **P1 fixed:** the two bare 403s (evil-Host deny, cross-origin POST
  deny) skipped all fleet headers → both now go through `_send_json`,
  proven on ephemeral `:18099` (PID-verified, killed, port free): 403 +
  `nosniff` + full CSP.
- **P2 fixed:** overlong send text → 400 (3500 cap, parity with #149).
- **P2 fixed:** `str(e)` 500 on send failure → generic `Send failed`
  (logged server-side). Static test bans `str(e)` payloads in the handler.
- Host-gate, CORS echo, 256 KiB body cap, parsed-path routing already
  correct — left untouched, covered by the suite.

## L2 — User (9.5/10)

- Live API read-only (`/health` healthy, socket connected, invite
  present — URL redacted here). Send/relay paths proven against a stub
  bridge, including a raising sender for the generic-500 case. Nothing
  was sent through the live unit.

## L3 — Engineer (9.6/10)

- 4 new committed tests in the existing guard file: 403 fleet-header
  matrix, overlong-text 400, raising-sender generic 500 (exact payload
  assert), no-exception-text static pin. No secrets in repo or report
  (invite URL + contacts redacted).

## L4 — UI Proof (9.0/10)

- JSON-only API — no HTML surface (screenshots N/A, honestly capped).
  Proof is the ephemeral `:18099` header matrix above plus the 19-test
  suite driving the real handler class on a stub bridge.

## L5 — Readability (9.6/10)

- Fix sites carry one-line audit comments; report records the live
  read-only boundary and the redaction rule.

## Files changed (local `6d0eddf` — push BLOCKED, 403 to NullAITech org, recorded not fought)

- `bin/zoth_simplex_dispatcher.py` — 403s via `_send_json`, text cap,
  generic 500.
- `tests/test_simplex_dispatcher_guards.py` — +4 tests (19 total).

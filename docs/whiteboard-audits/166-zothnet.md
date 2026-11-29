# #166 `zothnet` — ZothNet Sovereign Mesh (`:9900`, on-demand, no remote)

- **Roster:** `#166` · Tool (CLI/Daemon) · `daemon` · on-demand ·
  `/tools/zothnet` (no git remote configured — local commits only)
- **Surface audited:** `pkg/web/server.go` (mesh dashboard + JSON API:
  ledger/send/faucet, identity rotate, peer pair, blocks, apps) +
  `pkg/apps` serving layer + `pkg/web/dashboard.html` (6k-line console)
  + `cmd/zothnet` bind flag; live daemon NOT running (on-demand tool —
  proof ran a real ephemeral node on `:18099`)
- **Baseline:** `7.20 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.5 / 9.6 / 9.5 / 9.5`) — **`PASS`**
- **Tests:** `7 + 7` green (`go test ./pkg/web/` was 3 incl. a stale
  wildcard pin; added 4; `pytest tests/` 7 incl. 2 new pins)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed:** default bind was `0.0.0.0:9900` (both `NewServer` and the
  `--web` flag) on an API with ledger-send, faucet, identity-rotate,
  peer-pair, and block-publish → default is now `127.0.0.1:9900`.
- **P0 fixed:** wildcard CORS on a value-moving API → loopback-only
  Origin reflection + `Vary`, plus an origin gate that 403s
  cross-origin writes (reads stay available; browsers enforce the
  missing echo). SSE `/api/events` had its own second wildcard — fixed
  the same way.
- **P1 fixed:** no fleet headers → `nosniff` + `no-referrer` + CSP
  `frame-ancestors` middleware on every response (XFO absent per fleet
  rule); verified live including the evil-Origin and 403 paths.
- **P1 fixed:** unbounded JSON bodies (`json.Decoder` straight off the
  wire on ~15 routes) → 1 MiB `MaxBytesReader` + generic 400s; explicit
  large-blob endpoints (block put/swarm fetch) keep their own limits.
- **P2 fixed:** internal `err.Error()` in 500s → generic `Internal
  error` (validation 400s and operational 404/504s intentionally keep
  their messages).
- App-serving layer already correct (sanitized slugs, traversal-blocked
  serve, own CSP) — untouched.

## L2 — User (9.5/10)

- Real ephemeral mesh node on `:18099` (own identity, live packets)
  served the full dashboard: radar, node identity, broadcast terminal,
  accounts, schedule — desktop + mobile screenshots inspected.

## L3 — Engineer (9.6/10)

- Rewrote the stale wildcard-CORS test into 4 fleet tests (reflect/
  omit matrix, origin gate, body-cap rejects, header middleware);
  added Python pins (dashboard zero-inline-handler + delegation
  coverage with function resolution, loopback-default + no-wildcard
  source pins).
- **P0 fixed (UI):** 178 inline `onclick=` across the 6k-line dashboard
  → `data-action` delegation with a generic dispatcher (numeric-arg
  coercion, stopPropagation flags, chained actions, external/copy/special
  cases); 3 programmatic `.onclick=` assignments → `addEventListener`.

## L4 — UI Proof (9.5/10)

- Ephemeral real node + headless Chrome desktop 1280 + mobile 390: full
  console renders, no overflow, all targets ≥44px, **zero console
  errors**. Screenshots inspected (PID-verified server, killed by PID,
  port free).

## L5 — Readability (9.5/10)

- Fix sites carry threat-model comments (browser-reachable value
  transfer, LAN-wide identity control); report notes the one accepted
  residual (unread-body endpoints ignore oversized payloads without
  buffering — nothing to exhaust).

## Files changed (local `ecf74cd` — NO remote configured, nothing to push)

- `pkg/web/server.go` — loopback default, CORS reflect + gate, fleet
  headers, body caps, generic 500s, SSE echo fix.
- `cmd/zothnet/main.go` — loopback `--web` default.
- `pkg/web/dashboard.html` — 178 inline handlers → delegation.
- `pkg/web/server_test.go`, `tests/test_zothnet_guardrails.py` — pins.

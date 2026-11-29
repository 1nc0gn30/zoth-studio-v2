# #160 `zoth-vault-daemon` — Zoth Vault Daemon (`:8787`, UP)

- **Roster:** `#160` · Service/Daemon · `daemon` · UP ·
  `/usr/local/bin/zoth-vault-daemon` (compiled Rust/axum binary;
  standing process — never touched, restarted, or replaced)
- **Surface audited:** `zoth-studio-og/vault-daemon/src/` (1961 lines:
  axum API + Argon2id/XChaCha20 store + sessions; live binary is a
  release build of this source), live `:8787` probed read-only
- **Baseline:** `8.80 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.5 / 9.6 / 9.0 / 9.6`) — **`PASS`**
- **Tests:** `12 / 12` green (`cargo test`: 8 pre-existing unit +
  4 new binary-level integration in `tests/http_fleet_guards.rs`)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Live unit verified read-only: loopback-only `:8787`, `/health`
  `ok:true`, pre-fix headers confirmed live (`XFO:DENY`, no CSP) —
  fix lands on the unit's natural restart (binary NOT replaced).
- **P1 fixed (fleet parity):** `X-Frame-Options: DENY` → removed per
  fleet rule (would blank the `:3000` studio iframe embed); CSP
  `frame-ancestors` allowlist added to the security-headers middleware
  covering every response.
- **P1 fixed:** no request body cap (axum 2 MB default, tower `limit`
  feature present but unwired) → `RequestBodyLimitLayer` 1 MiB;
  proven: 2 MiB POST answers 413 before reaching any handler.
- Unchanged and verified: loopback assert + risk-flag bind gate,
  exact/prefix localhost CORS predicate, Bearer-everywhere auth,
  unlock lockout, 0600/0700 store modes, no-store cache posture.

## L2 — User (9.5/10)

- Health/version verified live; unlock/key/export flows covered by
  unit tests + the pre-existing `smoke.sh` design, never fired at the
  live vault.

## L3 — Engineer (9.6/10)

- 4 new committed integration tests drive the REAL binary on
  ephemeral `:18099` (std-only, zero new deps): fleet-header matrix +
  XFO absence, CORS reflect/omit, oversize → 413, JSON 404 + headers.
  Daemon self-cleans (kill + tempdir removal via `Drop`).

## L4 — UI Proof (9.0/10)

- JSON API daemon — no UI surface (honestly capped). Proof is the
  binary-level HTTP matrix plus the live read-only probes above.

## L5 — Readability (9.6/10)

- Fix sites carry fleet-rule comments; report records the binary's
  pre-fix live state and why it was not replaced.

## Files changed (local `80684b2d8` — upstream ARCHIVED, no push possible)

- `zoth-studio-og/vault-daemon/src/main.rs` — CSP replaces XFO,
  1 MiB body cap.
- `zoth-studio-og/vault-daemon/tests/http_fleet_guards.rs` — new,
  4 integration tests.

# #164 `zoth-x-connector` — Zoth X Connector (`:8152`, UP)

- **Roster:** `#164` · Tool (CLI/Daemon) · `daemon` · UP ·
  `/tools/zoth-x-connector`
- **Surface audited:** `server.mjs` (loopback X API/vault/timer bridge,
  live `:8152` + ephemeral `:18099` proofs) + `public/app.js` console UI;
  live unit untouched (runs pre-fix code until restart)
- **Baseline:** `7.80 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.5 / 9.6 / 9.5 / 9.5`) — **`PASS`**
- **Tests:** `14 / 14` green (`node --test tests/`: was 11, +2 fleet
  tests +1 UI pin; file renamed to `x-connector.test.mjs` for directory
  discovery)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only bind verified live (`127.0.0.1:8152`, PID-verified;
  ephemeral `:18099` proof, killed, port free).
- **P0 fixed:** no CORS/Origin handling on routes that POST to X as the
  owner, write vault secrets, run posting slots, and control systemd —
  any website could drive them all. Loopback-only Origin reflection +
  cross-origin POST → 403 (socket destroyed, no keep-alive desync).
- **P1 fixed:** no fleet headers anywhere → `nosniff` + `no-referrer` +
  CSP `frame-ancestors` on JSON, static, 403, 404, OPTIONS, and SPA
  fallback paths (XFO absent per fleet rule).
- **P2 fixed:** malformed JSON crashed into a 500 leaking `err.message`
  → 400 with the safe message; all other exceptions → generic 500.
  Read-body oversize already drained + rejected (kept).
- **P2 fixed:** `sendTweet` had no timeout (hangs the post on a stalled
  TLS connection) → 8s timeout + destroy, matching the RPC prober.
- Vault file handling verified already-correct (0600/0700, masked
  previews, no raw keys over HTTP); traversal guard pre-existing.

## L2 — User (9.5/10)

- Full workstation proven via screenshots with an isolated HOME
  (honest `Missing Consumer Key` state): timer cards, schedule grid,
  accounts, composer, run/dry-run controls on desktop + mobile.

## L3 — Engineer (9.6/10)

- 3 new committed tests: fleet header/CORS/403 matrix incl. SPA-200 +
  headers, cross-origin/malformed/oversize matrix (ECONNRESET-tolerant,
  same class as #150), UI `escAttr` + no-inline-handler pins.
- Discovery fix: `test_*.mjs` → `*.test.mjs` (+ `npm test` path update),
  same trap as #129/#159.

## L4 — UI Proof (9.5/10)

- Ephemeral `:18099` + headless Chrome desktop 1280 + mobile 390: full
  console renders, no overflow, all targets ≥44px, **zero console
  errors**. Screenshots inspected.

## L5 — Readability (9.5/10)

- Fix sites carry threat-model comments (owner-token CSRF, secret-file
  handling, desync rationale).

## Files changed (pushed `09ed10d` to `1nc0gn30/zoth-x-connector`)

- `server.mjs` — loopback CORS + POST gate, fleet headers, 400/500
  mapping, tweet timeout.
- `public/app.js` — `escAttr` on post URLs.
- `tests/x-connector.test.mjs` (+rename), `package.json` — pins + discovery.

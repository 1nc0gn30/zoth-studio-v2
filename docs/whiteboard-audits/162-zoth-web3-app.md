# #162 `zoth-web3-app` — Zoth Web3 Desktop App (Electron, chroot)

- **Roster:** `#162` · OS App · `desktop` · on-demand ·
  `chroot /opt/zoth-web3-app` (Electron main + preload + UI, in
  `zoth-os/.../includes.chroot/opt/zoth-web3-app/`)
- **Surface audited:** `main.js` (514-line main process: window shell,
  IPC command runner, keygen, RPC/metrics), `preload.js` (contextBridge
  allowlists), `app.js` + `index.html` console UI, new
  `crypto-util.js`; no standing unit (desktop app, on-demand)
- **Baseline:** `7.20 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.4 / 9.6 / 9.5 / 9.6`) — **`PASS`**
- **Tests:** `5 / 5` green, new `tests/web3-app.test.mjs`
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed:** `webSecurity: false` on a wallet renderer → `true`.
  Verified safe: renderer loads only local files (no fetch/XHR,
  iframes, webviews anywhere); nav guard already forces external links
  out to the browser.
- IPC surface reviewed: preload allowlists 7 send / 7 receive channels
  (no `invoke`, sender spoofing neutralized via frozen fake event);
  `run-web3-cmd` is the documented local-terminal equivalent — kept,
  with the hardened renderer boundary above it.
- **P1 fixed:** generated Solana keypairs written `0644` in
  `~/.config/solana/` → `0600` file + `0700` dir (chmod-enforced).

## L2 — User (9.4/10)

- Full console proven via screenshots (terminal, keygen, RPC, contract,
  gas tabs all render; metrics stubbed outside Electron without
  throwing, by design).

## L3 — Engineer (9.6/10)

- **P0 fixed (fund-loss class, caught by the new tests):** the EVM
  "address" was `sha256(privkey)[-20:]` — no standard wallet can spend
  from it; funds sent there burn. Replaced with correct
  `secp256k1-pubkey → keccak256 → last-20-bytes`, verified against two
  FIPS vectors AND an independent keccak implementation (pycryptodome,
  byte-identical on the same key).
- **P0 fixed (fund-loss class, caught by the new tests):** base58
  emitted a phantom `1` for all-zero input (leading-zero Solana pubkeys
  displayed wrong). Rewrote the converter; pinned with `11`, 32×`1`,
  `112`, `ZiCa` vectors.
- **P0 fixed:** 28 inline `onclick=` → `data-action` delegation
  (incl. a generated template button); malicious-USB-style device
  strings + RPC error text now pass through `escapeHtml` (5 pinned
  slots); bridge-less preview stubs `zothIpc` instead of throwing.
- 5 committed tests: keccak vectors, EVM determinism + cross-impl
  agreement, base58 vectors incl. zero edge cases, main.js hardening
  pins, UI delegation + escape pins.

## L4 — UI Proof (9.5/10)

- Ephemeral `:18099` static + headless Chrome desktop 1280 + mobile
  390: full console renders, no overflow, all targets ≥44px, **zero
  console errors**. Screenshots inspected.

## L5 — Readability (9.6/10)

- Fix sites carry fund-loss rationale; crypto module documents the
  keccak domain choice; report records the independent cross-check.

## Files changed (pushed `1fce0e33` to `NullAITech/zoth-os`, gate PASS)

- `opt/zoth-web3-app/crypto-util.js` — new (keccak-256, base58, EVM).
- `opt/zoth-web3-app/main.js` — uses crypto-util, 0600/0700 keys,
  `webSecurity: true`.
- `opt/zoth-web3-app/{index.html,app.js}` — delegation + escaping.
- `opt/zoth-web3-app/tests/web3-app.test.mjs` — new, 5 tests.

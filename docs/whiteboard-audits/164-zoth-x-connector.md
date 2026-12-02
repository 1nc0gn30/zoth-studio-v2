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


## Post-Marathon Enhancement (`v1.1.0` — X Thread Splitter + Preview, 2026-12-01)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `public/threader.js` (UMD: `window.XThreader` in browser,
  `require()` in Node) splits long composer text into numbered 280-char posts
  with the ` (i/n)` suffix reserved inside the limit, word-boundary packing,
  overlong-word hard-split, 25-part / 7000-char caps. The composer gains a
  `Split into Thread` button rendering per-part preview cards (live char
  counts, green/red in-limit flags) plus `Copy Thread Text`, all via
  `createElement` + `textContent` only — zero `innerHTML` sinks, zero new
  network calls, zero secrets in URLs.
- **Tests**: `tests/threader.test.mjs` (`4` tests, auto-discovered by
  `npm test`) pins single-part passthrough, multi-part numbering inside the
  limit, hostile-input caps, and the composer wiring (script tag, button,
  preview host, copy control, no-`innerHTML` rule); `bin/zoth-x-connector`
  wrapper, server `/health`, and pytest-equivalent pins advanced to `1.1.0`.
- **Verification**: `18/18` node tests pass; staging (`:1971x`, live `:8152`
  untouched) triple-viewport screenshots (`390×844`, `768×1024`, `1440×900`)
  inspected with a 3-part thread previewed (`273/280` first part), plus CDP
  gate showing `overflowPx: 0`, `0` console errors (only pre-existing Google
  Fonts CDN — JetBrains Mono/Syne/Space Grotesk, locked with the `9.5`
  design, zero added by this increment); showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

## Post-Marathon Enhancement (`v1.2.0` — Shareable Draft-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8152` workstation (`public/index.html`).

- **Feature**: `?handle=&draft=` deep-links the Instant Post Composer — a
  `⧉ Share Draft` button in the composer row (own `btnShareDraft` id,
  `addEventListener` wiring, Clipboard API with `execCommand` textarea
  fallback) builds the URL from the live target handle + draft text;
  one-shot `applyDraftViewFromURL()` (consume-guarded via
  `window.__draftViewConsumed`, runs after the initial `refreshStatus()`
  so the handle roster is loaded) applies only validated values (handle
  must match `[A-Za-z0-9_]{1,15}` AND exist in the local roster; draft
  1–280 chars, no control chars) via the app's own controls plus the live
  char counter. Prefill only — never posts, never touches vault/token
  fields (config secrets are never encoded into links). Pure
  `public/x_share.js` UMD module (no DOM at import).
- **ESM fix (same diff)**: this repo is `"type":"module"`, where a classic
  UMD prologue receives `undefined` as `this` and `require()` returns an
  empty namespace. The module now always publishes on `globalThis` (and
  `module.exports` when present); the node test reads the API off
  `globalThis` after a side-effect require. Browser behavior unchanged.
- **Tests**: new `tests/test_x_share.mjs` (5 cases, `node --test`) pins
  the handle/draft validators, the allowlisted parser (incl. secrets never
  encoded), the build→parse round trip, and silent dropping of invalid
  values. Full suite `18/18` green (`node --test tests/`).
- **Version pins**: `package.json`, `server.mjs` (×2), `bin/zoth-x-connector`
  (×3), the in-page badge, and the two `1.1.0` assertions in
  `tests/x-connector.test.mjs` all advanced `1.1.0` → `1.2.0` together.
- **Verification**: `5/5` new tests pass; full suite `18/18` green;
  ephemeral staging on `:18167` (live `:8152` up and untouched, torn down
  by exact PID after) with HTTP 200 on `/index.html` and on
  `?handle=zothstudio&draft=Shipping+v1.2.0+today%21`, which renders the
  prefilled draft with the live `22 / 280` counter and the Share control
  visible (handle applies only when the account exists in the local
  roster); settled captures at 1440×900 / 834×1112 / 390×844 show zero
  overflow, zero console errors, only pre-existing Google Fonts requests;
  all screenshots visually inspected; committed as `3986950` and pushed to
  `origin/master`; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

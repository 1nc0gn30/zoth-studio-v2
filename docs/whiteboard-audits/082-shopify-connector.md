# #082 Shopify Connector — Whiteboard Audit (v2 `9.74 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `shopify-connector` — Shopify GraphQL Admin API & POD Sync Engine |
| Type | Tool (browser) — cockpit + REST API + stdio MCP + CLI |
| Standalone port | `:8113` (loopback-only by default) |
| Proof port | `:18099` (ephemeral; killed after verification) |
| Version audited | `v2.5.0` (`package.json`) / health reports `1.0.0` (left untouched — see L5) |
| Date | `2026-11-28` |
| v1 baseline | `6.40 / 10` (`NEEDS FIX`) |
| v2 final | **`9.74 / 10`** (`L1 9.7 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (6/10).** Loopback bind, trusted-Origin CORS echo, POST Origin
gate, `_safe_rel` traversal guard, and live-safety dry-run default were
already in place. Gaps: no `Host` allowlist (DNS-rebinding), unbounded POST
body reads (`int(Content-Length)` itself crashable), `float()`/`int()` on
raw query/JSON input → unhandled 500s, hardcoded `:8113` in `/health` and
SSE init, versioned `Server` banner, no `Vary`/`Referrer-Policy`, thin CSP.

**L2 User (8/10).** Real offline simulator (4-product catalog), working
audit/profit/transpile/draft flows, CLI + MCP paths. No fake stubs found;
live writes correctly default to dry-run.

**L3 Engineer (6/10).** 35 tests (bind-host, live-safety, traversal, server
integration). Secret scan: only `shpat_TEST_SECRET_0000` test fixture — no
real credentials. XSS: product fields rendered via `escapeHtml`; SSE
user-content escaped. Gaps: engine functions assumed well-typed input
(`.get`/`.strip`/`.lower`/`float` on attacker JSON → 500), string `sizes`
iterated char-by-char, string `inventoryQuantity` broke `sum()`.

**L4 UI (7/10).** Renders but unverified viewports/console before this pass.

**L5 Readability (7/10).** Accurate docs; `package.json 2.5.0` vs health
`1.0.0` mismatch left untouched (no canonical evidence which is release
truth; changing either is a product decision).

## Remediation (all in tool repo; no standing services touched)

`src/shopify_connector/server.py`:
- `_is_trusted_host` + `_deny_non_loopback_host` on GET/POST/OPTIONS
  (explicit non-loopback-IP → `False`; no unbound-variable path).
- `_read_json_body` — safe `Content-Length` parse, **1 MiB cap → 413**,
  decode/parse/type errors → **400** (dict-only).
- Per-endpoint coercion: `/api/audit` (str tags accepted, else 400),
  `/api/profit` (numeric floats, str plan, else 400), `/api/transpile`
  (dict guaranteed), `/api/products?limit` (int parse, clamped 1–200).
- Health + SSE init report the **bound** port, not hardcoded `:8113`.
- Neutral `Server: ShopifyConnector` banner; `Vary: Origin`,
  `Referrer-Policy`, full CSP (same-origin + `unsafe-inline` audited
  first-party + Google Fonts; product images are local assets).
- No `X-Frame-Options` (breaks the `:3000` Studio embed; CSP
  `frame-ancestors` is the policy).

`transpiler.py` / `seo_engine.py` / `client.py`: non-dict/non-str/non-list
input coercion, price fallback, list-only sizes/colors, numeric-only
`inventoryQuantity` sum, `ValueError` on non-numeric margins.
`cli.py`: deduped `_default_bind_host` (imports the canonical one).

Tests: new `tests/test_loopback_guards.py` (13 tests: Host/Origin/body/
limit/profit/tags/traversal/port). Updated the stale `port == 8113`
assertion to the bound test port. **48 passed.**

## Ephemeral Proof (`:18099`, then killed via socket-table PID `740850`)

- `GET /health` → `200`, `"port": 18099`, simulation mode.
- Evil `Host:` → **403**; evil `Origin:` POST → **403**; 1.1 MB body →
  **413**; `?limit=abc` → **400**; `retail_price: "lots"` → **400**;
  traversal (`/etc/passwd`, encoded) → SPA fallback **200** with `0`
  `root:` matches (no leak).
- Live `POST /api/audit` → `score 100, grade A+`.
- Response headers carry `Server: ShopifyConnector`, `Vary: Origin`,
  `X-Content-Type-Options`, `Referrer-Policy`, full CSP.
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full cockpit render, no overflow, live margin math (`57.5%`),
  zero console errors.

## Residual Notes

- Health `version: "1.0.0"` vs `package.json 2.5.0`: flagged, not changed.
- Studio tree has a pre-existing unrelated `M public/api/workstations.json`
  (notes-reviewer lines); left uncommitted.
- `HEAD` returns `501` (stock `BaseHTTPRequestHandler`); GET verified instead.

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Preset Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?preset=&op=` deep-links the Shopify deck — a `Copy Share Link`
  button (MUI, `>= 44px`, `Copied Share Link` feedback) under the Copy Admin API curl
  action builds the URL from the live preset + GraphQL operation via a new pure
  zero-dependency engine module `src/utils/shopifyDeepLink.js` (mirrored byte-identically to
  `server/shopify-deep-link.mjs` per the enforced parity test, wired into the
  `npm test` chain as `test-shopify-deep-link`); one-shot prefill applies the validated
  preset (`japandi-poster|heavyweight-hoodie|ceramic-mug-set`) to all listing fields plus
  the validated operation (`productCreate|productUpdate|inventorySetQuantities|productsSearch`)
  on mount (defaults preserved when params are absent), manual picks win after and are
  mirrored back to the URL via `replaceState`. The prefill initializer falls back to the
  immutable navigation-entry URL since the shell strips query params on deck switch; the
  mirror effect is placed after all state it reads (a placement learned from a TDZ crash
  during #081 review). No Studio API schema changed, so no `test-serve.mjs` pin update was
  required.
- **Tests**: new `scripts/test-shopify-deep-link.mjs` (3 cases) pins mirror parity,
  preset/op allowlists, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/shopify-connector` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?preset=heavyweight-hoodie&op=inventorySetQuantities`
  selects the hoodie preset with the inventory operation, `Copy Share Link` rendered);
  desktop/tablet/mobile screenshots visually inspected; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

## 8. Post-Marathon Enhancement (`v2.6.0` — Shareable Simulator Replay Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?retail=&pod=&ship=&plan=&ads=&preset=&q=` replay-links the
  standalone `:8113` simulator deck — a `⧉ Copy replay link` button
  (`data-action="copy-replay-link"`, delegated click, no new inline `onclick`)
  beside catalog search builds the URL from the live simulator + preset + query
  state; one-shot `applyReplayFromURL()` (consume-guarded) applies validated
  numerics (`retail 5–9999`, `pod 1–9999`, `ship 0–999`), allowlisted plan
  (`basic|shopify|advanced`) and preset (`sweatshirt|mug|tote`), plus the
  `≤ 80`-char catalog query, then re-runs margin calc + transpile + search.
  Invalid/absent params keep defaults. Version pinned to `v2.6.0`
  (`package.json`, `cli.py`, deck brand).
- **Tests**: new `tests/test_replay_links.py` (6 cases) pins the copy control +
  delegation, the one-shot applier, plan/preset allowlists + numeric bounds,
  serialized control IDs, the `5`-handler inline baseline, and the `2.6.0` pins.
- **Verification**: `6/6` new tests pass; full suite `54/54` green
  (`PYTHONPATH=src python3 -m pytest -q`); ephemeral staging on `:18113` (live
  `:8113` untouched, torn down by exact PID after); exact-px headless capture
  (`390×844`, `834×1112`, `1440×900`) of
  `?retail=59.95&pod=19.00&ship=0&plan=shopify&ads=1&preset=mug&q=mug` shows the
  replay applied live (margin `50.2%`, `v2.6` brand), no visible overflow, `0`
  new non-loopback requests; all three screenshots visually inspected;
  committed as `81ef015` and pushed to `origin/main`; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

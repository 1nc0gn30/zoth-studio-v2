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

# #085 storefront-catalog — Whiteboard Audit (v2 `9.73 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `storefront-catalog` — YourDigitalSpace POD Showcase (10 master listings, 62.6% blended margin) |
| Type | Tool (CLI/Daemon) — read-only catalog daemon, on-demand `:8143` |
| Scope | `server.py` (189 lines + hardening), `tests/test_http_guards.py` (new), CLI `--status/--json` |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `2.5.0` (consistent: `--version`, status payload) |
| Date | `2026-11-28` |
| v1 baseline | `6.10 / 10` (`NEEDS FIX`) |
| v2 final | **`9.73 / 10`** (`L1 9.7 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (5/10). P0**: `/api/payloads/<id>` joined the raw path segment
into `payloads/` candidates with no sanitization — `/api/payloads/../../server`
resolved outside the payload dir and any valid-JSON file on disk was served
(arbitrary JSON file read + exception-text 500s). **P1**: CORS `*` on all API
responses while `/api/drafts` serves pre-publish draft data; no `Host`
allowlist (DNS rebinding). **P2**: exception text in 500 bodies (info
disclosure); versioned default banner; no `Vary`/XCTO/Referrer-Policy/CSP;
directory listings enabled; `log_message` assumed non-empty args.

**L2 User (8/10).** Real 10-listing catalog, working payload/drafts/health
endpoints, functional `--status`/`--json` CLI (verified live JSON). No stubs;
no POST surface at all (read-only by design — smallest possible API).

**L3 Engineer (7/10).** 40 tests on catalog data + endpoints, none on HTTP
guards. Secret scan clean. L5: version unanimous `2.5.0`, docs accurate.

**L4 (7/10).** Page rendered but unverified before this pass.

## Remediation (tool repo only; no standing services touched)

- **P0 traversal**: payload ids must match `^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$`
  after unquoting (no slashes/drives); anything else → 404. Candidates now
  only ever join a single safe segment.
- **P1**: loopback `Host` 403 on GET/OPTIONS, trusted-origin CORS echo +
  `Vary` (no more `*`), `Cache-Control: no-store` on API JSON.
- **P2**: generic 500 bodies (detail to stderr only), neutral
  `Server: StorefrontCatalog`, `list_directory` → 404, crash-proof
  `log_message`; XCTO / `Referrer-Policy: no-referrer` / full CSP
  (first-party `unsafe-inline` + Google Fonts; no X-Frame-Options by rule)
  injected via `end_headers` so static + error responses are covered too.
- Tests: new `tests/test_http_guards.py` (12 tests: helpers, Host/CORS/
  banner/headers, payload traversal battery incl. encoded `..`, static
  traversal, no listing, drafts shape). **Suite: 52 passed** (40 + 12).
- Studio: added `/tools/storefront-catalog` to `scripts/test-routes.mjs`
  (dist page already shipped); suite 107/107 green.

## Ephemeral Proof (`:18099`, then killed)

- `GET /api/health` → `200 healthy`, 10 listings; CLI `--status --json` → valid JSON.
- Evil `Host:` → **403**; traversal (`../../server`, encoded `..`, `/etc/passwd`,
  `C:/Windows/win`) → **404** with `0` `root:` matches and no code leakage.
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full showcase render (hero, margin cards, treasury engine), no overflow,
  CSP-active fonts/styles intact, zero console errors.

## Residual Notes

- Read-only daemon: no POST/PUT surface, so no body-cap/Origin-gate code
  was needed — noted as a deliberate non-finding, not a gap.
- `HEAD` unimplemented (stock handler → 501); GET verified instead.

## Post-Marathon Enhancement (`v2.6.0` — Shareable ?cat/&q/&orders= Replay Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?cat=&q=&orders=` replay-links the showcase — a
  `⧉ Copy replay link` control (direct `addEventListener`, no new inline
  `onclick`) builds the URL from the live category + search + calculator
  orders; one-shot `applyReplayFromURL()` (consume-guarded) applies the
  allowlisted category (`all|apparel|mugs|totes|wall_art|crafting`), the
  `≤ 80`-char query, and the `1–50` order count, re-runs grid + calculator
  as prefill only. Version pinned to `v2.6.0` (`server.py` payload/CLI,
  deck brand).
- **Tests**: new `tests/test_replay_links.py` (5 cases) pins the copy control
  + wiring, the one-shot applier, category allowlist + query/order bounds,
  the no-new-inline-handler rule, and the `2.6.0` pins. Full suite `57/57`
  green (`PYTHONPATH=. python3 -m pytest -q`).
- **Verification**: ephemeral staging on `:18143` (live `:8143` up and
  untouched, torn down by exact PID after); exact-px headless capture
  (`390×844`, `834×1112`, `1440×900`) of `?cat=mugs&q=mug&orders=12` shows
  the Mugs tab + query active, the calculator at 12 orders/day, and the
  copy control, no visible overflow; all screenshots visually inspected;
  committed as `da6de5f` and pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

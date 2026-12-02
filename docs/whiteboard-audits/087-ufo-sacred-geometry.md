# #087 ufo-sacred-geometry — Whiteboard Audit (v2 `9.72 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `ufo-sacred-geometry` — Parametric Sacred Geometry & Agro-Glyph CAD Studio |
| Type | Tool (browser) — REST API + CAD studio, on-demand `:8083` |
| Scope | `src/ufo_sacred_geometry/ui_server.py` (live handler), `cli.py` fallback `StudioHTTPHandler`, `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `2.5.0` (stats payload; banner neutralized, no version claim) |
| Date | `2026-11-28` |
| v1 baseline | `5.90 / 10` (`NEEDS FIX`) |
| v2 final | **`9.72 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (5/10).** Loopback bind only. Gaps: **P1** static traversal —
`_find_public_file` resolved the raw path with no containment (`/..` escaped
`public/`); CORS `*`; no `Host` gate; unbounded body reads; no POST Origin
gate. **P1 DoS**: every numeric generation input (`count`, `rings`, `turns`,
`arms×per_arm`, `radius`, …) flowed raw into generator loops — `count=10^9`
would hang a thread, garbage → 500.

**L2 User (8/10).** Real parametric engine (12 presets, SVG/DXF/OBJ,
stats/diagnostics, MCP + CLI). Page renders client-side; server
`svg_preview` consumed by agents/CLI, not injected into the DOM (verified —
no `svg_preview` sink in `public/index.html`). Preset catalog is a static
in-page literal.

**L3 Engineer (6/10).** 92 tests, none on HTTP guards. Secret scan clean.
No `eval`/shell in the request path (sockets-free pure-math engine).

**L4 (7/10).** Page rendered but unverified before this pass.

## Remediation (tool repo only)

`ui_server.py`: loopback Host 403 (all methods), `_safe_rel` + `realpath`
containment in `_find_public_file` (no listings ever), 1 MiB body cap → 413,
malformed/non-dict → 400, POST Origin gate with JSON 403s, trusted-origin
CORS echo + `Vary`, neutral `Server: SacredGeometry`, XCTO /
`Referrer-Policy: no-referrer` / full CSP on every response, generic 500
bodies (detail to stderr only).

Input contract: `_sanitize_pattern` (snake_case token — also filename/SVG-title
safe), `_sanitize_params` with per-key int/float clamp tables (rings ≤12,
turns ≤24, count ≤5000, arms ≤24, per-arm ≤500, symmetry ≤64, …); unknown
keys pass as truncated strings, containers dropped. Enforced in both
`_handle_generate` and `_handle_export`, covering GET query strings and POST
bodies.

`cli.py` dead-but-shipped `StudioHTTPHandler`: same Host/CORS guards,
sanitized pattern/theme/format tokens, clamped numerics via shared helpers,
containment-checked static fallback (no more CWD `super().do_GET()`),
neutral banner.

Tests: new `tests/test_http_guards.py` (15 tests); stale CORS-`*` assertion
updated to the hardened contract. **Suite: 105 passed** (90 + 15).
Studio: `/tools/ufo-sacred-geometry` route added (dist page shipped);
**109/109 routes green.**

## Ephemeral Proof (`:18099`, then killed)

- Health `200`; evil `Host:` → **403**; evil `Origin:` POST → **403**;
  1.1 MB body → **413**; traversal (plain + encoded) → **404**, `0`
  `root:` matches; `pattern: ../../etc/passwd` → **400** snake_case error;
  `count: 10^9` → **200** with **5000** primitives (DoS neutralized live).
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full CAD studio (pattern grid, Flower-of-Life canvas, inspector, AST),
  "Python Server Online" (live API connected), no overflow, zero console
  errors.

## Residual Notes

- MCP stdio + in-process engine calls trust their (agent-side) inputs by
  design; the HTTP boundary is the enforced perimeter — documented here.
- `HEAD` unimplemented (stock handler → 501); GET verified instead.

## Post-Marathon Enhancement (`v2.6.0` — Shareable ?shape/&cat/&params= View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?shape=&cat=&radius=&iter=&sym=&phi=` (+`stroke/rot/rings/fill`)
  replay-links the CAD deck — a `⧉ Copy view link` control (direct
  `addEventListener`, no new inline `onclick`) builds the URL from live
  state; one-shot `applyViewFromURL()` (consume-guarded, independent
  DOMContentLoaded listener) applies the shape against the **live PRESETS
  array** (`PRESETS.some(p => p.id === shape)`, no hardcoded list to drift),
  the category via the **real chip click path** (so presets, labels and
  active states stay consistent), and slider values clamped to each
  control's own min/max, then re-renders geometry + grid. Prefill only —
  no auto-export, no network calls.
- **Tests**: new `tests/test_view_links.py` (5 cases) pins the copy control
  + wiring, the one-shot applier (+re-render), live PRESETS allowlist +
  category allowlist, the no-new-inline-handler rule, and the `2.6.0`
  pins. Full suite `110/110` green (`PYTHONPATH=. python3 -m pytest -q`).
- **Verification**: ephemeral staging on `:18152` (live `:8083` up and
  untouched, torn down by exact PID after); exact-px headless capture
  (`390×844`, `834×1112`, `1440×900`) of
  `?shape=metatrons_cube&cat=sacred&radius=320&iter=12&sym=8&phi=1.7` shows
  Metatron's Cube rendered with D6 symmetry, sliders at 320/12/8/1.7, the
  Sacred Classical chip active, and the copy control — zero console errors,
  zero external requests, zero overflow; all screenshots visually inspected;
  committed as `8171704` and pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

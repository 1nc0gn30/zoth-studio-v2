# #095 webmcp-protocol-inspector — Whiteboard Audit (v2 `9.72 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `webmcp-protocol-inspector` — WebMCP JSON-RPC 2.0 Suite (schema audit, wire sim, presets) |
| Type | Tool (webgpu) — on-demand `:8142` (no standing unit) |
| Scope | `server.py` (full daemon + REST), `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `1.0.0` |
| Date | `2026-11-28` |
| v1 baseline | `6.20 / 10` (`NEEDS FIX`) |
| v2 final | **`9.72 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (6/10).** Loopback-only bind, dynamic health port. Gaps: CORS
`*` (×3); no `Host` gate; no POST Origin gate; unbounded body reads
(`int()` itself crashable); non-dict JSON → `.get` AttributeError → 500;
malformed JSON leaked exception text in the 400; static served via raw
`lstrip("/")` join with only a prefix check (no unquoting, no `..`
filtering, sibling-prefix bypass); default version banner; no `Vary`/
XCTO/Referrer/CSP. Non-dict `schema` crashed the auditor instead of 400.

**L2 User (8/10).** Real schema grader (100-point rubric), live wire
simulator, preset catalog, grade/token meter. Live `POST /api/rpc/simulate`
round-tripped a framed envelope. No stubs.

**L3 Engineer (7/10).** 4 tests incl. live-server integration. Secret scan
clean. Page renders exclusively via `textContent` (zero `innerHTML`
sinks) — no page changes required. RPC `params`/`id` echo stays in JSON
context (no sink).

## Remediation (tool repo only; nothing standing)

- Host 403 on all methods (+OPTIONS); JSON 403 on evil-Origin POSTs;
  trusted-origin CORS echo + `Vary` (no more `*`).
- 1 MiB body cap → **413**; malformed/non-dict → **400**;
  `Content-Length` parse hardened.
- `_safe_rel` (unquote + `..`/drive filter) plus `resolve()` containment
  with separator check on static (SPA fallback preserved); generic 404
  bodies (no exception text anywhere).
- Non-dict `schema` → 400; `audit_schema` hardened against non-dict
  input; RPC `method` coerced and length-capped.
- Neutral `Server: WebMcp`; XCTO / `Referrer-Policy: no-referrer` / full
  CSP on every response (same-origin + `unsafe-inline` + Google Fonts).
- Tests: new `tests/test_http_guards.py` (11 tests: helpers + live
  guards). **Suite: 15 passed** (4 + 11).
- Studio: `/tools/webmcp-protocol-inspector` route added (dist page +
  registry entries already shipped); **116/116 routes green.**

## Ephemeral Proof (`:18099`, then killed)

- Health `200` (+ dynamic `"port": 18099`); evil `Host:` → **403**;
  evil `Origin:` POST → **403**; 1.1 MB body → **413**; malformed/
  non-dict → **400**; live RPC simulate → framed `200` envelope.
- Traversal (plain + encoded) → SPA fallback **200**, `0` `root:x:`
  matches.
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full suite (grade A+ 100/100, schema editor, dispatch + wire logs),
  no overflow, zero console errors.

## Post-Marathon Enhancement (deck `v1.1.0` — Shareable Preset-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8142` cockpit (`public/index.html`).

- **Feature**: `?preset=0|1|2` deep-links the schema preset — a
  `⧉ Copy Preset Link` button in the preset bar (own `btn-copy-preset` id,
  `addEventListener` wiring, Clipboard API with `execCommand` textarea
  fallback) builds the URL from the live active preset; one-shot
  `applyPresetViewFromURL()` (consume-guarded via
  `window.__presetViewConsumed`, runs in `DOMContentLoaded` after the
  default audit) applies the allowlisted index through the app's own
  `loadPreset()`. Prefill only — never dispatches a frame. Pure
  `public/webmcp_share.js` UMD module (no DOM at import).
- **Root-cause fix (same diff)**: `loadPreset()` indexed all `.btn-preset`
  buttons page-wide, so the theme toggle (and the new copy button) shifted
  preset indices — `?preset=2`-style activation mis-marked the active chip.
  Scoped to `.preset-bar .btn-preset:not(#btn-copy-preset)`; verified live
  that exactly the requested preset carries `active`.
- **Tests**: new `tests/test_webmcp_share.mjs` (5 cases, `node --test`)
  pins the preset allowlist, the parser, the build→parse round trip,
  silent dropping of invalid indices, and the preset count. Full Python
  suite `15/15` green (`python3 -m pytest tests/ -q -p no:cacheprovider`).
- **Verification**: `5/5` new tests pass; full suite `15/15` green;
  ephemeral staging on `:18166` (live `:8142` up and untouched, torn down
  by exact PID after) with HTTP 200 on `/index.html` and on
  `?preset=2`, which renders the System Diagnostics schema with exactly
  that chip active and the Copy control visible; settled captures at
  1440×900 / 834×1112 / 390×844 show zero overflow, zero console errors,
  zero external requests; all screenshots visually inspected; committed as
  `a83040a` and pushed to `origin/main`; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

## Residual Notes

- `HEAD` unmapped (stock 501); GET verified instead.

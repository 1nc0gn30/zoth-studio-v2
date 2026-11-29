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

## Residual Notes

- `HEAD` unmapped (stock 501); GET verified instead.

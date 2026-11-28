# #093 web-security-guard — Whiteboard Audit (v2 `9.72 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `web-security-guard` — Web Security Posture Studio (headers, CSP, SRI, WCAG, TLS, diff, patch) |
| Type | Tool (browser) — on-demand `:8125` (no standing unit) |
| Scope | `src/web_security_guard/ui_server.py` (full REST + static), `src/web_security_guard/mcp_server.py` (8 MiB fetch cap), `public/index.html` (XSS sink escaping), `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `1.0.0` |
| Date | `2026-11-28` |
| v1 baseline | `5.90 / 10` (`NEEDS FIX`) |
| v2 final | **`9.72 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (4/10). P0**: static files served via raw `lstrip("/")` join
into `public/` — `/sub/../../etc/passwd` escaped the web root and served
arbitrary local files. **P1**: CORS `*`; no `Host` gate; no POST Origin gate
(only a non-JSON HTML `send_error`); unbounded body read (`int()` itself
crashable); silent `{}` fallback masked malformed JSON. **P1**: the
`/api/patch/apply` endpoint passed an unvalidated `project_dir` straight to
the filesystem writer. **P0**: `/api/secrets`, `/api/supply-chain`, and the
`/api/isolation` URL path funneled **arbitrary local file paths** into
`fetch_or_read_content` — full local file read over loopback.
`X-Frame-Options: DENY` on JSON (breaks `:3000` embeds); no `Vary`/XCTO/
Referrer/CSP; versioned impersonating banner.

**L2 User (8/10).** Real audit engines (headers, CSP builder, SRI, WCAG,
TLS inspect, diff compare, supply-chain, secrets, isolation). SSRF-shaped
URL fetching is the tool's stated purpose (operator-driven audits of
operator-chosen targets, loopback-only, no credential forwarding) —
accepted by design, documented as residual.

**L3 Engineer (7/10).** 300 tests, none on HTTP guards. Secret scan clean.
Page already used `escapeHtml()` in most sinks; the remaining raw sinks
(audit finding fields, cert SAN hostnames, sim labels) are server- or
defensively-computed — escaped anyway for uniformity. No eval, no remote
code execution paths.

## Remediation (tool repo only; nothing standing)

- Host 403 on all methods (+OPTIONS); JSON 403 on evil-Origin POSTs;
  trusted-origin CORS echo + `Vary` (no more `*`); no XFO anywhere.
- 1 MiB body cap → **413**; malformed/non-dict → **400**;
  `Content-Length` parse hardened; `log_message` crash-proof.
- `_safe_rel` + `resolve()` containment on static (no listings ever);
  neutral `Server: WebSecGuard`; XCTO / `Referrer-Policy: no-referrer` /
  full CSP on every response; generic 500 bodies (detail to stderr only).
- `/api/*` inputs coerced and bounded: SSL `port` 1–65535, `entropy`
  0–8, all numerics validated (garbage → 400, never 500).
- **Local-file exfil closed**: `/api/secrets`, `/api/supply-chain`, and
  the `/api/isolation` URL path now require `http(s)` URLs (400 otherwise);
  audit/diff targets likewise gated.
- **Patcher confined**: `_resolve_project_dir` canonicalizes and refuses
  sensitive locations (`/`, `/etc`, `/root`, `/proc`, `/sys`, `/dev`,
  `/run`, `/var`, `/boot`, `/usr…`, `~/.ssh`, `~/.gnupg`) plus
  non-directories.
- `fetch_or_read_content` capped at 8 MiB (DoS guard for scanners).
- UI: `escapeHtml` on the remaining server/target-influenced sinks;
  scripts pass `node --check`.
- Tests: new `tests/test_http_guards.py` (15 tests: helpers + live
  guards). **Suite: 315 passed** (300 + 15).
- Studio: `/tools/web-security-guard` route added (dist page + registry
  entries already shipped); **114/114 routes green.**

## Ephemeral Proof (`:18099`, then killed)

- Health `200`; evil `Host:` → **403**; evil `Origin:` POST → **403**;
  1.1 MB body → **413**; malformed/non-dict → **400**; bad numerics →
  **400**; traversal (plain + encoded) → **404**, `0` `root:x:` matches.
- `/api/secrets {"target":"/etc/passwd"}` → **400** (was full file
  contents); `/api/patch/apply {"project_dir":"/etc"}` → **400**
  "refusing to patch sensitive location".
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full Security Studio (A+ gauge, tabs, simulator grid), no overflow,
  CSP-active fonts/styles; **zero console errors** after fixing a
  misnamed escaper the first capture caught (`escHtml` vs the page's own
  `escapeHtml`).

## Residual Notes

- SSRF-shaped fetching of operator-chosen URLs is the audit feature
  itself (accepted, documented); loopback-only + Origin gates bound it.
- `HEAD` maps to `do_GET` and writes a body (stock-handler quirk);
  harmless, noted.
- `server_version` removed the impersonating `Google-*` banner text.

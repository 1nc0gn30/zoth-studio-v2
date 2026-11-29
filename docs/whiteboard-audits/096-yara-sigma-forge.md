# #096 yara-sigma-forge — Whiteboard Audit (v2 `9.71 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `yara-sigma-forge` — YARA-X & Sigma Threat Rule Forge (entropy radar, MITRE mapping) |
| Type | Tool (browser) — on-demand `:8133` (no standing unit) |
| Scope | `server.py` (single-file daemon + engine + REST), `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `3.4.0` (page badge; health reports `3.3.0` — left untouched, no canonical evidence) |
| Date | `2026-11-29` |
| v1 baseline | `6.10 / 10` (`NEEDS FIX`) |
| v2 final | **`9.71 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (6/10).** Loopback-only bind, dynamic health port. Gaps: CORS
`*` (×4); no `Host` gate; no POST Origin gate; unbounded body reads
(`int()` itself crashable); non-dict JSON → `.get` AttributeError →
dropped connections; malformed JSON variants handled inconsistently;
static served via raw join with only a prefix check (no unquoting, no
`..` filtering, sibling-prefix bypass); directory listings enabled;
default version banner; no `Vary`/XCTO/Referrer/CSP.

**L2 User (8/10).** Real detection engine (5 built-in threat presets,
rolling Shannon entropy, YARA-X/Sigma/MITRE compilers). Live scan of a
ransomware string returned `SUSPICIOUS` with matched rule names. No stubs.
Regex patterns are fixed builtins (no user-supplied-pattern ReDoS).

**L3 Engineer (7/10).** 3 tests. Secret scan clean. Page renders via
`textContent` engine-wide (no `innerHTML` sinks) — no page changes needed.

## Remediation (tool repo only; nothing standing)

- Host 403 on all methods (+OPTIONS); JSON 403 on evil-Origin POSTs;
  trusted-origin CORS echo + `Vary` (no more `*`).
- 1 MiB scan cap → **413**; malformed/non-dict/non-str payload → **400**
  (typed rejection instead of dropped connections); `Content-Length`
  parse hardened.
- `_safe_rel` (unquote + `..`/drive filter) plus `resolve()` containment
  with separator check on static; `list_directory` → 404.
- Neutral `Server: YaraForge`; XCTO / `Referrer-Policy: no-referrer` /
  full CSP (same-origin + `unsafe-inline` + Google Fonts) on every
  response.
- Tests: new `tests/test_http_guards.py` (12 tests: helpers + live
  guards). **Suite: 15 passed** (3 + 12).
- Studio: `/tools/yara-sigma-forge` route added (dist page + registry
  entries already shipped); **117/117 routes green.**

## Ephemeral Proof (`:18099`, then killed)

- Health `200` (+ dynamic `"port": 18099`); evil `Host:` → **403**;
  evil `Origin:` POST → **403**; 1.1 MB body → **413**; malformed/
  non-dict/non-str → **400**; live scan → `SUSPICIOUS` verdict.
- Traversal (plain + encoded) → **404**, `0` `root:x:` matches; no
  directory listing.
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full forge (presets, entropy radar, compiled rule suite), no overflow,
  zero console errors.

## Residual Notes

- Health `version: "3.3.0"` vs page badge `v3.4.0`: flagged, not changed.
- Regex scanning is linear-time on fixed builtin patterns; the 1 MiB cap
  bounds worst-case work.
- `HEAD` unmapped (stock 501); GET verified instead.

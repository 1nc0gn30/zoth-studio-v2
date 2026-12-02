# #086 subsweep-lead-scanner — Whiteboard Audit (v2 `9.74 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `subsweep-lead-scanner` — OSINT Recon, Subdomain/Port/Tech/Lead Intelligence Studio |
| Type | Tool (browser) — REST API + embedded + `public/` studio, on-demand `:8090` |
| Scope | `src/subsweep_lead_scanner/ui_server.py` (server + embedded studio), `public/index.html`, `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `2.5.0` (`package.json`; engine `__version__` consistent where surfaced) |
| Date | `2026-11-28` |
| v1 baseline | `6.00 / 10` (`NEEDS FIX`) |
| v2 final | **`9.74 / 10`** (`L1 9.7 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (5/10). P0**: static serving joined `path.lstrip("/")` with zero
sanitization — `/../../etc/passwd` resolved outside `public/` and was served.
**P1**: no `Host` allowlist; unbounded body reads silently coerced to `{}`;
non-dict JSON → 500; `float(timeout)` garbage → 500. **P2**: versioned
default banner; no `Vary`/XCTO/Referrer-Policy/CSP; evil-Origin POST returned
HTML `send_error` instead of JSON.

**L2 User (8/10).** Real recon engine (sockets + stdlib HTTP, no shell, host
cleaning in `probe_ports`, isdigit port parsing). Scan/extract/export flows
genuine; timeouts now clamped 0.5–30 s, port lists capped at 64 validated
ports client-side. No stubs.

**L3 Engineer (5/10). P1 XSS**: ~40 unescaped data sinks across both UIs —
emails, phones, social `href`s (`javascript:`-capable), tech names/banners,
subdomain rows, `<pre>JSON` dumps, plus an inline-`onclick` attribute
breakout (`copyText('${fqdn}')`) and CSV formula injection in the leads
exporter. 147 tests, none on HTTP guards. Secret scan clean.

**L4 (7/10).** Page rendered but unverified before this pass.

## Remediation (tool repo only)

Server: loopback Host 403 on all methods, `_safe_rel` + `realpath`
containment static (no listings ever), 1 MiB body cap → 413,
malformed/non-dict → 400, numeric `_clamp_timeout`/`_clamp_ports`,
`_dispatch_post` with `_BadInput` → 400, JSON 403s, neutral `Server:
SubSweep`, `Vary`, XCTO / `no-referrer` / full CSP on every response.

XSS: `esc()` on every data interpolation (30+ sites), `safeUrl()`
(http/https only) + `rel="noopener"` on links, `num()` on numeric/CSS contexts,
`data-fqdn` + `this.dataset` replacing the inline-JS-string handler,
`csvCell()` formula guard (`=+-@` + quote doubling), `mdEsc()` on the
markdown export + sanitized download filename. All three edited scripts pass
`node --check`.

Tests: new `tests/test_http_guards.py` (13 tests). **Suite: 160 passed**
(147 + 13). Studio: `/tools/subsweep-lead-scanner` route added (dist page
shipped); **108/108 routes green**.

## Ephemeral Proof (`:18099`, then killed)

- Health `200`; evil `Host:` → **403**; evil `Origin:` POST → **403**;
  1.1 MB body → **413**; bad timeout → **400** (`field 'timeout' must be numeric`);
  traversal (plain + encoded) → **404**, `0` `root:` matches.
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full recon studio (score dial, KPIs, tabs, subdomain table), no overflow,
  CSP-active fonts/styles, zero console errors.

## Post-Marathon Enhancement (`v2.6.0` — Shareable ?target/&preset= Scan Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?target=&preset=` replay-links the recon deck — a
  `⧉ Copy scan link` control (direct `addEventListener`, no new inline
  `onclick`) builds the URL from the live target + preset; one-shot
  `applyScanFromURL()` (consume-guarded) applies the `≤ 253`-char
  allowlisted target (`[a-z0-9.\-:[\]]`) and the allowlisted preset
  (`acme-cloud.io|stripe-checkout-demo.net|cyber-defense-labs.com|green-energy-tech.org`)
  as **prefill only** — the recon simulation is never auto-run by a replayed
  link; the operator reviews, then presses Run Recon. Version pinned to
  `v2.6.0` (`package.json`, deck brand).
- **Tests**: new `tests/test_scan_links.py` (5 cases) pins the copy control +
  wiring, the one-shot applier + no-auto-run gate, target/preset bounds,
  the no-new-inline-handler rule, and the `2.6.0` pins. Full suite `165/165`
  green (`PYTHONPATH=. python3 -m pytest -q`).
- **Verification**: ephemeral staging on `:18090` (live `:8090` up and
  untouched, torn down by exact PID after); exact-px headless capture
  (`390×844`, `834×1112`, `1440×900`) of
  `?target=stripe-checkout-demo.net&preset=stripe-checkout-demo.net` shows
  the prefilled target + preset with results idle (no auto-run), plus the
  copy control, no visible overflow; all screenshots visually inspected;
  committed as `d097344` and pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

## Residual Notes

- Markdown export escaping favors share-safety over byte-fidelity; raw JSON
  bundle export is untouched for exact data.
- `HEAD` unimplemented (stock handler → 501); GET verified instead.

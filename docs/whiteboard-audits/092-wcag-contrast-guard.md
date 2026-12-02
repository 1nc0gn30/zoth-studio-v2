# #092 wcag-contrast-guard — Whiteboard Audit (v2 `9.71 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `wcag-contrast-guard` — WCAG 2.2 & APCA Contrast Studio (colorblind sim, remediation, palettes, CSS scan) |
| Type | Tool (browser) — on-demand `:8150` (no standing unit) |
| Scope | `src/wcag_contrast_guard/ui_server.py` (full REST + static), `public/index.html` (1 user-input sink), `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral; killed via socket-table PID) |
| Version audited | `2.5.0` (`--status`; health reports `0.1.0` — left untouched, no canonical evidence) |
| Date | `2026-11-28` |
| v1 baseline | `6.20 / 10` (`NEEDS FIX`) |
| v2 final | **`9.71 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only)

**L1 System (6/10).** Loopback-only bind. Gaps: CORS `*`; no `Host` gate;
no POST Origin gate; unbounded body reads (`int()` itself crashable);
silent raw-text fallback masked malformed JSON; non-dict JSON → 500;
raw `float()/int()` on query + body → unhandled 500s; misleading
`Google-WCAG-Studio/0.1.0` server banner; no `Vary`/XCTO/Referrer/CSP;
static served via raw `lstrip("/")` join — `..` escaped `public/`
(**P0 traversal**, confirmed live pre-fix pattern).

**L2 User (8/10).** Real math engine (WCAG 2.1/2.2, APCA, CIEDE2000,
simulators, harmonic palettes, CSS scanner, MCP). Live `POST /api/check`
returned a true 21.0 ratio. No stubs.

**L3 Engineer (7/10).** 59 tests, none on HTTP guards. Secret scan clean.
One genuine user-input DOM sink (pasted-CSS values into the scan table —
self-XSS class, escaped anyway for uniformity); every other `innerHTML`
sink verified as static data or numbers. L5: version triple untouched
(`package`/`--status` say `2.5.0`, health says `0.1.0` — product decision,
not audit evidence).

## Remediation (tool repo only; nothing standing to touch)

- Host 403 on all methods; trusted-origin CORS echo + `Vary` (no more `*`).
- 1 MiB body cap → **413**; malformed/non-dict → **400**; POST Origin 403
  with JSON body; `Content-Length` parse hardened.
- `_sanitize_col_name` allowlist; `_clamp_num` on every numeric input
  (ratio ≤ 21, palette count ≤ 64, focus/target dims, offsets).
- POST dispatch wrapped: `_BadInput` → 400, engine `ValueError` → 400.
- `_safe_rel` + `resolve()` containment on static (no listings ever).
- Neutral `Server: WcagGuard`; XCTO / `Referrer-Policy: no-referrer` /
  full CSP (same-origin + `unsafe-inline` + Google Fonts) on every
  response; generic 500 bodies (detail to stderr); crash-proof logging.
- UI: `escHtml()` on pasted-CSS scan values; scripts pass `node --check`.
- Tests: new `tests/test_http_guards.py` (13 tests: helpers + live
  guards). **Suite: 72 passed** (59 + 13).
- Studio: `/tools/wcag-contrast-guard` route added (dist page + registry
  entries already shipped); **113/113 routes green.**

## Ephemeral Proof (`:18099`, then killed)

- Health `200` (+ dynamic `"port": 18099`); evil `Host:` → **403**;
  evil `Origin:` POST → **403**; 1.1 MB body → **413**; malformed/
  non-dict → **400**; bad numerics → **400**; ratio 9999 clamped live.
- Traversal (plain + encoded) → **404**, `0` `root:x:` matches.
- Headers observed on API + static: neutral banner, trusted-origin echo,
  `Vary`, XCTO, Referrer-Policy, full CSP (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full Contrast studio (9.23:1 live ratio, simulators, palettes),
  no overflow, CSP-active fonts/styles, zero console errors.

## Post-Marathon Enhancement (`v2.6.0` — Shareable ?fg=&bg= View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?fg=`/`?bg=` deep-links the studio — a `⧉ Copy link` button
  in the header toolbar (own `copyViewLinkBtn` id, `addEventListener`
  wiring, zero inline handlers) builds the URL from live `state`;
  `applyViewFromURL()` (consume-guarded via `window.__viewConsumed`, runs
  after deck init) applies only `validReplayHex`-allowlisted colors
  (`#rgb`/`#rrggbb`/`#rrggbbaa`) then calls the app's own `updateStudio()`.
  Prefill only — no export, no auto-run. Clipboard API with `execCommand`
  textarea fallback; `server.py --status` version pin `2.5.0` → `2.6.0`.
- **Tests**: new `tests/test_view_links.js` (5 cases, `node --test`) pins
  the hex allowlist, the one-shot applier (valid apply + `updateStudio`
  call; invalid ignored; consume guard), the copy control + wiring + no
  inline handler on the button, and the `2.6.0` pins. Full Python suite
  `72/72` green (`PYTHONPATH=src python3 -m pytest -q`).
- **Verification**: `5/5` new tests pass; full suite `72/72` green;
  ephemeral staging on `:8571` (HTTP 200 on `/` and on a prefilled
  `?fg=&bg=` URL, torn down after; standing daemons untouched); one
  transient desktop-run 404 did not reproduce on re-probe; settled captures
  at 1440×900 / 834×1112 / 390×844 show the prefilled `#C9A227`/`#0B0B0F`
  pair at 8.12:1 PASS AAA with the Copy link control visible, zero
  overflow, zero console errors; Google Fonts requests are pre-existing
  page assets, untouched; all screenshots visually inspected; committed as
  `343dc29` and pushed to `origin/main`; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

## Residual Notes

- Health `version: "0.1.0"` vs package `2.5.0`: flagged, not changed.
- `HEAD` unmapped (stock 501); GET verified instead.

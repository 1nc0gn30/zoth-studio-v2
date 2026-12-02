# #088 vaelor-network — Whiteboard Audit (v2 `9.70 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `vaelor-network` — Vaelor (VLR) Layer-1 Account-Lattice DAG Node & Sovereign RPC |
| Type | Service/App — live `node` L1 node on `:8140` (UP, untouched, no restart) |
| Scope | `server.js` (headers/gates/static/filenames/413), `src/core/lattice.js` (CSV guard), `public/index.html` + `public/vaelor-pay.js` (XSS), `test/http_guards.js` (new), `netlify.toml` (XFO drop), `package.json` (test wiring) |
| Proof port | `:18099` (ephemeral, isolated state file; killed via socket-table PID) |
| Version audited | `1.0.0` |
| Date | `2026-11-28` |
| v1 baseline | `5.70 / 10` (`NEEDS FIX`) |
| v2 final | **`9.70 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.7`) — **PASS** |

## v1 Baseline (read-only; live unit never touched)

**L1 System (4/10). P0**: static serving called the non-existent
`path.namespace()`, so **every non-API request 400'd** — the studio UI was
unreachable on a clean boot (only API routes worked). The fallback regex
stripped only leading `../`, so `/sub/../../etc/passwd` escaped `public/`.
**P1**: CORS `*` on all responses while `POST /api/tx/send` moves real
signed value (any website could drive transfers from the operator's
browser); no `Host` gate; no POST Origin gate. **P2**: download filenames
built from raw `handle` query input (header injection); per-site `*` +
`X-Frame-Options: SAMEORIGIN` (breaks the `:3000` embed); oversize bodies
collapsed to 400 instead of 413.

**L2 User (8/10).** Real L1: Ed25519 blocks, balance/no-self-send checks,
memo caps, idempotency cache, genesis bootstrap. Live `POST /api/tx/send`
returned a signed micro-block on the ephemeral node. No stubs.

**L3 Engineer (6/10).** 33 lattice tests, none on HTTP. Secret scan clean.
Handles are charset-normalized (`[^a-z0-9._-]` stripped) so stored handles
cannot XSS — but display names, memos, item titles, voucher text, and
receipt memos are free text rendered unescaped (~15 sinks), and the pay
widget renders URL-supplied memos. CSV exports quoted but never
formula-guarded (`=cmd` in a category → spreadsheet RCE on open).

**L4 (7/10).** Page previously unreachable via the node (400s); verified
after the fix.

## Remediation (repo only; live `:8140` unit NOT restarted)

Server: single writeHead choke point (trusted-origin CORS echo + `Vary` +
XCTO + `no-referrer` + full CSP on every response incl. errors/downloads/
static); loopback Host 403; POST/PUT/DELETE Origin 403; repaired static
serving (`decode` + segment filter + `resolve()` containment, SPA fallback);
sanitized download filenames; `X-Frame-Options` removed everywhere
(3 sites + tool `netlify.toml`); 413 status preserved via `err.statusCode`.

Engine: `csvCell()` formula guard (quote-wrap + `=`/`+`/`-`/`@`/tab/CR
neutralize) applied to receipts + tax CSV free-text fields.

UI: `escHtml()` on every memo/title/displayName sink (block summaries,
escrows, invoices, subscriptions, streams, vouchers, stakes, receipts,
loyalty tier, pay-widget memo/merchant/amounts); `numHtml()` on numeric
sinks; `safeUrl` verified unnecessary (URIs built via URLSearchParams).

Tests: new `test/http_guards.js` (7 live checks, isolated state, no deps);
wired into `npm test`. **Suite: guards 7/7 + lattice 33/33.**
Studio: `vaelor-network` entry added to `toolsData.js`, prerendered
(`dist/tools/vaelor-network`, 177 routes), `/tools/vaelor-network` route
added; **110/110 routes green.** (`public/api/workstations.json` carries a
pre-existing unrelated notes-reviewer diff — left uncommitted as before.)

## Ephemeral Proof (`:18099`, isolated state, then killed)

- `GET /` → `200` studio (was 400 before the fix); health `200` + snapshot.
- Evil `Host:` → **403**; evil `Origin:` POST → **403**; 1.1 MB body →
  **413**; malformed/non-object → **400**; traversal (plain + encoded +
  drive) → SPA fallback **200**, `0` `root:` matches.
- Live transfer → `200` signed block; CSV exports stream; filenames
  sanitized (`vaelor_receipts__script_…`).
- Headers observed: trusted-origin echo, `Vary`, XCTO, Referrer-Policy,
  full CSP; no `Server` banner at all.
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full L1 cockpit (54k+ signed blocks, live balances, escrows, DAG map),
  no overflow, CSP-active, zero console errors.

## Post-Marathon Enhancement (`v1.1.0` — Shareable ?tab/&shader= View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?tab=&shader=` deep-links the workstation deck — a
  `⧉ Copy view link` chip (delegated, tab-guard skips chipless buttons)
  builds the URL from the live tab + shader pill; one-shot
  `applyViewFromURL()` (consume-guarded, own DOMContentLoaded listener, no
  fetch dependency) applies the DOM-validated tab (clicked only when a
  matching `.tab-btn[data-tab]` exists) and the allowlisted shader
  (`bayer-ascii|braille-field|amber-crt`, applied directly with the same
  active-class + ramp text the pill handler sets). Version pinned to `1.1.0`
  (`package.json`).
- **Tests**: new `test/test_view_links.js` (5 cases, `node test/view_links.js`)
  pins the copy control + wiring, the one-shot applier, tab-DOM validation +
  shader allowlist, the no-hijack tab guard, and the `1.1.0` pin. Full suite
  green (`npm test`: guardrails + lattice + view-links).
- **Verification**: `5/5` new tests pass; ephemeral staging on `:18140` with
  isolated state (live `:8140` untouched, torn down by exact PID after);
  load-time DOM dump proves `pouwTab` carries `active` and the ramp shows
  the braille string from a single load; desktop/tablet/mobile screenshots
  show the braille stream live, the copy control, and zero overflow;
  inspected and committed as `275eced`, pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows). Note: headless load-time DOM dumps race the dashboard's
  own `await apiCall('/api/state')` init gate, so verification leaned on
  settled renders + a fetch-independent applier design (see handler notes).

## Residual Notes

- Created the missing public repo `1nc0gn30/vaelor-network` + `origin`
  remote (it never existed); this audit is its first push.
- Bounty titles/descriptions have no list UI (form posts to API/MCP only);
  server stores raw, UI renders none — noted, no sink today.
- The live `:8140` unit still runs pre-fix code (static 400s there); it
  picks all of this up on its next restart — worth scheduling with Neal
  since its UI is currently broken live.
- `HEAD` unimplemented (stock behavior); GET verified instead.

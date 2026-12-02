# #090 vision-gesture-control — Whiteboard Audit (v2 `9.71 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `vision-gesture-control` — Touchless Vision Studio (MediaPipe hands, dwell, face, MCP) |
| Type | Tool (browser) — live unit on `:8089` (UP, untouched, no restart) |
| Scope | `server.py` (launcher, unchanged — verified clean), `src/vision_gesture_control/ui_server.py` (full API hardening), `tests/test_http_guards.py` (new) |
| Proof port | `:18099` (ephemeral, via the real launcher path; killed via socket-table PID) |
| Version audited | `2.5.0` |
| Date | `2026-11-28` |
| v1 baseline | `6.20 / 10` (`NEEDS FIX`) |
| v2 final | **`9.71 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only; live unit never touched)

**L1 System (6/10).** Loopback-only binds on both surfaces. Gaps: no
`Host` gate; CORS echo without `Vary`; unbounded body reads (`int()`
itself crashable); non-dict JSON → 500 via `.get` on list; raw
`float()`/`int()` on user input → 500s; POST evil-Origin returned HTML
`send_error` instead of JSON; no XCTO/Referrer-Policy/CSP; versioned
banner; static serving without containment check (stdlib `..` filtering
only, no symlink guard).
**DoS notes (fixed):** unbounded `landmarks` arrays, unclamped dwell/
benchmark numerics.

**L2 User (8/10).** Real gesture/dwell/face classification, preset maps,
MCP config, export bundle. Verified live: empty-landmark classify returns
a graceful `unknown` verdict (no crash path).

**L3 Engineer (7/10).** 215 tests, none on HTTP guards. Secret scan clean.
XSS: all `innerHTML` sinks verified to consume only static in-page data
(spell tables, joint names, filter lists) or `textContent` — no page
changes required. Exception reraised verbatim: MediaPipe + three.js load
from jsdelivr/cdnjs, so the CSP allowlists those two CDNs explicitly
(audit-caught before screenshots would have broken).

**L4 (7/10).** Page rendered but unverified before this pass.

## Remediation (repo only; live `:8089` unit NOT restarted)

`src/ui_server.py`: loopback Host 403 on all methods (+OPTIONS), JSON
403 for evil-Origin POSTs, 1 MiB body cap → 413, malformed/non-dict →
400, `Content-Length` parse hardened, `_sanitize_col_name` allowlist,
`_clamp_num` on every numeric input (confidence 0–1, dwell windows,
benchmark sizes), landmarks capped at 1000 objects with shape guard,
engine `ValueError` → 400, `resolve()` containment on static serving,
neutral `Server: VisionGesture`, `Vary`, XCTO / `no-referrer` / full CSP
(incl. `media-src`/`blob:` for the camera pipeline) on every response.

Root `server.py` verified as a pure launcher (no HTTP surface of its own);
left untouched. `cli.py` `serve` reuses the hardened server.

Tests: new `tests/test_http_guards.py` (13 tests: helpers + live guards on
an ephemeral port). **Suite: 230 passed.**
Studio: `/tools/vision-gesture-control` route already covered (no registry
changes needed — tool was already registered everywhere); **111/111
routes green.**

## Ephemeral Proof (`:18099`, then killed)

- Health `200` (`v2.5.0`); evil `Host:` → **403**; evil `Origin:` POST →
  **403** (JSON body); 1.2 MB body → **413** (or transport refusal);
  malformed/non-dict → **400**; bad numerics → **400**; 1001 landmarks →
  **400**; traversal (plain + encoded) → SPA fallback **200** with zero
  `root:x:` matches; full header set observed incl. CSP with CDN
  allowlist (raw `cat -A` dump).
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full Vision Studio (dual hand skeletons, OPEN_PALM badge, shaders,
  playground controls), MediaPipe sim live, no overflow, zero console
  errors.

## Post-Marathon Enhancement (`v2.6.0` — Shareable ?tab= View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?tab=` deep-links the studio — a `⧉ Copy view link` chip in
  the tab bar (its lack of `data-tab` is now explicitly ignored by the tab
  switcher, so the chip can never hijack tab state) builds the URL from the
  live tab; one-shot `applyViewFromURL()` (consume-guarded, own
  DOMContentLoaded listener + window-load retry, no fetch dependency) applies
  the allowlisted tab via direct DOM activation mirrored on the app's own
  handler. Prefill only — no camera, no mic, no auto-run.
- **Tests**: new `tests/test_view_links.py` (5 cases) pins the copy control +
  wiring, the one-shot applier + no-auto-capture gate, the live
  `.nav-tab-btn[data-tab]` validation + hyphen-safe allowlist, the
  chipless-tab guard, and the `2.6.0` pins. Full suite `235/235` green
  (`PYTHONPATH=. python3 -m pytest -q`).
- **Verification**: `5/5` new tests pass; full suite `235/235` green;
  ephemeral staging on `:18101` (live `:8089` up and untouched, torn down by
  exact PID after); load-time DOM dump proves `tab-telemetry` carries
  `active`, and settled 1440×900 capture shows the Telemetry & Filters tab
  selected with its panels rendered; mobile/tablet captures clean with zero
  overflow; all screenshots visually inspected; committed as `316c7e5` and
  pushed to `origin/main`; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## Residual Notes

- The live `:8089` unit runs pre-fix code (started Nov 26); it picks all of
  this up on its next restart.
- `HEAD` unmapped on the API server (falls to static 404); GET verified.

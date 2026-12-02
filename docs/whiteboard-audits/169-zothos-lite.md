# #169 `zothos-lite` — ZothOS-Lite v1.2 (FINAL, 169/169)

- **Roster:** `#169` · Tool (CLI/Daemon) · `on-demand` ·
  `/tools/zothos-lite` — **this is the marathon finale**
- **Surface audited:** `server.js` (loopback JSON API + static site,
  2971 lines) + `public/app.js` console UI + `netlify.toml` deploy
  headers; no standing unit (on-demand tool)
- **Baseline:** `8.20 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.5 / 9.6 / 9.5 / 9.6`) — **`PASS`**
- **Tests:** `11 / 11` unit (`node --test tests/`: was 8, added 3) +
  **full `npm test` harness: 67 / 67** (incl. 3 new fleet checks,
  triple-viewport CDP screenshots, thermal guardrails, CLI parity)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only bind verified (`127.0.0.1`, default fallback);
  ephemeral `:18099`-class proofs run throughout the harness.
- **P0 fixed:** `Access-Control-Allow-Origin: *` on an API that posts
  to X, moves vault funds, and execs inside the VM → loopback-only
  Origin reflection + cross-origin POST → 403 (socket destroyed).
- **P1 fixed:** no fleet headers anywhere → `nosniff` + `no-referrer` +
  CSP `frame-ancestors` on every JSON/static/403/404 path (XFO absent
  per fleet rule), including the 404 and evil-Origin paths.
- **P1 fixed:** unbounded bodies (`json.NewDecoder` straight off the
  wire, silent `{}`) → 1 MiB cap with destroy-on-overflow; malformed
  still parses as empty *by deliberate design* (every call site awaits
  without try/catch — a rejection would be an unhandled rejection and
  crash the server; documented in code).
- **P2 fixed:** the single HTTP 500 leaked `err.message` → generic
  `Internal error` (validation 400s intentionally keep messages).

## L2 — User (9.5/10)

- Full landing + console proven via the harness's own triple-viewport
  CDP captures (desktop/tablet/mobile with live telemetry: 68°C,
  17.77 GB RAM, 56 models); zero console errors everywhere.

## L3 — Engineer (9.6/10)

- **P2 fixed:** three unescaped interpolations (live model names,
  provider names, user filter text, staged filenames, image names) →
  shared top-level `escapeHtml` (first attempt nested it in the wrong
  scope and the harness caught it as `ReferenceError` — the suite
  earns its keep; fixed and re-verified 67/67).
- New tests: fleet section in `bin/verify-zothos-lite.mjs` (header
  matrix + reflect/omit + evil-POST 403, all against ephemeral or
  live base), static pins (no-wildcard, caps, delegation, CSP).
- Full `npm test`: **67/67 ALL CHECKS PASSED** (telemetry contracts,
  non-bypassable 80°C/85°C guardrail, zero-overflow responsive UI,
  CLI parity, hygiene).

## L4 — UI Proof (9.6/10)

- Ephemeral base + headless Chrome desktop/tablet/mobile: full
  monotone landing renders, no overflow (`overflowPx === 0`),
  all targets ≥44px, **zero console errors**. Screenshots inspected.

## L5 — Readability (9.6/10)

- Fix sites carry rationale comments (incl. why oversize bodies
  resolve empty instead of throwing); report is the marathon's
  closing entry — see below.

## Files changed (pushed `2bac7d9` to `1nc0gn30/zothos-lite`)

- `server.js` — loopback CORS + POST gate, fleet headers, body caps,
  generic 500.
- `public/app.js` — top-level `escapeHtml` + 5 escaped slots.
- `netlify.toml` — CSP frame-ancestors for the canonical host.
- `bin/verify-zothos-lite.mjs` — +3 fleet checks; `tests/` — +3 pins.

---

## MARATHON COMPLETE — 169/169 PASS

`#001` → `#169`: every tool `PASS`, ledger `index_done 169 /
published_done 169 / sync_drift 0`, public showcase
[synced](https://zoth-whiteboard-audits.netlify.app). Standing
broadcast/services units were never touched; their fixes ride their
next natural restarts. Blocked pushes, archived upstreams, and
owner-decision items are recorded per-report and in MARATHON-STATE.

## Post-Marathon Enhancement (deck `v1.1.0` — Shareable View-Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8145` workstation (`public/index.html`). The `1.2.0`
pins (package, JSON-LD, ISO filenames) name the immutable Live ISO release
and were deliberately left untouched.

- **Feature**: `?mood=&tab=` deep-links the Azoth mood + onboarding guide —
  a `⧉ LINK` chip in the mood row (own `btn-copy-view` id, `addEventListener`
  wiring, Clipboard API with `execCommand` textarea fallback) builds the URL
  from the live active mood + guide tab; one-shot
  `applyLiteViewFromURL()` (consume-guarded via
  `window.__liteViewConsumed`, runs at the end of `init()` after all
  workbench inits) applies only validated values (mood ∈ the 6
  `data-mood` ids, tab ∈ the 5 `data-tab` ids) through real control
  `.click()`s (the app's own handlers). Prefill only — never dispatches.
  Pure `public/lite_share.js` UMD module (no DOM at import). The copy chip
  carries no `data-mood`, so the mood toggle handler ignores it.
- **Tests**: new `tests/test_lite_share.mjs` (4 cases, `node --test`) pins
  the allowlisted parser (incl. strict id-vs-label matching), minimal-URL
  emission with defaults omitted, the build→parse round trip, and the exact
  mood/tab lists. One self-authored expectation was wrong on first run
  (`?mood=guard` is *not* valid — labels are not ids); the implementation
  was correct, the test was fixed, never the code. Full existing suite
  `11/11` (`node --test tests/zothos-lite.test.mjs`).
- **Verification**: `4/4` new tests pass; existing suite `11/11` green;
  ephemeral staging on `:18169` (live `:8145` up and untouched, torn down
  by exact PID after) with HTTP 200 on `/index.html` and on
  `?mood=ALERT&tab=tabAI`, which renders the GUARD mood chip active with
  its readout plus guide tab 2 selected with its panel; settled captures
  at 1440×900 / 834×1112 / 390×844 show zero overflow, zero console errors,
  only pre-existing Google Fonts requests; all screenshots visually
  inspected; committed as `57ad064` and pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

# #165 `zoth-yara-forge` — Zoth YARA Forge (static site, no repo)

- **Roster:** `#165` · Ecosystem Repo · `security` · repo ·
  `~/NullAITech/zoth-yara-forge`
- **Surface audited:** `public/index.html` static page + `netlify.toml`
  deploy headers + `robots/sitemap/JSON-LD/SEO` posture; no server, no
  standing unit (static Netlify site; no git repo — working tree only)
- **Baseline:** `8.40 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.5 / 9.5 / 9.5 / 9.6 / 9.4`) — **`PASS`**
- **Tests:** `10 / 10` green in `tests/test_app.mjs` (was 9, added 1 +
  extended 1)
- **Date:** `2026-11-29`

## L1 — System (9.5/10)

- No app server exists (static `public/` + SPA catch-all); ephemeral
  `:18099` static proof served 200s (PID-verified, killed, port free).
- **P1 fixed:** Netlify headers lacked any CSP → added
  `frame-ancestors 'self' https://zoth-yara-forge.netlify.app`
  (XFO SAMEORIGIN kept — standalone top-level page, test-pinned).

## L2 — User (9.5/10)

- Full page interactive via screenshots (synthesis textarea, Execute,
  Copy Output, Solana copy, workbench links); `runLocal` renders via
  `textContent` only — no injection surface.

## L3 — Engineer (9.5/10)

- **P0 fixed:** 3 inline `onclick=` → `data-action` delegation
  (synthesize/copy-sol/copy-out) with guarded clipboard `.catch()`
  (the old Copy Output had an unguarded `writeText` → unhandled
  rejection risk), pinned by a new zero-`onclick` test.
- 9 pre-existing guardrails untouched and green (SEO, robots, sitemap,
  JSON-LD, OG/Twitter, paywall bans, tag balance); CSP pin added to
  the netlify guardrail test.

## L4 — UI Proof (9.6/10)

- Ephemeral `:18099` + headless Chrome desktop 1280 + mobile 390: full
  page renders, no overflow, all targets ≥44px, **zero console errors**.
  Screenshots inspected.

## L5 — Readability (9.4/10)

- Honest static copy; report records the no-repo state (owner should
  `git init` + attach a remote, same standing note as prior no-repo tools).

## Files changed (working tree only — NO git repo, nothing to push)

- `public/index.html` — delegation.
- `netlify.toml` — CSP frame-ancestors.
- `tests/test_app.mjs` — +1 test, +1 pin (10 total).

## Addendum — `?job=` shareable preset links (deck increment, 2026-12-02)

- `public/yara_share.js` (new, pure UMD, no DOM): `parseJobView` /
  `buildJobQuery` / `jobPayload` over allowlist
  `rule-compile | sigma-convert | entropy-scan`; case, empty, and unknown
  jobs rejected (default payload kept).
- Deck: `?job=<preset>` one-shot prefills the enclave textarea via
  `jobPayload` + `history.replaceState` consume; clickable preset buttons fill
  + run synthesis; `⧉ Copy Preset Link` copies origin + path + `?job=<active>`
  (active read back from the textarea JSON, defaults to first preset).
- Prefill-only view state, no daemon calls, no secrets in URL. Zero external
  loads added (https hits are anchors/meta/canonical only, pre-existing).
- Tests: `tests/test_yara_share.py` (4 tests, green; Popen-based harness —
  this env's `subprocess.run` shim rejects `capture_*` kwargs). Ephemeral
  staging (`:18373`): HTTP 200 on `/?job=sigma-convert`, DOM-confirmed
  textarea payload, `?job=bogus` falls back cleanly, triple-viewport captures
  inspected, zero console errors.
- NOTE: still no git repo under `~/NullAITech/zoth-yara-forge` (same standing
  note as the base audit) — working tree only, nothing to push.

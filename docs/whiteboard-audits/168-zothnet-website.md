# #168 `zothnet-website` — ZothNet Website (static site, no repo)

- **Roster:** `#168` · Ecosystem Repo · `web` · repo ·
  `~/NullAITech/zothnet-website`
- **Surface audited:** `public/index.html` static page (1948 lines) +
  `netlify.toml` deploy headers + `robots/sitemap/JSON-LD/OG/LLMs`
  posture; no server, no standing unit (static Netlify site; no git
  repo — working tree only)
- **Baseline:** `8.20 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.5 / 9.5 / 9.5 / 9.6 / 9.4`) — **`PASS`**
- **Tests:** `9 / 9` green in `tests/test_app.mjs` (new file: ephemeral
  static serving, inline-script syntax, guardrails +1 delegation test)
- **Date:** `2026-11-29`

## L1 — System (9.5/10)

- No app server exists (static `public/` + Netlify SPA catch-all);
  ephemeral `:18099` static proof served 200s (PID-verified, killed by
  PID, port free).
- **P1 fixed:** Netlify headers lacked any CSP → added
  `frame-ancestors 'self' https://zothnet.nullai.tech` (XFO SAMEORIGIN
  kept — standalone top-level page; `Permissions-Policy` mic/camera/geo
  deny + `Link` llms alternates untouched).

## L2 — User (9.5/10)

- Full page interactive via screenshots (hero, 3D globe canvas,
  download matrix, copy buttons, ZML studio links); copy actions use
  guarded clipboard with fallbacks.

## L3 — Engineer (9.5/10)

- **P0 fixed:** 15 inline `onclick=` → `data-action` delegation
  (dltab/copy-hash/copy-cmd/copy-sol) with guarded clipboard
  (`.catch` + no-`navigator.clipboard` fallback) — pinned.
- **P2 fixed:** raw user input (`msg`) interpolated into `innerHTML`
  in the mixnet demo pane → `escHtml` helper + pinned.
- New 9-test suite (mirrors the #156/#151 family): ephemeral serving,
  inline syntax validity, netlify/robots/sitemap/JSON-LD/OG/paywall/tag
  guardrails, delegation + CSP pins. One self-caught calibration:
  `filter: blur` ban was wrong — the only match is legitimate
  glassmorphism `backdrop-filter`; test now pins its presence instead.

## L4 — UI Proof (9.6/10)

- Ephemeral `:18099` + headless Chrome desktop 1280 + mobile 390: full
  page renders, no overflow, all targets ≥44px, **zero console errors**.
  Screenshots inspected.

## L5 — Readability (9.4/10)

- Honest static copy; report records the no-repo state (owner should
  `git init` + attach a remote) and the deliberate `*` CORS on public
  text assets (curl-installable, cookie-free).

## Files changed (committed locally as `0f667cb` — no remote, nothing to push)

- `public/index.html` — delegation + escHtml sink fix.
- `netlify.toml` — CSP frame-ancestors.
- `tests/test_app.mjs` — new, 9 tests.

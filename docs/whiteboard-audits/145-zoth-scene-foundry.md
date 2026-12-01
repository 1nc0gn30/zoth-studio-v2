# #145 `zoth-scene-foundry` — Zoth Scene Foundry (`:8823`, browser tool)

- **Roster:** `#145` · Tool (browser) · `browser` ·
  `/tools/zoth-scene-foundry`
- **Surface audited:** the repo `~/NullAITech/zoth-scene-foundry`
  (`server.py` + `public/index.html` + `public/gallery.html` + `bin/`
  CLI + `src/` engine), ephemeral proof on loopback `:18099`
- **Baseline:** `8.40 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.5 / 9.6 / 9.7 / 9.6`) — **`PASS`**
- **Tests:** `7 / 7` green (`python3 -m pytest tests/ -q`; was 5, added 2)
- **Date:** `2026-11-28`

## L1 — System (9.6/10)

- `server.py` (`ThreadingHTTPServer`, default bind `127.0.0.1:8823`)
  verified live on ephemeral `:18099` (PID-verified via socket table,
  killed after proof, port confirmed free).
- Fleet headers on **every** response via `end_headers`: `nosniff`,
  `no-referrer`, and `Content-Security-Policy: frame-ancestors 'self'
  http://127.0.0.1:* http://localhost:*` — replacing `X-Frame-Options`
  per fleet rule (XFO would blank the `:3000` studio iframe embed).
- **P1 fixed:** the CSP `frame-ancestors` allowlist was missing from the
  app server (only `nosniff` + `Referrer-Policy` were set) — added in
  `end_headers`, live-verified with `curl -sI`.
- CORS stays loopback-only (reflected for `127.0.0.1`/`localhost`
  origins, omitted otherwise — evil-origin probe asserts omission).
- Directory listings 404 (`list_directory` override — `assets/` has no
  index); unknown routes 404 with headers intact, never 500.
- Live proof: `/health ok:true`, `/api/status` (1000 scenes, 6 tubes),
  `/api/scenes` all 200 with correct payloads.

## L2 — User (9.5/10)

- Real interactive tool, all controls exercised via delegation audit +
  screenshots: live Bayer 8x8 canvas renderer, 5 tube chips, seed
  regen, JSON seed config, ASCII synthesize + copy, Solana copy,
  theme toggle, full 1000-scene gallery page, sovereign tutorial.
- Minor note (not a defect): 5 of 6 engine tubes have quick chips
  (Gold/Amber/Cyan/Emerald/Crimson); Obsidian Onyx ships via
  gallery/CLI/API — recorded, not forced into the UI.

## L3 — Engineer (9.6/10)

- **P0 fixed (CSP compliance):** 9 inline `onclick=` attributes in
  `public/index.html` → `data-action` delegation via one
  `addEventListener('click')` block (theme/regen/tube/synthesize/
  copy-sol/copy-ascii). `public/gallery.html` already uses programmatic
  `.onclick =` assignments (no inline attributes — pinned by test).
- `synthesizeScene` writes via `textContent` only; gallery stats
  `innerHTML` interpolates numbers only — no XSS surface.
- 2 new committed tests: `test_security_headers_cors_and_no_listing`
  (hermetic server: nosniff/CSP/no-XFO asserts, loopback + evil-origin
  CORS matrix, listing 404, missing-page 404) and
  `test_no_inline_handlers_csp_delegation` (zero-`onclick` pin +
  `data-action` coverage + gallery regex pin).
- Zero hype-adjective / paywall scan posture kept: public Stripe +
  Solana support links only, no DePay, no license/paywall modals.

## L4 — UI Proof (9.6/10)

- Ephemeral `:18099`, headless Chrome, **zero console errors** on every
  capture: `mobile 390`, `tablet 768`, `desktop 1440` in dark, plus true
  `data-theme="light"` captures on mobile + desktop (temporarily flipped
  default, reverted — `git diff` confirms line 2 back to dark).
- No horizontal overflow at any viewport; buttons/chips all ≥44px
  targets; light theme fully readable (cream ground, dark ink, dark
  code panels). Screenshots inspected, not just captured.

## L5 — Readability (9.6/10)

- "Procedural ZothOS-style ASCII + pixel-art scene engine" — concrete,
  honest copy; daemon/port/version badges accurate; footer links live.
- Hardening comments at each server/site; report records the light-shot
  flip-and-revert method so the next audit can repeat it.

## Files changed (pushed `de03951` to `1nc0gn30/zoth-scene-foundry`, gate PASS)

- `server.py` — CSP `frame-ancestors` allowlist in `end_headers`.
- `public/index.html` — 9 inline handlers → `data-action` delegation.
- `tests/test_zoth_scene_foundry.py` — 2 new tests (7 total, all green).


## 7. Post-Marathon Enhancement (`v1.1.0` — Shareable Scene Links, 2026-12-01)

Locked `9.60 / 10` scorecard above is unchanged. This section records a strictly
additive post-marathon feature; no locked score, verdict, or evidence row was
modified.

- **Feature**: Shareable Scene Links — a `Copy Scene Link` control next to the
  seed randomizer copies a `?tube=&seed=` URL; opening it replays the exact
  palette and seed via a one-shot `applySceneFromURL()` (tube allowlisted
  against the 5 real palettes, seed clamped to 1–1000, unknown values ignored),
  wired through the existing delegated `data-action` listener — zero new
  `innerHTML` sinks (file carries none at all, pinned by test).
- **Surfaces**: `copySceneLink` / `applySceneFromURL` in `public/index.html` +
  `tests/test_scene_links.py` (`6` tests); `README.md` documents the URL
  contract; version advanced `v1.0.0` → `v1.1.0` across `public/index.html`
  (pill), `README.md`, and `server.py` (`/health` + `--version` + spec).
- **Verification**: `13/13` pytest pass; static staging proved
  `?tube=cyan&seed=777` end to end (CYBER CYAN chip active, `Scene #777`,
  config JSON shows `scene_id: 777` + `palette: cyan`, live dithered canvas
  rendering); triple-viewport Playwright captures (`390×844`, `834×1112`,
  `1440×900`) inspected — `0` console errors, `overflowPx: 0` on all three
  (one mobile favicon 404 closed with a `data:` icon link, same as prior
  increments; page-designed Google Fonts egress is pre-existing); showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

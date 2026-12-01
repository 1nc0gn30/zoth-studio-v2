# #137 `zoth-obsidian-tracker` — Obsidian Arsenal Tracker (`:8151`, on-demand)

- **Roster:** `#137` · Tool (CLI/Daemon) · `:8151` · on-demand ·
  repo `~/NullAITech/zoth-obsidian-tracker` (own git repo; **no remote** —
  working tree + local commits only, owner must attach a remote)
- **Surface audited:** `server.py` (loopback JSON + static vault browser),
  `public/index.html` (1517-line file-list/detail/gallery/probe cockpit),
  `public/vendor/marked.min.js` (newly vendored), `tests/test_tracker.py`
- **Baseline:** `6.80 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `40 / 40` green (`python3 -m pytest tests/ -q`; was 31, added 9)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P1 fixed:** server bound `0.0.0.0` with wildcard CORS while every consumer
  is loopback → default bind is now `127.0.0.1` with a `--host` escape hatch
  (verified: `DEFAULT`, `--help` lists it; LAN use stays explicitly opt-in).
- **P1 fixed:** `Access-Control-Allow-Origin: *` on all 8 JSON endpoints →
  loopback-only reflection + `Vary: Origin` (live-verified: `:3000` origin
  reflected, foreign origin omitted, no-origin omitted).
- **P2 fixed:** no `Content-Length`/`nosniff` discipline → global
  `end_headers()` override injects `nosniff` + strict `referrer-policy` on
  EVERY response (JSON, images, static, error pages); JSON writer now sets
  `Content-Length` + `no-store`. No `X-Frame-Options` by fleet rule (the
  `:3000` embed needs framing; static CSP governs the iframe instead).
- **P2 fixed:** `/assets/`, `/data/`, `/recordings/` have no `index.html` →
  directory listings were served → `list_directory` now 404s (live: 404,
  no `Parent Directory` leak). Foreign `Host:` → 403 live.
- `HEAD` remains stock 501 (fleet-accepted, test-pinned).

## L2 — User (9.6/10)

- Real tracker, live-verified with data: 83 tools / 70 canon notes /
  22 canvases / 25 bases rendered from the actual vault, live CLI `--help`
  probes, thermal guard line, Braille stage animating, gallery screenshots
  with KB sizes, Obsidian deep links.
- **Honesty fix:** `/health` exposed the operator's absolute vault path
  (`/home/…/Documents/Obsidian Vault`) → now returns the basename only.
- Live verify probe degrades honestly to a static-snapshot message when the
  server is unreachable (Netlify/offline mirror path).

## L3 — Engineer (9.7/10)

- **P1 fixed — stored-XSS class:** every vault/registry interpolation now
  flows through `esc()` (28 instrumented sites: rows, headers, badges,
  detail blocks, verify output, copy payloads). Inline `onclick` count
  **32 → 0**, replaced by one delegated listener using `data-*` + live
  lookups (which also fixes the old `'…'`-quote-escape hacks AND the
  previously broken quoted-filename clicks). Proven pattern from #126/#132.
- **P1 fixed — unsanitized markdown:** `marked.parse()` ran on raw note/canvas
  bodies (full script passthrough) → bodies are now escaped BEFORE parsing;
  the wikilink transform re-adds only our own `<code>` tags with escaped
  content; canvas `nd.url` is scheme-validated (`http(s)` only) or dropped;
  canvas node ids/coords escaped.
- **P2 fixed — CDN dependency:** `marked` loaded from `cdn.jsdelivr.net`
  (breaks the local-first claim offline + supply-chain surface) → vendored
  `public/vendor/marked.min.js` (v15.0.12, committed — `.gitignore` clean).
- SQL stays parameterized; `subprocess` calls stay fixed-argv; attachment
  serving stays basename-confined with correct `Content-Length`.
- 40 pytest tests (31 kept + 9 new incl. hermetic ephemeral-server CORS/403/
  404/501 matrix, loopback-bind default, home-path scrub, UI static guards).

## L4 — UI Proof (9.6/10)

- Ephemeral `:18099` instance serving the real vault: `obs-1440/768/390.png`
  — pillar tabs, tool registry with PASS badges, live verify output, Braille
  oscilloscope, gallery, footer ledger — **zero console errors** all viewports.
- 390px stacks cleanly via existing responsive rules; tab strip scrolls
  horizontally (accepted fleet pattern, same as #126).

## L5 — Readability (9.6/10)

- `esc()`/delegation rationale documented at the definition site;
  `run --host` documents the loopback default; pre-existing “100% free &
  open-access / zero paywalls” copy untouched (test-pinned).

## Files changed

- `server.py` — loopback bind + `--host`; loopback-only CORS; security
  headers; `Content-Length`; no-listing guard; vault-path scrub.
- `public/index.html` — esc() + delegation (32 inline handlers removed);
  escaped interpolations; sanitized marked pipeline; URL validation.
- `public/vendor/marked.min.js` — new (vendored, replaces CDN).
- `tests/test_tracker.py` — +9 hardening tests.

## Deploy note

- No git remote is configured (`git remote -v` empty) — the `#137` commit
  lives in the working repo only; owner must create/attach
  `NullAITech/zoth-obsidian-tracker` (same class as `zoth-fast`,
  `zoth-gpu-foundry`, `zoth-lattice-*`, `zoth-flipper-zero`).


## 7. Post-Marathon Enhancement (Shareable Vault Mode Links, 2026-12-01)

Locked `9.60 / 10` scorecard above is unchanged. This section records a strictly
additive post-marathon feature; no locked score, verdict, or evidence row was
modified. (No version file exists in this repo; nothing to pin.)

- **Feature**: Shareable Vault Mode Links — a `⧉ Copy Mode Link` control in
  the support bar copies a `?mode=<panel>` URL (`tools|pillars|canon|canvases|
  bases`); opening it replays the exact vault mode via a one-shot
  `applyModeFromURL()` called at the end of `init()` after registry data loads
  (allowlist-validated, unknown values ignored). Copy confirmation flashes the
  button label with an `execCommand` fallback, wired through the existing
  delegated `data-action` listener — zero new `innerHTML` sinks (file `onclick`
  count stays at the 1 pre-existing code comment, pinned by test).
- **Surfaces**: `copyModeLink` / `applyModeFromURL` in `public/index.html` +
  `tests/test_mode_links.py` (`6` tests); `README.md` documents the URL
  contract.
- **Verification**: `46/46` pytest pass; live daemon staging on a scratch port
  (real `:8151` untouched — none is running) proved `?mode=canon` end to end
  (Canon ribbon + tab active, first canon note rendered with live 70-note
  registry); triple-viewport Playwright captures (`390×844`, `834×1112`,
  `1440×900`) inspected — `0` console errors, `overflowPx: 0` on all three
  (one mobile favicon 404 closed with a `data:` icon link, same as prior
  increments; page-designed Google Fonts egress is pre-existing); showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).
- **Deploy note**: still no git remote configured (pre-existing, see above) —
  commit `1c535da` lives in the working repo only; owner must create/attach
  `NullAITech/zoth-obsidian-tracker` before it can be pushed.

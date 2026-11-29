# #126 `zoth-hub` — Zoth Hub Categorized Desktop Launcher (`:8195`)

- **Roster:** `#126` · OS App · `desktop` · on-demand ·
  `chroot /opt/zoth-hub` (source:
  `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-hub/`)
- **Stack:** stdlib-only Python server (`hub_server.py`), static UI
  (`public/index.html`, `app.js`, `styles.css`), generated `catalog.json`
  (97 items / 6 categories), CLI wrapper `~/.local/bin/zoth-hub` (+ chroot seed)
- **Baseline:** `6.90 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `13 / 13` green (`python3 -m pytest tests/ -q`, new suite)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only by default (`DEFAULT_HOST 127.0.0.1`, `--host` escape hatch);
  60 ms TCP probes + `shutil.which` detection; 24-worker probe pool.
- **P1 fixed (fleet rule):** `X-Frame-Options: SAMEORIGIN` on JSON + static →
  `Content-Security-Policy: frame-ancestors 'self' http://127.0.0.1:*
  http://localhost:*` (verified live in response headers). `nosniff` kept.
- **P2 fixed:** oversize `POST /api/launch` bodies previously 400'd without
  draining (keep-alive framing hazard) → bounded-drain-then-**413** (drains ≤
  64 KiB, refuses loudly, closes the connection). Live: 9000-byte body → 413.
- Live matrix on ephemeral `:18099`: `/` 200, `/health` 200, missing 404,
  traversal 404/403 (curl-normalized and raw forms), `HEAD /health` stock 501
  (fleet-accepted), XSS canary `{"id":"<script>…"}` → inert 404 JSON.
- No standing services touched; proof server socket-table-verified and killed.

## L2 — User (9.6/10)

- Real utility, zero stubs: 97 live badges (64 running / 33 installed here),
  6 category tabs with counts, status pills, search (`/` shortcut), per-tool
  Details modal with specs + CLI command + copy buttons, dark/ivory themes.
- Launcher is strictly allowlisted: catalog-id charset + 80-char cap,
  mode allowlist, loopback-only `local_url`, `https:`-only browser targets,
  fixed-argv `Popen` (no shell anywhere), GUI-vs-terminal binary routing.
- `zoth-hub --status/--list [--json]` verified via `--help` parity test.

## L3 — Engineer (9.7/10)

- **P2 fixed (fleet bar):** API + DOM carried a literal machine-home binary
  paths → `_display_path()` abbreviates home to `~` in `runtime_summary` and
  the catalog JSON; full paths stay server-side for launch argv (launch
  re-probes via `inspect_item`, unaffected). Test asserts the home dir string
  is absent from the whole `/api/catalog` body.
- `app.js` already escaped every interpolated value (`escapeHtml` on all
  `innerHTML` sites, `textContent` for user-adjacent strings); `node --check`
  clean; secret scan clean; error strings leak no paths.
- 13 pytest tests, all env-independent except live loopback probes: health
  shape + headers, catalog honesty/filters, id↔allowlist parity (97 ids),
  evil/unknown ids, 5 bad-payload cases, 413, wrong-path 404, traversal,
  static headers, dry-run launch unit (patched browser), JS syntax,
  README↔`--help` flag parity.

## L4 — UI Proof (9.6/10)

- Served on `:18099`, headless Chrome: `hub-1440/768/390.png` — obsidian
  control surface renders fully (stats, honesty bar, pills, tabs, cards),
  **zero console errors** on all viewports.
- Mobile 390px: pills + category tabs become intentional hidden-scrollbar
  horizontal scroll strips (`nowrap + overflow-x:auto` in the media query);
  no page-level bleed. Tap targets ≥44px (`.cat-tab min-height` + buttons).
  Honest note: pixel-overflow not machine-measured (no CDP harness).

## L5 — Readability (9.5/10)

- README matches reality (real flags, real ports, honest 4-state detection
  table); page copy keeps "100% Live Detection" claim that the code backs
  (probes run per request, refresh button re-probes).
- One accepted honesty item: `HEAD /health` is stock 501 (fleet-accepted).

## Files changed

- `opt/zoth-hub/hub_server.py` — CSP `frame-ancestors` (×2, XFO removed);
  bounded-drain-then-413; `_display_path()` + API scrub.
- `opt/zoth-hub/tests/test_hub.py` — new, 13 tests.

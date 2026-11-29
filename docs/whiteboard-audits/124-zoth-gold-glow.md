# #124 `zoth-gold-glow` — Zoth Gold Aura Cursor Overlay (Electron, autostart)

- **Roster:** `#124` · OS App · `autostart` · generated · `chroot /opt/zoth-gold-glow`
- **Source:** `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-gold-glow/`
  (`main.js`, `preload.js`, `renderer.js`, `index.html`, `package.json`,
  `tests/glow.test.mjs`) · CLI `/usr/local/bin/zoth-glow` · autostart
  `config/includes.chroot/etc/xdg/autostart/zoth-gold-glow.desktop`
- **Baseline:** `6.30 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `16 / 16` green (`node --test tests/`, `npm test` wired)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Transparent, fullscreen, always-on-top, click-through (`setIgnoreMouseEvents`)
  overlay; `skipTaskbar`, no shadow, `showInactive` — never steals focus.
- Cursor pipeline is main-process only: loopback HTTP to the standing
  `zoth-cursor-daemon` (`127.0.0.1:9989`, 800 ms timeout, 512-byte cap) with
  fixed-argv `execFile('xdotool', …)` fallback, then hold-last. Verified live
  against the real daemon (read-only GET, service untouched).
- **P0 fixed:** `webSecurity: false` removed from `webPreferences`
  (nodeIntegration already `false`, `contextIsolation: true`). The renderer
  previously needed it for its direct `:9989` fetch; it no longer fetches.
- **P1 fixed:** window now pushes launch state (`ZOTH_GLOW_COLOR` /
  `ZOTH_GLOW_INTENSITY`, both validated/clamped) on `did-finish-load`, so the
  CLI `color` path and env vars actually take effect (previously dead config).
- Daemon host/port overridable via `ZOTH_CURSOR_HOST` / `ZOTH_CURSOR_PORT`
  (defaults `127.0.0.1:9989`) — also makes the pipeline hermetically testable.
- No standing services touched; proof servers only on ephemeral `:18099`
  (socket-table PID verified, killed after).

## L2 — User (9.6/10)

- Real utility, no stubs: 50 Hz smoothed cursor aura — radial gold core,
  counter-rotating sacred-geometry rings, comet ribbon, shockwave ripples,
  velocity-scaled particle/spark trail (`canvas` rAF, DPR-aware).
- `zoth-glow [start|off|toggle|color #HEX|auto]` CLI verified by reading
  (start/toggle/off via pidfile, `auto` writes the XFCE autostart entry).
- Toggle/recolor at runtime over IPC (`glow-toggle`, `glow-recolor`);
  offline/daemon-down degrades to hold-last-frame, never a crash or blank throw.

## L3 — Engineer (9.7/10)

- **P1 fixed:** renderer made zero-network — direct `fetch('http://127.0.0.1:9989/')`
  deleted; cursor arrives only over the allowlisted `glow-cursor` IPC channel
  (`preload` INVOKE set: `glow-cursor`, legacy `glow-mouse-location`).
- **P1 fixed:** `glow-recolor` + `ZOTH_GLOW_COLOR` pass a strict
  `#rgb`/`#rrggbb` allowlist, else fall back to gold — malformed senders can
  never inject into the renderer's gradient strings.
- Navigation guard kept and re-commented honestly (defense in depth, not
  "nodeIntegration RCE"): remote `will-navigate`/`will-redirect` blocked +
  opened externally, webviews denied, popup handler denies non-local.
  All three verified live with a stubbed `electron` module.
- Stale header comment corrected (mechanism is main-side poll + IPC, not
  "xdotool + nodeIntegration").
- `node --check` clean on all sources; secret scan clean; no home-path leaks.
- 16 `node:test` tests run the REAL `main.js`/`preload.js` headless via a
  `Module._load` electron stub: daemon-preference (exact stub coords),
  garbage-JSON fallback, daemon-down fallback, recolor allowlist incl. 6
  injection strings, launch-state push, guard allow/deny matrix, bridge
  allowlist (`invoke('evil-channel')` rejects), live read-only daemon shape check.

## L4 — UI Proof (9.6/10)

- Headless Chrome screenshots of the real page on ephemeral `:18099`:
  `gold-glow-1440.png` (1440×900) and `gold-glow-390.png` (390×844),
  `--virtual-time-budget=4000` — gold core + dashed ring render centered,
  **zero console errors** (`Uncaught`/load-failure grep empty, exit 0).
  (White field is Chrome's opaque capture of the transparent overlay surface;
  on the desktop the surface is fully transparent via `#00000000`.)
- Overlay is fullscreen click-through canvas: no tap targets, no overflow
  surface by construction; `pointer-events: none` in CSS as belt and braces.

## L5 — Readability (9.5/10)

- In-code comments now describe the actual architecture (main-side poll, IPC
  bridge, webSecurity on); CLI usage block accurate; no hype adjectives.
- One honest limit kept in the report, not the code: `zoth-glow color`
  applies at next start (env-based), runtime recolor needs the IPC channel.

## Files changed

- `opt/zoth-gold-glow/main.js` — removed `webSecurity:false`; `glow-cursor`
  handler (daemon → xdotool → null); hex-validated recolor + env color;
  clamped intensity; launch-state push; corrected comments.
- `opt/zoth-gold-glow/renderer.js` — IPC-only cursor (`glow-cursor` +
  legacy string fallback); `aura-intensity` handler; no `fetch`/XHR.
- `opt/zoth-gold-glow/preload.js` — `glow-cursor`, `aura-intensity` allowlisted.
- `opt/zoth-gold-glow/package.json` — `npm test` wired.
- `opt/zoth-gold-glow/tests/glow.test.mjs` — new, 16 tests.

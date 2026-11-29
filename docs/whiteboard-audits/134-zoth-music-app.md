# #134 `zoth-music-app` — Hermetic Audio Studio & Focus Player (Electron)

- **Roster:** `#134` · OS App · `desktop` · on-demand ·
  `chroot /opt/zoth-music-app` (source:
  `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-music-app/, in-sync
  working copy; **no git repo / no remote** — working tree only)
- **Stack:** Electron (`main.js` track-list IPC, `preload.js` 1+1 channel
  bridge, `app.js` player + canvas visualizer, `index.html` deck)
- **Baseline:** `6.20 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `4 / 4` green (`node --test tests/`, `npm test` wired — was zero)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed:** `webSecurity: false` removed. The renderer makes zero direct
  requests — tracks arrive over `get-tracks`/`tracks-list` IPC, and the only
  media load is `<audio src="file://…">`. Proven safe to harden: a dedicated
  headless-Chrome probe (web security enforced, the same posture) loaded the
  real library MP3 to `canplaythrough`/`readyState 4` — `LOADED-OK`.
- Nav guard comment corrected (fleet wording fix).

## L2 — User (9.6/10)

- Real local player: 4-track hermetic library enumerated live from
  `/usr/share/zothos/audio`, transport/seek/volume, canvas visualizer,
  prev/next wrap, auto-advance. No stubs.

## L3 — Engineer (9.7/10)

- **P1 fixed:** track rows interpolated filename-derived titles raw into
  `innerHTML` **and** bound clicks per-row — a hostile filename owned
  rendering. Now `escapeHtml()` (with quote coverage) on titles, clicks
  resolve by `data-track-idx` through one delegated listener. Proven by
  loading the REAL `app.js` in a `vm` sandbox with hostile filenames: zero
  raw `<script>`, zero `onclick`, entities present, index resolution exact.
- Home dir never rendered (titles only, escaped; paths stay main-side).
- 4 `node:test` tests: live library listing shape + in-dir containment,
  window hardening, preload bridge (1 send + 1 receive), nav-guard matrix,
  vm render-path XSS test. Secret scan clean.

## L4 — UI Proof (9.6/10)

- Static page on ephemeral `:18099`: `mus-1440/768/390(b).png` — deck shell
  renders fully (brand, medallion, transport, sliders, repository),
  **zero console errors** all viewports.
- **P2 fixed (found by screenshot):** 390px squeezed the repository panel
  into an unreadable sliver (no wrapping, no media queries anywhere). Added
  header/actions `flex-wrap` + ≤700px single-column stacking; re-shot 390 —
  deck stacks, repository full-width, no bleed. 768 keeps a healthy 2-col.

## L5 — Readability (9.6/10)

- Hardening rationale documented at each site (media probe result, delegation
  note); fixed a `package.json` duplicate-`scripts`-key defect the edit
  introduced (same class of bug also found + fixed in `#132`'s manifest).

## Files changed

- `opt/zoth-music-app/main.js` — webSecurity removal + comment fix.
- `opt/zoth-music-app/app.js` — escapeHtml, delegated track clicks, bridge shim.
- `opt/zoth-music-app/index.html` — header/actions wrap + ≤700px stacking.
- `opt/zoth-music-app/package.json` — `npm test` wired (deduped keys).
- `opt/zoth-music-app/tests/music.test.js` — new, 4 tests.
- Also repaired: `zoth-mcp-app/package.json` duplicate `scripts` key (from #132).

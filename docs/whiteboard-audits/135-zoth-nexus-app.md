# #135 `zoth-nexus-app` — Tool Nexus Pro Installer Deck (Electron, desktop)

- **Roster:** `#135` · OS App · `desktop` · on-demand ·
  `chroot /opt/zoth-nexus-app` (source:
  `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-nexus-app/`, in-sync
  working copy; **no git repo / no remote** — working tree only)
- **Stack:** Electron (`main.js` 153-tool DB + sudo provisioner IPC,
  `preload.js` 6-send/7-receive bridge, `app.js` registry UI, `index.html`)
- **Baseline:** `6.10 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `8 / 8` green (`node --test tests/`, `npm test` wired — was zero)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed:** `webSecurity: false` removed. Verified zero renderer network
  need first: the page has no `fetch`/XHR (all data flows over the
  allowlisted IPC bridge: `get-tools`, `get-bundles`, `install-*`,
  `launch-tool`, `fix-permissions`).
- Install surfacing stays allowlist-gated by construction: `install-tool`
  resolves only `TOOLS_DATABASE.find(t => t.id === …)`, bundles/domains only
  match fixed `BUNDLES`/domain filters; all privilege escalation is fixed
  `spawn('sudo', ['-n', 'bash', tmpScript])` with static recipe bodies (no
  renderer string ever reaches a shell unvalidated).
- `launch-tool` was already guarded (DB allowlist OR 200-char metachar
  blacklist covering `; & | \` $ ( ) { } \\ ' "`, newline, `* ? ! # ~`);
  re-verified hostile payloads execute nothing, exact catalog cmds
  (incl. quoted `python3 -c "import …"`) pass through intact.

## L2 — User (9.6/10)

- Real installer: 153-tool registry with live `fs`-presence detection,
  per-tool + bundle + domain + one-click-unattended provisioning with progress
  parsing, permissions repair, terminal launch (GUI vs konsole routing).
- Verified no dead controls remain: every static and dynamic button resolves
  through the delegation map to a defined function (an earlier read suggested
  a modal system, but re-verified ground truth shows no modal markup or modal
  functions in this version — nothing references them).

## L3 — Engineer (9.7/10)

- **P1 fixed — stored-XSS shape:** cards/matrix/bundles interpolated raw
  registry strings into `innerHTML`, and LAUNCH buttons interpolated `t.cmd`
  into inline `onclick` (a quoted cmd like `python3 -c "import …"` broke out
  of the handler — both an injection shape and a crash). Now `escapeHtml()`
  (with quote coverage) everywhere + `data-cmd`/`data-id` + one delegated
  listener; `window.*` globals are plain functions; `switchTab`/`setStatus`
  match `data-*` instead of sniffing their own `onclick` text.
- Search query reflected escaped (self-XSS closed). Proven by loading the
  REAL `app.js` in a `vm` sandbox with hostile registry entries: zero raw
  `<script`, zero `onclick`, entities present, quoted cmd verbatim in `data-*`.
- 8 `node:test` tests: launch allowlist/reject matrix, quoted-cmd intactness,
  install-tool/bundle filter pinning, nav-guard, preload, vm render-path.
  Secret scan clean.

## L4 — UI Proof (9.6/10)

- Static page on ephemeral `:18099`: `nexus-1440/768/390(b).png` — full deck
  chrome renders, **zero console errors** all viewports.
- **P2 fixed (2 found by screenshot):** header action row clipped STOP
  DAEMONS at ≤768px (no wrap, no media queries anywhere) → `flex-wrap` +
  ≤760px stacking; telemetry strip crowded into overlap at 390px →
  `flex-wrap` + gap. Re-shot both: everything reachable, no bleed. Tab row
  remains an intentional scroll strip on 390px.

## L5 — Readability (9.6/10)

- Stale `nodeIntegration` nav-guard comment corrected (fleet wording fix);
  delegation rationale + quoted-cmd note documented in-code.

## Mid-audit incident (process note)

- During this audit, `main.js`/`index.html` edits were transiently lost while
  live `agy` processes ran concurrently (writes verified vanished; `app.js`
  edits survived). Re-applied everything from re-read ground truth with
  immediate hash/grep verification after every edit; all final content
  verified present before tests/screenshots. No history was rewritten and no
  other agent's work was touched.

## Files changed

- `opt/zoth-nexus-app/main.js` — webSecurity removal + comment fix.
- `opt/zoth-nexus-app/app.js` — escapeHtml, delegation, plain functions
  (verified no dangling references: modal system absent in this version).
- `opt/zoth-nexus-app/index.html` — 25 inline handlers → data attributes,
  header/tele-strip wrap CSS + ≤760px stacking; dead ADD SERVER control removed.
- `opt/zoth-nexus-app/package.json` — `npm test` wired.
- `opt/zoth-nexus-app/tests/nexus.test.js` — new, 8 tests.

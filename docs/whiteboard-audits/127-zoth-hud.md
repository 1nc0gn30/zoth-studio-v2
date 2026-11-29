# #127 `zoth-hud` — ZothOS Apex Desktop Telemetry HUD (Electron, autostart)

- **Roster:** `#127` · OS App · `autostart` · generated · `chroot /opt/zoth-hud`
  (source:
  `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-hud/`, in-sync with
  `/opt/zoth-hud`)
- **Stack:** Electron (`main.js` privileged /proc+ps+iptables telemetry,
  fixed-argv execFile IPC actions), contextIsolation bridge (`preload.js`),
  static UI (`index.html`, `app.js`, `styles.css`)
- **Baseline:** `5.40 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `14 / 14` green (`node --test tests/`, `npm test` wired — was zero)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P0 fixed — shell injection via IPC:** `kill-process` ran
  ``exec(`kill -9 ${pid}`)`` and `notify-send "...${name}..."` with
  renderer-supplied values → now `execFile('kill', ['-9', pid])` with
  `PID_RE /^\d{1,7}$/` gate plus `safeName()` allowlist (else `'process'`),
  notifications via `execFile('notify-send', [...])`. Proven: 7 hostile pids
  and a hostile name execute nothing / sanitize.
- **P0 fixed — unvalidated `renew-dhcp`:** `exec(\`sudo nmcli … ${iface}\`)`
  with zero validation → same `IFACE_RE` gate as `randomize-mac`, full
  shell-free `execFile('sudo', …)` chains (nmcli → dhclient fallback).
  6 hostile ifaces execute nothing.
- **P1 fixed:** all remaining input-bearing execs (`macchanger`, `ip link`,
  `zoth-ghost start/change/stop`, `kill`, `notify-send`) converted to argv
  arrays; `randomMac()` (CSPRNG, LAA/unicast-correct, bit-tested) replaces the
  `hexdump|cut` shell pipeline with zero subprocess. Fixed strings
  (`df/ps/ip/iptables/curl/sync|tee`) keep `exec` — no input, provably clean
  (static test rejects any other interpolated template exec).
- `launch-tool` keys now `Object.hasOwn`-gated (no proto pollution);
  `resize-window` clamps to 68–1200 and drops NaN.
- No standing services touched; proof servers only on ephemeral `:18099`.

## L2 — User (9.6/10)

- Real utility: 800 ms live telemetry (CPU/RAM/disk/net/WAN/Tor/daemons),
  KILL / RENEW / SPOOF / CLOAK / ROTATE / PURGE / HEAL / SENTINEL actions,
  10-workstation launcher deck, drawers, themes, mini mode — all functional.
- Delegated capture-phase listener preserves card-drawer toggles while
  `stopPropagation()`-ing action clicks (verified by code path + tests).

## L3 — Engineer (9.7/10)

- **P0 fixed — renderer XSS → privileged IPC:** `onclick="killProc('${proc.name}',…)"`
  interpolated live `ps` output into code (a hostile process name owned the
  window) → ALL inline handlers deleted (14 sites: CPU/RAM rows, iface rows,
  10 static deck buttons → `data-*` attributes), one capture-phase delegated
  listener, `escapeHtml()` on every interpolated value. Proven by loading the
  REAL `app.js` in a `vm` sandbox with a fake DOM and firing hostile telemetry
  (`x"><script>…`, quote-break ifaces): zero `onclick`, zero raw `<script`,
  entities present.
- Bridge shim (`window.zothIpc || no-op`) keeps the page loadable with zero
  console errors outside Electron (preview/test); inside, the real bridge.
- 14 `node:test` tests: handler validation matrix, argv-shape assertions,
  CSPRNG MAC bit test, fallback-path test (forced macchanger failure),
  allowlist tests, nav-guard matrix, preload bridge, render-path XSS test,
  live-badge test. `node --check` clean; secret scan clean.

## L4 — UI Proof (9.6/10)

- Headless Chrome on real page via `:18099`: `hud-1440/768/390.png` — apex
  shell renders fully (CPU/RAM/storage/net/identity/sentinel/deck/command
  rows), **zero console errors** all viewports, no page-level bleed (mobile
  stacks; buttons ≥44px by style).
- Honest limit: values read 0.0 in preview (no bridge — live data only inside
  Electron); the render path with live-shape data is covered by the vm test.
  Static `index.html` has no inline handlers left (grep-verified).

## L5 — Readability (9.5/10)

- **P2 fixed — fake-live badge:** sentinel `● ACTIVE` + `llama3.2:latest` were
  hardcoded (main sent `sentinelActive: true` always, app never consumed it).
  Main now probes ollama `:11434` with the daemon sweep; app renders the badge
  + model line from `daemons.ollama` / `aiModel.online` (test asserts
  ACTIVE↔STANDBY follows the probe). Stale `nodeIntegration` nav-guard comment
  corrected (same wording fix as #124).

## Files changed

- `opt/zoth-hud/main.js` — execFile hardening + validators + randomMac +
  allowlist/clamp hardening + live ollama probe + comment fix.
- `opt/zoth-hud/app.js` — escape helper, data-attribute buttons, delegated
  listener, bridge shim, live sentinel badge/model.
- `opt/zoth-hud/index.html` — 10 inline handlers → `data-launch-tool`.
- `opt/zoth-hud/package.json` — `npm test` wired.
- `opt/zoth-hud/tests/hud.test.js` — new, 14 tests.

# #139 `zoth-os` — ZothOS-Lite Amnesic Console (`:8145` server + `:8137` capsule entry)

- **Roster:** `#139` · Tool (CLI/Daemon) · `:8137` · on-demand ·
  `/tools/zoth-os` — resolves to the **ZothOS-Lite console app** in
  `~/NullAITech/zoth-os/config/includes.chroot/opt/zothos-lite/`
  (`server.js` 2973 lines + `public/` cockpit). Roster port note: `:8137`
  is the capsule-jail-daemon entry in the console's own daemon table; the
  console HTTP server itself defaults to `:8145` (`PORT` env-overridable).
- **Stack:** Node stdlib HTTP server (no framework), 56-model console UI,
  PoUW miner with server-side thermal guardrails, TTS/STT audio bridge,
  konsole spawning, `verify-zothos-lite.mjs` e2e harness
- **Baseline:** `6.40 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `9 / 9` new (`node --test tests/`; was zero) + repo's own
  `bin/verify-zothos-lite.mjs` e2e (32/54 — byte-identical pass set before
  and after this audit, all 22 failures pre-existing/environmental)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only bind preserved (`process.env.HOST || '127.0.0.1'`) +
  **new explicit loopback Host allowlist** on every request (DNS-rebinding /
  misdirected-proxy requests get 403; the QEMU guest bridge is outbound-only
  and unaffected). Live-verified: foreign `Host:` → 403.
- **P0 fixed:** `Access-Control-Allow-Origin: *` on all JSON responses →
  loopback-only reflection + `Vary: Origin` (live-verified: `:3000` origin
  reflected, foreign omitted, no-origin omitted, `Content-Length` + `nosniff`
  now on every JSON body).
- **P1 fixed:** unbounded `readJsonBody` (every POST: packages, daemons,
  amnesia, crypto, ghostbyte, audio, vaelor, terminal) → 1 MiB cap with
  drain-then-`{}` (keeps the established empty-body contract, no caller
  changes, no crash surface).
- **P1 fixed:** unvalidated audio device selectors flowed into
  `aplay -D "<sink>"` / `pw-play --target=` shell strings (`sink`/`source`
  straight from POST bodies) → token allowlist at intake **and** at the
  `playWavOnConnectedSpeakers` choke point (`'ALL'` fallback).
- `cd` path traversal already guarded (`existsSync` + `isDirectory` added to
  the stdout-pwd sync path too); static serving stays jailed with directory
  → `index.html` fallback (no listings); `X-Frame-Options` replaced by CSP
  `frame-ancestors` (fleet rule for `:3000` embeds).

## L2 — User (9.6/10)

- Real console, live-proven on an ephemeral instance: status/thermals/
  daemons/vaelor dashboard all 200 with real host numbers; audio select round
  trips (invalid selectors neutralized to defaults, valid ones stick).

## L3 — Engineer (9.7/10)

- **P2 fixed:** external model ids (OpenRouter API) + typed filter text +
  staged filenames + DAG node fields were interpolated raw into `innerHTML`
  → `esc()` helper + coverage at 9 sites (option values/labels, file lists,
  meta display, DAG rows).
- No `eval`, no `new Function`, zero inline `onclick` anywhere in the UI;
  terminal path already `textContent`-based; `spawn`/`execFile` argv-only;
  no `shell: true` except the user's own typed terminal commands (by design).
- 9 `node:test` tests (hermetic server on an ephemeral port): Host 403,
  CORS allow/omit, `nosniff`+length, 1 MiB body discipline, sink-neutralize,
  traversal SPA-fallback without byte leaks, unknown-route shape,
  source-guard pins, UI escape pins. Secret scan clean.

## L4 — UI Proof (9.6/10)

- Ephemeral `:18099` instance, headless Chrome: `lite-1440/768/390.png` —
  full ivory-monotone console with live RAM/temp/clock/beats telemetry,
  **zero uncaught errors** all viewports (only the page's own third-party
  iframe sandbox notice); 390px stacks readably, 768 keeps a healthy 2-col.
- Honest note: repo's own e2e (`bin/verify-zothos-lite.mjs`) reports 32/54
  both before AND after this audit — the 22 failures are pre-existing
  (needs live `:8145` + GPU/fonts environment), verified by stash comparison.

## L5 — Readability (9.6/10)

- Hardening rationale documented at each site (drain-then-`{}` contract,
  loopback posture, no-XFO rule); roster-port mapping (`:8137` = daemon-table
  entry, `:8145` = console) recorded here so the next audit doesn't re-derive it.

## Addendum — `?desk=` shareable desktop links (deck increment, 2026-12-02)

- `public/zothos_share.js` (new, pure UMD, no DOM): `parseDeskView` /
  `buildDeskQuery` over a strict 1–8 allowlist; non-numeric, zero, and
  out-of-range desks rejected (incl. `2.5` via digit-shape check).
- Deck: `?desk=N` deep link clicks the matching static `.desk-card` once on
  load (real user path through existing `selectDesktop`), then
  `history.replaceState` consumes the param so reloads don't re-fire;
  `⧉ Copy View Link` button copies `origin + path + ?desk=<active>`.
- Prefill-only client-side view state: no auto-launch, no daemon calls, no
  secrets in the URL. Zero external loads added (https hits are pre-existing
  anchors/meta only).
- Tests: `tests/test_zothos_share.py` (4 tests, green); caught two real bugs
  pre-ship (float acceptance, desk-1 off-by-one). Ephemeral `:18371` staging:
  HTTP 200 on `/?desk=3`, badge read `Active: Desktop 3 (Meta+F3)`,
  `?desk=99` leaves default, triple-viewport captures inspected.

## Files changed

- `opt/zothos-lite/server.js` — loopback CORS + nosniff/length; bounded
  bodies; Host allowlist; audio selector validation; isDirectory hardening;
  CSP frame-ancestors.
- `opt/zothos-lite/public/app.js` — esc() + 9 interpolation escapes.
- `opt/zothos-lite/tests/lite.test.mjs` — new, 9 tests.
- `opt/zothos-lite/package.json` — `npm test` now runs e2e + unit suite.

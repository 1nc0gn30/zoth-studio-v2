# #167 `zothnet-android` — ZothNet Android Client (mobile repo, no remote)

- **Roster:** `#167` · Ecosystem Repo · `mobile` · repo ·
  `~/NullAITech/zothnet-android`
- **Surface audited:** `MainActivity.java` (WebView shell) +
  `ZothNetService.java` (foreground mesh daemon) +
  `AndroidManifest.xml` + `assets/dashboard.html` (in-app console);
  no git remote — local commits only
- **Baseline:** `7.60 / 10` (`NEEDS FIX`) → **Final:** `9.40 / 10`
  (`9.5 / 9.5 / 9.5 / 9.0 / 9.5`) — **`PASS`**
- **Tests:** `7 / 7` green, new `tests/test_zothnet_android.py`
- **Date:** `2026-11-29`

## L1 — System (9.5/10)

- Service already binds loopback (`--web 127.0.0.1:9900` hardcoded in
  the launcher) and the daemon binary comes from the audited `zothnet`
  tree — preserved, pinned by test.
- **P1 fixed:** `android:usesCleartextTraffic="true"` app-wide →
  replaced with a Network Security Config: cleartext ONLY for
  `127.0.0.1`/`localhost`, TLS required everywhere else (tailnet
  included).
- **P2 fixed:** no `shouldOverrideUrlLoading` — any tapped link
  (including remote content) ran inside the JS-enabled WebView. Now
  only loopback + `android_asset` stay in-app; everything else opens
  in the system browser.
- **P3 fixed:** `onReceivedError` reloaded fallback on ANY error incl.
  subresources → main-frame only.

## L2 — User (9.5/10)

- Asset console renders fully in mobile viewport (radar, identity,
  tabs); no build/ADB run in this audit (static verification + the
  `package_apk.sh` path documented).

## L3 — Engineer (9.5/10)

- **P1 fixed (stale asset):** the in-app `dashboard.html` predated the
  #166 hardening (164 inline onclick, zero delegation) → re-synced
  byte-identical from `zothnet/pkg/web/dashboard.html` (test asserts
  byte parity so it can never silently drift again).
- 7 committed tests: sync pin, zero-inline pin, nav-containment pins,
  manifest/NSC pins, service-locality pins, Java balance sanity.

## L4 — UI Proof (9.0/10)

- No app HTTP server of its own; proof is the asset served on ephemeral
  `:18099` + headless mobile screenshot (renders, no overflow, **zero
  console errors**; PID-verified kill, port free). Full dashboard
  interaction was proven in #166 against the identical bytes.

## L5 — Readability (9.5/10)

- Fix sites carry rationale comments; report records the no-remote
  state and the build-time sync step that keeps the asset fresh.

## Files changed (local — NO remote configured, nothing to push)

- `app/.../MainActivity.java` — URL guard + main-frame error gating.
- `app/.../AndroidManifest.xml` + `res/xml/network_security_config.xml`
  (new) — loopback-only cleartext.
- `app/.../assets/dashboard.html` — re-synced to hardened source.
- `tests/test_zothnet_android.py` — new, 7 tests.

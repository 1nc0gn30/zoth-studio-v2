# #161 `zoth-watchdog` — Zoth Watchdog + Timer (`timer`, UP)

- **Roster:** `#161` · Service/Timer · `timer` · UP (timer) ·
  `zoth-watchdog.timer` (15min, waiting; triggers one-shot
  `zoth-watchdog.service` → `/usr/local/bin/zoth-heal --quick --quiet`)
- **Surface audited:** `zoth-heal` (765-line bash healer: packages,
  display, network, disk, audio, python, desktop) in
  `zoth-os/.../usr/local/bin/`, byte-identical to live; timer + service
  units verified read-only (last run exit 0)
- **Baseline:** `8.20 / 10` (`NEEDS FIX`) → **Final:** `9.30 / 10`
  (`9.5 / 9.0 / 9.5 / 9.0 / 9.5`) — **`PASS`**
- **Tests:** `6 / 6` green, new `zoth-os/tests/test_zoth_heal.py`
- **Date:** `2026-11-29`

## L1 — System (9.5/10)

- Unit well-caged as-configured: `Type=oneshot`, `Nice=19`, IO idle
  class, journal logging; timer `OnBootSec=2min` + `OnUnitActiveSec=15min`
  + `Persistent`. No changes needed — recorded, not touched.
- Modules reviewed: APT-lock kill guarded by process+fuser checks,
  resolv.conf rewritten only when empty/missing, restarts root-gated,
  `/tmp` purge maxdepth-1 files-only, thumbnail `rm -rf` has `:?` guard,
  venv chown is root-noop dead code (documented, harmless).
- **P2 fixed:** audio restart ran `systemctl --user` as root — root's
  (empty) user manager, never the console session's PipeWire. Now
  routes through `$ZOTH_USER`'s own manager
  (`sudo -n -u … XDG_RUNTIME_DIR=…`) with the old path as fallback.
- **P2 fixed:** `--json` actions were string-interpolated (filenames
  with quotes/newlines break the payload) → `json_escape` helper wired
  into `record_action`, vector-tested in isolation.
- **P3 fixed:** `--display` help still promised picom/xfwm4 restoration
  the code deliberately kills as legacy — text now matches behavior.

## L2 — User (9.0/10)

- No interactive surface (`--quick --quiet` every 15min); `--help`
  verified, heal modules deliberately NOT fired live (they kill
  processes and rewrite configs by design).

## L3 — Engineer (9.5/10)

- 6 committed tests: syntax + help/flag matrix, isolated escape
  vectors, escape-wiring + audio-proxy static pins, shellcheck
  error-free, chroot↔live unit parity (2 units, skip off-host).
  shellcheck shows only 2 pre-existing unused-color warnings.

## L4 — UI Proof (9.0/10)

- Timer + bash healer: no UI/HTTP surface (terminal evidence only —
  timer waiting state, last-run exit 0, help text). Honestly capped.

## L5 — Readability (9.4/10)

- Fix sites carry the why (user-manager routing, JSON breakage shape);
  report states exactly what was not fired and why.

## Files changed (pushed `0d7f5a9c` to `NullAITech/zoth-os`, gate PASS)

- `config/includes.chroot/usr/local/bin/zoth-heal` — JSON escaping,
  console-user audio restart, accurate `--display` help.
- `tests/test_zoth_heal.py` — new, 6 tests.

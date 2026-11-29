# #146 `zoth-sentinel` — ZothOS Autonomous AI Sentinel (`daemon`, UP system)

- **Roster:** `#146` · Service/Daemon · `daemon` · UP (system) ·
  `zoth-sentinel.service` (standing unit — never touched, restarted, or
  written to by the audit; code fixes deploy on its next natural restart)
- **Surface audited:** the repo source
  `zoth-os/config/includes.chroot/usr/local/bin/zoth-sentinel` (1003-line
  Python supervisor: telemetry, zombie sweeper, auto-heal, unix-socket
  IPC, LLM exec engine), byte-identical to live `/usr/local/bin/`
- **Baseline:** `8.20 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.5 / 9.6 / 9.5 / 9.6`) — **`PASS`**
- **Tests:** `8 / 8` green, new `zoth-os/tests/test_zoth_sentinel.py`
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Live unit verified read-only: `active (running)` since Nov 25, PID
  2005, **no TCP listener** (unix-socket IPC only).
- Socket hardened as-configured, verified live: `srw-rw---- root sudo`
  (`0660`, `/tmp` + `/run` symlink) — only root/sudo members connect.
- Heal dispatch uses list-form `subprocess` (no shell) with a 120s
  per-target cooldown; `shell=True` is confined to the single
  documented ring-1 `execute_system_command` executor.
- **P1 fixed:** `diagnose` checked a `picom_running` key the producer
  never emits — any X11-active host got a bogus "Compositor (picom)
  offline" issue. Now checks `kwin_running` (KDE Plasma 6, per the
  producer's own docstring).
- **P1 fixed:** `cmd_status` rendered `picom/xfwm4/xfce4_panel` keys —
  the Desktop Display line was permanently red ("xfwm4 dead") on every
  healthy KDE host. Now renders the real `kwin/plasmashell/x11` keys;
  verified against live data (honest idle state on this headless box).
- **P2 fixed:** `save_user_config` (may carry `custom_api_key`) now
  `chmod 0o600` after write. Live configs checked: system `644`
  root-owned but `custom_api_key` empty + ollama-local — no secret
  exposed; fix protects future keys.
- **P2 fixed:** standalone `exec` fence parser now mirrors the daemon
  `bash/sh/generic/strip` chain (previously `sh`-fenced LLM output
  fell through to raw-strip execution).
- No rotation on `sentinel.log`, dead `get_active_socket_path` helper —
  recorded P3, untouched (no behavior change without owner need).

## L2 — User (9.5/10)

- `status` exercised read-only against the live daemon (ring-1,
  telemetry, zombies, zero failed units); `diagnose` logic verified
  read-only. State-changing actions (`heal`, `purge-zombies`,
  `reset-desktop`, `exec`, `set-model`) deliberately NOT fired at the
  standing unit — covered by static pins + offline helper tests.

## L3 — Engineer (9.6/10)

- 8 committed tests: compile pin, CLI subcommand matrix (read-only
  `--help`), stale-key ban + live-key producer/consumer pins,
  `0o600` config proof in a sandbox dir, `shell=True` confinement pin,
  offline helper run (`detect_memory_leaks`, `sweep_zombies`,
  `get_system_telemetry` structure), live read-only IPC `status`
  probe (skips cleanly if the daemon is down).
- Secret scan: no keys/tokens in repo copy or live configs; report
  carries no MAC/IP/path material.

## L4 — UI Proof (9.5/10)

- CLI/TUI tool — no browser surface (screenshots N/A). Terminal proof:
  fixed `cmd_status` run from the repo copy against live daemon data
  renders the corrected Desktop Display line with zero errors.
- No HTTP port exists (`:18099` proof N/A — unix socket only); the
  committed live-IPC test is the socket-level proof.

## L5 — Readability (9.6/10)

- Fix sites carry audit comments citing the producer/consumer key
  contract; report records exactly which actions were not fired and why.

## Files changed (pushed `fff5a975` to `NullAITech/zoth-os`, gate PASS)

- `config/includes.chroot/usr/local/bin/zoth-sentinel` — desktop-key
  fixes (status + diagnose), `0o600` config write, fence-chain parity.
- `tests/test_zoth_sentinel.py` — new, 8 tests.

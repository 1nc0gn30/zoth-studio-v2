# #130 `zoth-live-logger` — Live Boot Journal Persister (system oneshot service)

- **Roster:** `#130` · Service/Daemon · `system` · UP (system) ·
  `zoth-live-logger.service` (standing unit — never touched, only read)
- **Surface audited:** `/etc/systemd/system/zoth-live-logger.service`
  (in-sync with repo source
  `~/NullAITech/zoth-os/config/includes.chroot/etc/systemd/system/zoth-live-logger.service`),
  live unit state, `/var/log/zoth/startup-journal.log`
- **Baseline:** `8.80 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.7 / 9.6 / 9.7 / 9.5 / 9.6`) — **`PASS`**
- **Tests:** `12 / 12` live verification checks green
  (`/tmp/whiteboard-audit-130/probe_live_logger.py` — kept in `/tmp`, not
  committed: the audit required zero code changes and the unit's repo location
  is the live-image chroot, which must not ship test scaffolding)
- **Date:** `2026-11-29`

## L1 — System (9.7/10)

- `systemd-analyze verify` clean; unit `enabled`, `active (exited)` since
  2026-11-25 boot, `Result: success`, 27 ms CPU / 2.1 MB peak — a true
  fire-and-forget oneshot.
- Ordering is correct for a journal persister: `DefaultDependencies=no`,
  `After=basic.target` (journal available), `Before=shutdown.target`
  (ExecStop runs late on every shutdown path), `RemainAfterExit=yes`,
  wanted by both `graphical` and `multi-user`.
- Repo unit byte-identical to installed unit — no drift between the OS image
  source and the live machine.

## L2 — User (9.6/10)

- It does its one job: `/var/log/zoth/startup-journal.log` (141 603 bytes,
  1457 lines) opens at the kernel `Linux version` line — a complete boot
  journal, no truncation, no rotation hazard (rewritten per boot by design).
- Shutdown path is statically sound (ExecStop persists + fans out to writable
  removable media); it cannot be live-tested without rebooting a broadcasting
  bare-metal box, so it stays verified-by-inspection — recorded honestly here.

## L3 — Engineer (9.7/10)

- Both `ExecStart`/`ExecStop` one-liners use fixed strings only — no variables,
  no user input, no `shell -c` nesting beyond the unit's own `/bin/sh -c`.
  All expansions quoted (`"$d/"`); unmatched `/mnt/*` globs stay literal under
  dash and the `[ -w ]` guard skips them (simulated live, exit 0).
- Every fallible step is failure-proofed (`|| true`, `2>/dev/null`) so a
  missing journal or absent USB stick can never fail the boot/shutdown
  transaction. Log footprint bounded (two small files, overwritten per cycle).

## L4 — Proof (9.5/10)

- Headless service — no visual surface by design. Proof is the live state
  matrix: enabled + verify-clean + exited-success + in-sync + 141 KB
  kernel-complete log + glob-guard simulation, all observed this session.
- Honest limit: the ExecStop media fan-out has never fired on this uptime
  (no shutdown since install); the code path is three guarded shell builtins.

## L5 — Readability (9.6/10)

- Unit `Description` matches behavior ("Live Boot Journal Persister"); no
  README exists for it — this report is its documentation. No hype, no
  behavior claims beyond what was observed.

## Files changed

- None — zero-change PASS. No zoth-os commit for `#130` (nothing to fix).
- Ledger only: this report + `INDEX.md` + `MARATHON-STATE.md` (studio-v2).

# #122 zoth-ghost-amnesic — 9.6/10 PASS (shutdown scrubber, desktop fix)

- slug: `zoth-ghost-amnesic` · source: `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/zoth-ghost-amnesic`
  + unit `config/includes.chroot/etc/systemd/system/zoth-ghost-amnesic.service`
  + desktop `config/includes.chroot/usr/share/applications/zoth-ghost-amnesic.desktop`
  (script + unit byte-identical to live; desktop synced live this audit)
- shape: `Type=oneshot` bound to shutdown targets (`RemainAfterExit=no`),
  `TimeoutSec=30`; interactive amnesic shell when run by hand. Never executed
  by the audit — the unit only fires at shutdown, the script only in a user
  terminal.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.6 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, never executed)
- 22-line stealth launcher: Tor provisioning (fixed package list, fail-soft),
  torsocks-wrapped shell (fixed strings) or amnesic shell (HISTFILE=/dev/null)
  when Tor is absent. No variable interpolation into any command.
- Shutdown scrub unit: inline `bash -c` with quoted loop variable, fixed
  paths only (`.bash_history`, thumbnails, recently-used, drop_caches,
  swapoff), every destructive step `|| true` best-effort.
- One functional bug: the desktop entry said `Terminal=false` for an
  **interactive** script — launching it from the menu opened and instantly
  vanished with no visible terminal (P2).
- Pre-existing repo↔live drift on the desktop file's `Categories` line
  (repo had an `X-Zoth-Security` prefix the live file lacked).
- No tests.

## Remediation (P2 → v2)
- Desktop entry: `Terminal=true` so the interactive shell is actually usable;
  live file synced from repo (also resolving the pre-existing Categories drift).
- No script changes needed: all command strings are fixed, history handling
  is fail-closed (`HISTFILE=/dev/null` only in the no-Tor branch by design).
- Tests: `tests/test_zoth_ghost_amnesic.py` — 6 tests: `bash -n`, no dynamic
  execution patterns (`$()`, backticks, `eval`, unbound `exec $`), desktop
  entry is a gated (`NoDisplay`) terminal launcher, unit is a quoted
  shutdown-bound oneshot, live↔repo byte parity (script + unit + desktop),
  service stays `inactive` until shutdown. **6 passed**.

## Proof (no ephemeral process — gated shutdown unit, never run)
- `systemctl is-active zoth-ghost-amnesic.service` → `inactive`.
- `bash -n` clean; byte parity live↔repo for all three artifacts.
- No `apt-get`, no `torsocks`, no scrub executed — the only live writes were
  the desktop-file sync and read-only probes.
- Standing services untouched: no start/stop/enable of any kind.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Shutdown-gated oneshot, 30s budget; no runtime footprint |
| L2 User | 9.6 | Desktop entry now actually opens a terminal; amnesic UX intact |
| L3 Engineer | 9.7 | 6/6 tests green; byte parity; no dynamic execution anywhere |
| L4 UI Proof | 9.5 | Service-state transcript proof (no GUI surface; never executed) |
| L5 Readability | 9.5 | Short script reads top to bottom; intent comments present |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — boot/shutdown unit + CLI script, no HTTP surface at all).

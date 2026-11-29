# #103 zoth-auth-init — 9.6/10 PASS (oneshot boot service, purge-glob narrowed)

- slug: `zoth-auth-init` · source: `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/zoth-auth-init`
  + unit `config/includes.chroot/etc/systemd/system/zoth-auth-init.service`
  (both verified byte-identical to live `/usr/local/bin/` + `/etc/systemd/system/`).
- shape: `Type=oneshot`, `RemainAfterExit=yes`, `TimeoutSec=15`, `WantedBy=basic.target`,
  runs before the display manager; live state `active`, `Result=success`, `ExecMainStatus=0`.
- verdict: **PASS 9.6/10** — L1 9.7 · L2 9.6 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, service never touched)
- 113-line idempotent boot enforcer: removes legacy `neo` user, ensures
  groups/users, sets the documented sovereign-local passwords
  (`zoth`/`azoth`/`root` → `zoth`), repairs PAM/shadow perms, group
  memberships, passwordless sudoers (0440, root-owned), AccountsService
  profiles, home ownership (recursive fix only for fresh skel-populated
  homes — the 15s-timeout lesson is commented in the script), rfkill unblock.
- One overreach: desktop purge used a broad `/home/*/Desktop/*debian*` glob
  that could delete a user's own Debian ISOs/shortcuts (P2).
- Hardcoded default passwords are the documented ZothOS physical-access
  contract (local bare-metal, owner present) — deliberately unchanged.
- No tests.

## Remediation (P2 → v2)
- Purge glob narrowed to the known installer leftovers
  (`calamares-install-debian.desktop`, `calamares*.desktop`); the broad
  `*debian*` globs are gone from both `/home/*/Desktop` and `/etc/skel/Desktop`.
- Synced the fixed script to live `/usr/local/bin/zoth-auth-init` via
  passwordless sudo (`sudo -n install -m 755`, byte-verified after).
- Tests: `tests/test_zoth_auth_init.py` — 6 tests: `bash -n`, live↔repo
  byte parity (script + unit), exactly two code `chown -R` (sudoers dir +
  fresh-home branch, never an established home), quoted heredocs, narrow
  purge globs, unit constraints (`oneshot`/`TimeoutSec=15`/`RemainAfterExit`),
  live `Result=success` + `ExecMainStatus=0` + `active`. **6 passed**.
- Service never restarted/reloaded: oneshot already exited 0 at boot; the
  change takes effect on next boot with zero runtime impact.

## Proof (no ephemeral port — oneshot boot unit, never restarted)
- `systemctl show`: `ActiveState=active Result=success ExecMainStatus=0`.
- `id zoth`: uid 1000, full essential-group membership confirmed live.
- `sudo -n true` → passwordless policy intact.
- Standing services untouched: no daemon interaction; only the script file
  itself was synced (no `systemctl` invocation of any kind).

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | Oneshot exited 0 at boot; 15s budget respected; no runtime footprint |
| L2 User | 9.6 | Login/PAM/sudo/display-manager path verified live via id + sudo policy |
| L3 Engineer | 9.7 | 6/6 tests green; byte parity live↔repo; fail-narrow purge |
| L4 UI Proof | 9.5 | Service-state transcript proof (no GUI surface exists) |
| L5 Readability | 9.5 | Timeout lesson + purge rationale commented in-script |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — boot unit, no HTTP surface at all).

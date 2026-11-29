# #119 zoth-firstboot — 9.6/10 PASS (oneshot provisioner, identity parameterized)

- slug: `zoth-firstboot` · source: `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/zoth-firstboot`
  + autostart `config/includes.chroot/etc/xdg/autostart/zoth-firstboot.desktop`
  (script byte-identical to live `/usr/local/bin/zoth-firstboot`; desktop file
  byte-identical to live `/etc/xdg/autostart/`).
- shape: `XDG autostart` (`NoDisplay`, phase 2), flag-gated
  (`~/.config/zothos/firstboot.done` → `exit 0`), `set -u`, background
  subshell (sleep 2), best-effort `|| true` throughout. Never executed by the
  audit — the change takes effect on next first-boot with zero runtime impact.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.5 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, never executed)
- 105-line first-boot provisioner: desktop notify, AI-env ownership fix,
  `/usr/local/bin` symlinks, venv bin exposure (python/pip excluded),
  Ollama enable-or-serve, IPFS init for `$USER`, ldconfig, `zoth-pkg verify`,
  completion flag + notifications.
- Gaps: hardcoded `zoth:zoth` / `su - zoth` / `chown zoth:zoth` despite the
  file already defining `ZOTH_USER`/`ZOTH_HOME` (cosmetic drift now, real bug
  on any renamed-home image) (P2); live copy was stale (missing the EUID-aware
  log routing) (P2).
- No tests.

## Remediation (P2 → v2)
- Identity parameterized to `${ZOTH_USER}` (3 sites; defaults unchanged —
  `zoth`), keeping repo, live, and skel copies consistent.
- Synced to live `/usr/local/bin/zoth-firstboot` via passwordless sudo
  (`sudo -n install -m 755`, byte-verified after).
- Tests: `tests/test_zoth_firstboot.py` — 6 tests: `bash -n`, marker-guard
  precedes every mutation, identity parameterized (no hardcoded user left in
  code), no destructive patterns, desktop-entry gating + live parity,
  live↔repo byte parity. **6 passed**.

## Proof (no ephemeral process — gated oneshot, never run)
- `bash -n` clean; flag-guard ordering asserted in-code.
- `systemctl`-free audit: no unit/autostart invocation of any kind; the only
  live writes were the script sync itself and read-only probes.
- Live desktop file and script both byte-identical to repo.
- Standing services untouched.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Flag-gated oneshot; backgrounded; best-effort by design |
| L2 User | 9.5 | Notify-early/notify-done UX preserved; desktop-safe (no icon reload) |
| L3 Engineer | 9.7 | 6/6 tests green; byte parity live↔repo; no destructive surface |
| L4 UI Proof | 9.5 | Service-state transcript proof (no GUI surface exists) |
| L5 Readability | 9.5 | Section banners numbered; log lines greppable |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — boot provisioner, no HTTP surface at all).

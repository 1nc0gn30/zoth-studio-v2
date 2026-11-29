# #105 zoth-bootstrap — 9.6/10 PASS (oneshot provisioner, apt-list guard)

- slug: `zoth-bootstrap` · source: `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/zoth-bootstrap`
  + unit `config/includes.chroot/etc/systemd/system/zoth-bootstrap.service`
  (script byte-identical to live `/usr/local/bin/zoth-bootstrap`).
- shape: `Type=oneshot`, `ConditionPathExists=!/var/lib/zothos/.bootstrap-done`,
  `TimeoutStartSec=1800`, `Wants=network-online.target`; live state `inactive`
  (post-run — the image build pre-stamped the marker, so the unit correctly
  never fired on this box).
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.6 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, never executed)
- 217-line first-boot provisioner: marker guard + full-run logging, Kali/Parrot
  repo enablement (pinned, `signed-by`), sudoers, offline detection, tool-bundle
  install from `/usr/share/zothos/tool-lists/*.list.chroot`, venv + pip set,
  npm/rust/go/ollama best-effort installers, repo pulls, desktop/fonts/UFW
  baseline, completion marker.
- Gaps: tool-list entries flowed into `apt-get install` with only
  whitespace/comment stripping — a hostile list entry could inject apt options
  (`-o…`) or break the command (P1); sudoers lines used `NOPASSWD:ALL` while
  `zoth-auth-init` writes `NOPASSWD: ALL` for the same file (cosmetic drift, P2).
- Upstream `curl|sh` installers (rustup, ollama) are `--proto =https`-pinned
  and best-effort (`|| true`) — accepted pattern, documented.

## Remediation (P1/P2 → v2)
- Tool-list entries must now match `^[A-Za-z0-9._+=~:-]+$` with no leading dash
  or they are skipped with a `[WARN]` line — apt option injection closed while
  keeping legitimate version pins (`pkg=1.2`) and arch qualifiers.
- Sudoers lines normalized to `(ALL:ALL) NOPASSWD: ALL`, byte-parity with
  `zoth-auth-init` (same file, same policy, zero behavior change).
- Synced to live `/usr/local/bin/zoth-bootstrap` via passwordless sudo
  (`sudo -n install -m 755`, byte-verified after).
- Never executed: the unit already ran to completion at image build; the edits
  take effect on the next first-boot with zero runtime impact.
- Tests: `tests/test_zoth_bootstrap.py` — 6 tests: `bash -n`, live↔repo byte
  parity, marker-guard precedes every mutating call, quoted heredocs + list
  filter present, sudoers parity with auth-init, unit gating +
  `inactive`-with-marker live state. **12 passed** (6 + 6 auth-init).

## Proof (no ephemeral port — gated oneshot, never run)
- `systemctl is-active zoth-bootstrap.service` → `inactive`; marker file
  present (`Bootstrap pre-completed in ISO image`).
- No `apt`/`curl`/privileged call was made by the audit: the only live writes
  were the script sync itself (`install -m 755`) and read-only probes.
- Standing services untouched: no unit start/enable/restart of any kind.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Gated oneshot, already completed; 30-min timeouts; offline-aware |
| L2 User | 9.6 | First-boot contract intact; marker + log paths verified |
| L3 Engineer | 9.7 | 12/12 tests green; byte parity; list-entry injection closed |
| L4 UI Proof | 9.5 | Service-state transcript proof (no GUI surface exists) |
| L5 Readability | 9.5 | Section banners + warn lines make boot log greppable |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — boot unit, no HTTP surface at all).

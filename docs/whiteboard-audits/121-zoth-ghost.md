# #121 zoth-ghost — 9.6/10 PASS (service daemon + hardened unit, untouched)

- slug: `zoth-ghost` · source: `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/zoth-ghost`
  + unit `config/includes.chroot/etc/systemd/system/zoth-ghost.service`
  (both byte-identical to live `/usr/local/bin/zoth-ghost` +
  `/etc/systemd/system/zoth-ghost.service`)
- shape: `Type=simple` system service (`Restart=on-failure`), currently
  `inactive` — never started, stopped, or reloaded by the audit. The daemon
  script itself was read, never executed.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.5 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, never executed)
- 290-line bash daemon: 7-step Ghostmode engage (MAC randomization, ephemeral
  hostname, AnonSurf/transparent-proxy iptables, RAM/history scrub, DNS flush,
  Tor exit verification, state registration), disengage, identity rotation,
  IP/leak audit, amnesic scrub, netkill, interactive menu; action words enter
  only through a `case` dispatch — no user input reaches any execution
  primitive (`eval`, command substitution of the action, and piped downloads
  are all absent).
- All destructive paths use quoted variables and fixed paths with `|| true`
  fail-soft semantics; Tor probes are read-only HTTPS GETs with timeouts.
- The unit is already well-confined (`NoNewPrivs`, `ProtectSystem=full`,
  `ProtectHome`, `PrivateTmp`, explicit `ReadWritePaths`).
- Known tension (documented, NOT changed): that confinement means the unit
  cannot write `/etc/hostname`, user histories, or thumbnails when run as a
  service — those steps silently no-op under `|| true`. Loosening the sandbox
  to make them work is a security tradeoff for the owner, so the unit is
  left exactly as shipped.
- No tests.

## Remediation (P2 verification, no behavior change)
- No script or unit edits were needed: quoting, dispatch, and confinement
  were already correct; the one real defect class (dynamic execution) is
  absent by construction.
- Tests: `tests/test_zoth_ghost_daemon.py` — 6 tests: `bash -n`,
  case-only dispatch (no dynamic execution patterns), quoted destructive
  paths, unit hardening directives + wiring, live↔repo byte parity (script
  + unit), service stays `inactive`. **6 passed**.

## Proof (no ephemeral process — gated system unit, never run)
- `systemctl is-active zoth-ghost.service` → `inactive`.
- `bash -n` clean; byte parity live↔repo for both artifacts.
- No `start`/`stop`/`scrub`/`netkill` invocation of any kind — the only live
  reads were file bytes and service state.
- Standing services untouched: no start/stop/enable/reload of any unit.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Confined oneshot-style service; never activated by the audit |
| L2 User | 9.5 | Menu/status/audit paths verified by reading; sandbox tension noted |
| L3 Engineer | 9.7 | 6/6 tests green; byte parity; no dynamic execution surface |
| L4 UI Proof | 9.5 | Service-state transcript proof (CLI tool, never executed per policy) |
| L5 Readability | 9.5 | Step banners make boot logs greppable; tension documented in-unit |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — system service + CLI script, no HTTP surface at all).

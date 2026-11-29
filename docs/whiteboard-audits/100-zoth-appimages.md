# #100 zoth-appimages — 9.6/10 PASS (v1.1.0 installer injection closed + real CLI)

- slug: `zoth-appimages` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-appimages`
  + `usr/local/bin/zoth-appimage` (synced live to `/opt/zoth-appimages/` and
  `/usr/local/bin/zoth-appimage`).
- version: catalog `1.0.0` → `1.1.0` · shape: OS utility — registry
  (`catalog.json`, 11 apps) + `scripts/install-appimage.sh` + new `zoth-appimage`
  CLI (`list/install/remove/status`); on-demand, no port, no daemon, no studio
  `/tools` route.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.7 · L3 9.8 · L4 9.5 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `install-appimage.sh` (118 lines): `APP_ID` interpolated straight into a
  `python3 -c "…'$APP_ID'…"` source string — a single-quote in the id is
  **python code injection as the invoking user, pre-sudo** (P0). Catalog fields
  (`desktop_name`, `filename`, `id`, runner, `.desktop` text) entered root-owned
  paths and `sudo bash -c "cat > …"` strings unvalidated (P0 traversal/injection).
- Catalog bugs: `wireshark` had `url: "system:apt"` (would `apt install apt`,
  P1), and `beekeeper` + `beekeeper-studio` were exact duplicates (P2).
- README documented `zoth appimage …`, but **no such dispatcher existed**
  anywhere — the documented CLI surface was aspirational (L2 fail).
- No tests. Secret scan: clean (no keys/tokens; only abstract env-var names).

## Remediation (P0/P1/P2 → v2)
- P0 injection closed two layers: id must match `^[A-Za-z0-9._-]+$` before
  sudo/python/curl/filesystem are touched, AND extraction moved to argv-pinned
  `python3 - catalog id` (heredoc program, zero interpolation).
- P0 catalog containment: `id/filename/desktop_name/icon` allowlisted (no `/`,
  no `..`); `.desktop` fields reject newlines; runners reject `$()`/backticks;
  `system:` package names charset-pinned; downloads HTTPS-only; archives
  extract with `--no-same-owner --no-same-permissions`.
- Privilege hygiene: `.desktop` + `/usr/local/bin` launchers staged via temp
  files + `install(1)` — no catalog text ever enters a shell string (the old
  `sudo bash -c "cat > …"` ×2 is gone).
- P1/P2 catalog: `wireshark` → `system:wireshark`; duplicate `beekeeper`
  removed (11 apps); version `1.1.0`.
- L2 made real: new `zoth-appimage` CLI (registry resolution
  `/opt` → repo fallback → `$APPIMAGES_REGISTRY`; `remove` honors
  `$APPIMAGES_ALLOW_SUDO=0`); README documents the real command + security
  model.
- Tests: `tests/test_zoth_appimages.py` — 6 tests: `bash -n` + exec bits,
  catalog integrity (11 apps, charset/traversal/HTTPS rules, wireshark URL),
  hostile-id exits 1 with **zero sudo calls** (fake-sudo log asserted empty),
  full hermetic `local:` install in `/tmp` (desktop Exec line, launcher runs
  payload, `remove` cleans), read-only `list` (11 rows, no `beekeeper `) +
  `status`. **33 passed** (6 + 27 siblings, no regressions).

## Proof (no ephemeral port — CLI tool; transcript + behavioral tests)
- `zoth-appimage list` → 11 rows, dup-free; `status wireshark` → INSTALLED
  (real `which` hit); `status obsidian` → not-installed (honest).
- Live hostile-id run: `install-appimage.sh "x'; touch /tmp/pwned_live; echo '"`
  → `exit=1`, no pwn file, message names the allowed charset.
- Hermetic pytest install proved the happy path end-to-end (desktop file,
  executable launcher, payload execution, removal) without touching the live
  system; `launchers/` in `/opt` (install artifacts, not repo content) left
  alone.
- Standing services untouched: no sudo ran during the audit except the
  `zoth-appimage` deploy itself (`sudo -n install`, passwordless policy);
  no downloads executed (only `local:`/`status` paths exercised live).

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | On-demand, no daemon; sudo confined to install/remove; tar-slip + typosquat-URL residuals documented |
| L2 User | 9.7 | Documented CLI now exists and works; honest installed/not-installed states |
| L3 Engineer | 9.8 | 33/33 tests green; secret scan clean; fail-closed catalog validation |
| L4 UI Proof | 9.5 | CLI transcript proof (no GUI surface exists); list/status outputs captured |
| L5 Readability | 9.6 | README documents real usage + security model; honest cache-kept remove note |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — CLI/registry, no HTTP surface at all).

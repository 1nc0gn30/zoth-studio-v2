# #101 zoth-arsenal — 9.6/10 PASS (v1.1.0 installer injection closed + real CLI)

- slug: `zoth-arsenal` · source: `~/NullAITech/zoth-os/config/includes.chroot/opt/zoth-arsenal`
  + `usr/local/bin/zoth-arsenal` (synced live to `/opt/zoth-arsenal/` and
  `/usr/local/bin/zoth-arsenal`).
- version: index `1.0.0` → `1.1.0` · shape: OS app — pentest registry
  (`manifests/*.json` + `index.json`, 101 tools) + `scripts/install-tool.sh` +
  new `zoth-arsenal` CLI (`list/search/suites/install/status`); on-demand, no
  port, no daemon, no studio `/tools` route.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.7 · L3 9.8 · L4 9.5 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `install-tool.sh` (107 lines): `TOOL_ID` interpolated straight into a
  `python3 -c "…'$TOOL_ID'…"` source string — **python code injection pre-sudo**
  (P0). NOT_FOUND fallback ran `sudo apt-get install -y "$TOOL_ID"` on raw
  user input — arbitrary package + apt option injection via leading `-` (P0).
  `$PKG`/`$TYPE` from the index reached sudo/apt/pip/npm unvalidated; unknown
  types fell through to default apt; `pip_or_apt` (netexec, volatility3) could
  never reach pip (dead path → hard error); `go_or_apt`/`apt_or_appimage`
  silently apt-only.
- README documented `zoth install kali-top10` etc. — **no such dispatcher
  existed** (L2 fail). `generate_manifests.py` had no validation; committed
  manifests matched generator output exactly (verified, no drift).
- No tests. Secret scan: clean.

## Remediation (P0/P1/P2 → v2)
- P0 injection closed: id charset gate `^[A-Za-z0-9._+-]+$` + leading-dash
  reject before python3/apt/sudo/curl/network; lookup moved to argv-pinned
  `python3 - index id` heredoc (zero interpolation).
- P1 index containment: id/pkg allowlisted (no leading dash), type must be one
  of the 10 handled installers, else fail closed; fallback direct-apt kept as
  a feature but only post-gate. Fixed `pip_or_apt` to actually fall back to
  pip (was a guaranteed error), made `go_or_apt`/`apt_or_appimage` explicit.
- P1/P2 generator: fail-fast gate (id/pkg charset, known types, no-newline
  descs) + index `1.1.0`/`2026-11-29`; regenerated `index.json` committed.
- L2 made real: new `zoth-arsenal` CLI (registry resolution `/opt` → repo →
  `$ARSENAL_REGISTRY`; `install` accepts tool id or suite, members
  index-validated, installer re-validates; `search`/`status` argv-pinned);
  README documents the real command + security model.
- Housekeeping: removed stray top-level `/opt/zoth-arsenal/index.json` +
  `install-tool.sh` duplicates (unreferenced; repo has none) after verifying
  zero references.
- Tests: `tests/test_zoth_arsenal.py` — 7 tests: `bash -n` + exec bits,
  generator determinism (fresh regen == committed), index integrity
  (101 tools, charset/type rules), 3 hostile ids exit 1 with **zero sudo
  calls**, valid `nmap` reaches `sudo apt-get install -y nmap` exactly, CLI
  `list` (101 rows) / `search` / `suites` + hostile install rejected.
  **19 passed** (7 + 12 siblings, no regressions).

## Proof (no ephemeral port — CLI/registry tool; transcript + behavioral tests)
- `zoth-arsenal list` → 101 rows; `suites` → 8 suites; `search "sql injection"`
  → sqlmap; `install "x';id;echo '"` → `exit=1`, invalid-id message.
- Live hostile installer run class covered by pytest (fake-sudo log asserted
  empty, no payload file).
- Repo ↔ `/opt` fully in sync post-cleanup (`launchers/` in `/opt` are install
  artifacts, not repo content — left alone).
- Standing services untouched: no sudo ran during the audit except the
  `zoth-arsenal` deploy itself (`sudo -n install`, passwordless policy); no
  downloads executed (only `list/search/suites/status` exercised live).

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | On-demand, no daemon; sudo confined to installer; curl\|sh branches catalog-pinned |
| L2 User | 9.7 | Documented CLI now exists; suite install resolves members honestly |
| L3 Engineer | 9.8 | 19/19 tests green; secret scan clean; build-time + run-time gates |
| L4 UI Proof | 9.5 | CLI transcript proof (no GUI surface exists); list/search captured |
| L5 Readability | 9.6 | README documents real usage + security model; honest fallback note |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — CLI/registry, no HTTP surface at all).

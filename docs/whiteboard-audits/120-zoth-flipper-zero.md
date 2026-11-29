# #120 zoth-flipper-zero — 9.6/10 PASS (bomb caps + shadow detection)

- slug: `zoth-flipper-zero` · repo: `~/NullAITech/zoth-flipper-zero` (no HTTP, no daemon)
- audited surface: `scripts/verify_zoth_flipper_bundle.py` (467-line read-only
  `.tgz` flash-safety verifier) over the two shipped f7 bundles
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.6 · L3 9.8 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, no writes)
- Careful read-only design: in-memory tar reads, no extraction to disk, no
  flashing, safe `tarfile` exception handling, truncated-member detection,
  DfuSe magic + CRC + OB-mask validation, JSON + human report paths.
- Gaps: **no decompression-bomb guardrails** — a hostile archive could
  balloon verifier memory with no cap (P1 DoS on a safety tool itself);
  **basename shadowing** — `file_blobs[basename]` keyed by bare filename, so
  a duplicate basename in a nested dir silently overwrote the first and the
  CRC check could validate the wrong blob (P1 integrity hole in a verifier).
- Existing tests: 10 (synthetic bundles, corruption/CRC/manifest cases, real
  v3 read-only test).

## Remediation (P1/P2 → v2)
- P1 bomb caps: 100k member cap + 2 GiB total-payload cap, both fail-closed
  with named errors (comfortably above the real 31 MB bundles).
- P1 shadow detection: duplicate basenames anywhere in the bundle are an
  immediate error naming both paths; internal map now keeps `(blob, path)`.
- Type annotation corrected (`dict[str, tuple[bytes, str]]`).
- Tests: +3 (duplicate-basename fails closed, member-count cap trips on a
  small monkeypatched cap, total-bytes cap trips). **13 passed**.

## Proof (CLI transcript — no server surface exists)
- Real `ZothOS-flipper-f7-update-v3-RM1117.tgz` (31,311,311 bytes):
  `SAFE_TO_FLASH`, exit 0, all core files OK, loader CRC `9C 1B E8 7E` PASS,
  radio CRC `C1 C3 5B 8C` PASS, OB 128B vectors PASS.
- `pytest tests/`: **13 passed** (10 pre-existing + 3 new).
- Secret scan: clean (no keys/tokens; only abstract env-var-style names).
- Standing services untouched: pure file reads, zero network, zero writes.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Real bundle contract; fail-closed caps proven by test |
| L2 User | 9.6 | CLI + JSON + human report all exercised incl. real bundle |
| L3 Engineer | 9.8 | 13/13 tests green; secret scan clean; read-only by construction |
| L4 UI Proof | 9.5 | CLI transcript proof (no GUI surface exists); verdict captured live |
| L5 Readability | 9.5 | Report format kept; caps documented with rationale |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — offline CLI tool, no HTTP surface at all).
- No version bump (no version constant in the tool; repo has no release file).

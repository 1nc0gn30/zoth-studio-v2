# #155 `zoth-termux` — Zoth Termux Mobile Stack (ecosystem repo)

- **Roster:** `#155` · Ecosystem Repo · `mobile` · repo ·
  `~/NullAITech/zoth-termux`
- **Surface audited:** the Zoth overlay only — `bin/zoth-termux-tui`
  (60-line Braille TUI/benchmark CLI) + README/docs claims. The Android
  app itself is upstream Termux code, explicitly out of scope; the
  overlay ships no network, no files, no secrets.
- **Baseline:** `8.20 / 10` (`NEEDS FIX`) → **Final:** `9.20 / 10`
  (`9.0 / 9.0 / 9.5 / 9.0 / 9.4`) — **`PASS`**
- **Tests:** `5 / 5` green, new `tests/test_zoth_termux_tui.py`
- **Date:** `2026-11-29`

## L1 — System (9.0/10)

- Pure-local CLI: `--help` / `--json` / `--benchmark` / `--frames`
  exercised, exit 0 throughout; imports are stdlib-math only (no
  network, subprocess, sockets, file writes). Nothing to bind, cap,
  or gate — recorded, not padded.

## L2 — User (9.0/10)

- TUI frame renders, `--json` parses with full schema, `--benchmark`
  prints a real measured line. Documented commands now all exist.

## L3 — Engineer (9.5/10)

- **P2 fixed (honesty):** the "benchmark" added a `+0.42` fudge that
  dwarfed the real measurement → now reports the raw measured value;
  the line is labeled `deterministic sin` so nobody mistakes synthetic
  waves for hardware telemetry. Unused `os`/`sys` imports removed.
- **P2 fixed (docs):** README promised `zoth-termux --help`,
  `zoth-termux-tui --status`, and a `/usr/local/bin` global that do not
  exist (binary was never installed; script has no `--status`) — all
  three corrected to the real interface (mermaid diagram included).
- 5 committed tests: clean-import ban (network/exec/eval), help-flag
  matrix, JSON schema + sane-measurement bound, benchmark line,
  README phantom ban + benchmark documented.

## L4 — UI Proof (9.0/10)

- Terminal tool: the captured TUI frame + JSON above are the visual
  evidence (no HTTP/browser surface exists — honestly capped).

## L5 — Readability (9.4/10)

- Docs now describe exactly what ships; report states the overlay-only
  scope and the synthetic-benchmark caveat.

## Files changed (local commit — NEVER push upstream, see below)

- `bin/zoth-termux-tui` — measured benchmark, wired flag, clean imports.
- `README.md` — real interface only (3 spots).
- `tests/test_zoth_termux_tui.py` — new, 5 tests.

- Push policy: remote `origin` is `termux/termux-app` (upstream). These
  commits must NEVER be pushed there. No `1nc0gn30` fork remote exists —
  owner decision needed on where the overlay should land; commit stays
  local until then.

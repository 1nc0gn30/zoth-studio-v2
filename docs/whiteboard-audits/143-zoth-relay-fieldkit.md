# #143 `zoth-relay-fieldkit` — FieldKit Physical-AI Portal + MCP Server

- **Roster:** `#143` · Service/Daemon · `daemon` · inactive (user) ·
  `zoth-relay-fieldkit.service` (inactive: unit's WorkingDirectory tree
  `~/Desktop/Zoth-Meta-Hackathon/{nullai-fieldkit,wt-int}` does not exist —
  recorded as config drift, not touched; repo code audited instead)
- **Surface audited:** `mcp/fieldkit_mcp_server.py` (hardened JSON-RPC 2.0
  stdio server, 10 tools), `sdk/python`, `cli/`, `site/` portal,
  `~/NullAITech/fieldkit` repo (own git repo, `origin`
  `NullAITech/fieldkit` — push attempted, recorded below)
- **Baseline:** `8.60 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `19 / 19` green (`python3 -m pytest tests/ -q`; was 14, added 5)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Transport already fleet-grade (verified, not changed): bounded stdio
  line reads with safe drain, UTF-8 strictness, per-tool allowlist,
  template-name traversal guard, state-cap + no-pollution guards, exception
  containment with zero tracebacks. No subprocess/eval/exec anywhere in the
  Python tree; no HTTP surface in this codebase (the `:8770` unit runs the
  integrated stack elsewhere).
- Unit-file drift documented (not fixed — owner decision): the service file
  and its `integrated.conf`/`vault.conf` overlays point at a
  `~/Desktop/Zoth-Meta-Hackathon/` tree that does not exist on this box, so
  the unit cannot start (`inactive`). Either restore the tree or repoint the
  unit at the repo/`/opt/fieldkit` (which does exist with `bin/`+`cli/`).

## L2 — User (9.6/10)

- Real portal + real MCP tools: 10-tool server, SDK, CLI, mission DAG,
  vault, voice gate — all exercised by the existing suite; portal renders
  fully with live simulator state.

## L3 — Engineer (9.7/10)

- **P1 fixed (fleet bar):** the only two `innerHTML` writes interpolated
  operator-editable mission data (`s.num`, `s.id`) raw → `esc()` helper +
  escaped interpolation (the workbench body already used `textContent`
  everywhere, verified).
- 5 new `test_hardening.py` tests: unknown method/tool/resource typed
  errors, notification silence, non-object params/arrays, tool-args shape
  enforcement, `build_status_manifest` zero-`$HOME` guarantee, site
  zero-`onclick` + esc-presence pins. Secret scan clean.

## L4 — UI Proof (9.6/10)

- Static `site/` on ephemeral `:18099`: `fk-1440/768/390.png` — hero,
  simulator, sensor raster render fully, **zero uncaught errors** all
  viewports; 390 stacks cleanly via existing responsive rules.

## L5 — Readability (9.6/10)

- Esc rationale documented at the helper; no behavior or copy changes.

## Files changed

- `site/app.js` — esc() + 2 escaped interpolations.
- `tests/test_hardening.py` — new, 5 tests (19 total).

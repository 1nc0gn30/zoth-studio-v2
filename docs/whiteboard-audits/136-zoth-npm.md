# #136 `zoth-npm` — Zoth CLI + Sovereign TUI Harness (`npm`)

- **Roster:** `#136` · Ecosystem Repo · `npm` · repo `~/NullAITech/zoth-npm`
  (**no git repo / no remote** — plain directory; working tree only)
- **Surface audited:** `bin/zoth.js` (85-line zero-dep CLI: status/list/
  pull/studio), `bin/zoth-npm-tui` (Braille TUI + benchmark + `--json`),
  `catalog.json` (86 tools), `README.md`, `package.json`
- **Baseline:** `7.60 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.5 / 9.6`) — **`PASS`**
- **Tests:** `8 / 8` green (`node --test tests/`, `npm test` wired — was zero)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- `status` opens TCP probes to `127.0.0.1` only (600 ms timeout, sockets
  destroyed on every path) — live-verified output names only loopback ports.
- `pull`/`studio` shell out exclusively through `spawn` argv arrays
  (`git clone/pull`, `npm install/dev`) — no string ever reaches a shell;
  unknown repos fail closed before any directory or process is created
  (test-pinned: exit 1, no dest dir).
- Dispatch is an exact table lookup (unknown command → help, exit 0);
  `find()` matches exact `repo`/`id` only — no fuzzy execution.

## L2 — User (9.6/10)

- Real utility, live-proven: `status` reports true per-port up/down on this
  box (6 up / 1 down + `/dev/kvm` + runtime line), `list` prints all 86,
  TUI renders Braille sparklines + `--json` telemetry with deterministic
  output across runs (test-pinned).

## L3 — Engineer (9.7/10)

- Catalog validated: 86 entries, uniform `{id,name,repo,url}` schema, zero
  dupes, all `https://github.com/` URLs — plus a test that fails the suite
  if the catalog ever shrinks or skews.
- 8 `node:test` tests, all hermetic except read-only loopback probes and a
  temp-dir pull refusal: no network clones, no installs, no mutations.
  Secret scan clean.

## L4 — Proof (9.5/10)

- CLI delivers in-terminal output, so the L4 evidence is captured real runs
  (quoted in full): `status` matrix, `list` head, TUI frame art, `--json`
  shape (`tool`, 4 metrics, deterministic Braille). Zero stack traces, exit
  codes asserted per command. No browser surface exists by design.

## L5 — Readability (9.6/10)

- **Fixed doc drift:** README claimed **83** tools (catalog holds 86) and
  listed stale probe ports (`:8140/:8145/:8151`); now states 86 and the exact
  probed set (`:3000/:8094/:8102/:8787/:8790/:9393/:11434`), with a test that
  fails if README and catalog disagree again. CLI header comment
  ("everything it prints is checked live") holds true on inspection.

## Files changed

- `README.md` — tool count + probed-port corrections.
- `package.json` — `npm test` wired.
- `tests/cli.test.mjs` — new, 8 tests.

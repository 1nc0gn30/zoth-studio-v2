# #138 `zoth-orchestrator` — Zoth Orchestrator Control Plane (`:8181`, UP user)

- **Roster:** `#138` · Service/Daemon · `daemon` · UP (user) ·
  `zoth-orchestrator.service` (standing user unit — never touched, restarted,
  or written to by the audit; code fixes deploy on its next natural restart)
- **Surface audited:** `~/application/zoth-orchestrator/server.js` (loopback
  HTTP control plane + agy spawner + hermes/webchat proxies),
  `public/app.js` (1984-line console), live `:8181` (read-only GETs only)
- **Baseline:** `8.00 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `9 / 9` green (`node --test tests/` — new suite; hermetic
  instance on an ephemeral port with isolated HOME + stub `agy` binary)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Loopback-only bind with an explicit no-`0.0.0.0` comment (phone reaches the
  UI through the tailnet layer, not this process); COOP/COEP on every
  response; token-gated webchat cookie scoped to `127.0.0.1`.
- **P2 fixed — preview sandbox boundary bypass:** `/preview-file` gated with
  a bare `startsWith` against the allowlist, which admits sibling paths that
  merely share the prefix (`<root>-evil/…`). Now segment-aware
  (`=== a || startsWith(a + sep)`). Proven by a planted-evil-sibling test:
  403 with zero leaked bytes (old check served the file).
- **P2 fixed — dot-dot ids:** `agyGetConversation`/`listSessions` regexes
  admit dots, so `..` resolved under the brain dir / SQL layer. Now rejected
  via an explicit empty-segment check.
- **P2 fixed — unbounded POST bodies** on all six manual readers
  (webchat/memory/bolt proxies, agy resume/stop): bounded `readBody`
  (2 MiB cap, drain-then-**413**), preserving keep-alive framing.
- Isolator/proxy allowlists (`MEMORY_GET/POST`, `BOLT_*`, `TOOLS`) intact and
  covered (`/api/memory/wipe-everything` → 403, `/api/bolt/admin` → 403).

## L2 — User (9.6/10)

- Real, live-verified control plane: 10/13 up launchpad, 100 conversations,
  Hermes feed, memory/preview/tools/bolt views, agy job lifecycle
  (spawn→stream→stop exercised end-to-end against a stub `agy` binary).
- `?job=` replay + `live=0` static snapshot keep the UI functional without a
  stream; invalid ids/agents fail closed with JSON errors, never traces.

## L3 — Engineer (9.7/10)

- Renderer already clean: zero inline `onclick`, `escHtml` on interpolations,
  terminal path via `textContent`, `fetch` same-origin to own endpoints.
- All `execFile`/`spawn` calls use fixed argv (sqlite3, agy, xdg-open);
  SQL is parameterized or `JSON.stringify`-quoted; fs writes go to one
  allowlisted preview file.
- 9 `node:test` tests: hermetic instance, traversal/segment-boundary/raw-socket
  matrix, 413/400/404 pins, spawn/stop lifecycle, source-guard pins.
  Secret scan clean (only `~/.config` token load + env overrides).

## L4 — UI Proof (9.6/10)

- Live `:8181`, GET-only, headless Chrome with `--timeout` (the page's own
  Bolt workbench iframe bootstraps Vite + StackBlitz + TF.js and never
  settles — plain headless hangs; documented, third-party): `orch-1440/768/390.png`
  render fully with live data, **zero own-console errors** all viewports;
  390px stacks with a bottom tab bar, 768 keeps a readable 2-col layout.
- Live headers verified: COOP/COEP + `nosniff` (JSON/static; API keeps them
  post-restart), loopback `127.0.0.1:8181` only.

## L5 — Readability (9.6/10)

- Every fix carries its why at the call site (boundary semantics, drain
  rationale, tailnet-vs-process trust split). No hype, no unverified claims.

## Files changed

- `server.js` — segment-aware preview gate; dot-segment id guards;
  bounded `readBody` ×6 sites; `nosniff` on both response helpers.
- `tests/orchestrator.test.mjs` — new, 9 tests (hermetic + stub agy).
- Repo itself is new: `git init` + first commit `86d41f7` here (no remote
  configured — owner may attach one; same class as `zoth-fast` etc.).

## Deploy note

- The standing `:8181` unit runs the pre-fix code (verified live: `?id=..`
  still answers `transcript not found` instead of `bad id`). The committed
  fixes take effect on its next natural restart — intentionally NOT restarted
  here per the standing-services rule.

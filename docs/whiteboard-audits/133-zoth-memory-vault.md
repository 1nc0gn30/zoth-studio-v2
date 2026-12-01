# #133 `zoth-memory-vault` — Chronicle Vault Memory Ledger (`:8161`, UP)

- **Roster:** `#133` · Tool (CLI/Daemon) · `:8161` · UP ·
  repo `~/NullAITech/zoth-memory-vault` (own git repo, `origin`
  `NullAITech/zoth-memory-vault` — pushes reliable)
- **Surface audited:** `server.py` (loopback HTTP API + static SPA),
  `mcp_server.py` (stdio JSON-RPC, 5 read-only tools), `cli.py`,
  `public/app.js` (escape discipline), live `:8161` (read-only GETs only —
  standing service never touched, restarted, or written to)
- **Baseline:** `7.50 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `18 / 18` green (`python3 -m pytest tests/ -q`; was 10, added 8)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Prior `#024` hardening intact and re-verified live: loopback-only bind,
  `Host`/`Origin` loopback allowlists (live: foreign `Host:` → 403),
  loopback-only CORS reflection (evil origin omitted), `nosniff` everywhere,
  parameterized SQL throughout, SPA catch-all + CSP `frame-ancestors` on
  static, `HEAD` stock 501 (fleet-accepted).
- **P1 fixed:** `read_json_body` raised uncaught `ValueError` on garbage
  `Content-Length` → HTTP 500, silently truncated oversize bodies at 2 MiB,
  and returned non-dict JSON (→ `AttributeError` 500 in every `.get` caller).
  Now: malformed length → 400, bounded-drain-then-**413** + connection close,
  non-object JSON → 400, all via `_BadBody` handled once in POST/PATCH.
- **P2 fixed:** `int(body.get("limit"))` (continuity resolve) and
  `int(body.get("enabled"))` (rules PATCH) 500'd on garbage input → safe
  `_to_int()` coercion with sane defaults.
- Live `:8161` (PID 1127377, `/usr/local/bin/zoth-memory-vault serve`)
  untouched: all verification was GET-only; the repo fix ships on the next
  natural restart/deploy, recorded below.

## L2 — User (9.6/10)

- Real ledger at scale, live-verified: 3537 conversations / 276 409 messages /
  9 rules, 30-minute watermark incremental sync ACTIVE (last run 23:49,
  "7 changed convs · 195 unchanged skipped"), digest/coaching briefs,
  pattern radar, continuity recall/preflight/resolve, MCP stdio tools.
- MCP surface is genuinely read-only (recall/preflight/search/patterns/
  unfinished — no writes, readonly conns, redacted outputs, clamped limits,
  FTS5 phrase-escaped queries).

## L3 — Engineer (9.7/10)

- UI `esc()` covers every DB-content interpolation spot-checked (snippets,
  titles, projects, evidence quotes, error strings); conversation text can
  never become markup.
- 18 pytest tests (10 kept + 8 new `test_server_hardening.py`): hermetic
  ephemeral-port server on an isolated temp DB (live unit never touched) —
  Host/Origin 403 matrix, CORS allow/omit, 400/413/404/501 pins, garbage-limit
  coercion, `_to_int` + regex unit pins. Secret scan clean (only the redactor's
  own patterns + `CHRONICLE_VAULT_DB`).

## L4 — UI Proof (9.6/10)

- Live `:8161`, GET-only, headless Chrome: `vault-1440/768/390.png` — full
  ledger with real data (sync timer ACTIVE, digest, rules), **zero console
  errors** all viewports; 390px stacks cleanly (nav is a horizontal scroll
  strip, accepted pattern), no page-level bleed.

## L5 — Readability (9.6/10)

- Body-handling contract documented at the reader (`_BadBody` + drain note);
  prior `#024` report remains the deep reference (this report covers drift
  since: continuity actions, URL fix, README, + body hardening).

## Files changed

- `server.py` — `_BadBody` + hardened `read_json_body`; `_to_int` + 2 call
  sites; POST/PATCH catch blocks.
- `tests/test_server_hardening.py` — new, 8 tests (hermetic server fixture).

## Deploy note

- Repo commit pushed to `origin` (NullAITech). The live `:8161` process runs
  the installed `/usr/local/bin/zoth-memory-vault` copy — it picks up this
  fix on its next restart (standing unit intentionally not restarted here).


## 7. Post-Marathon Enhancement (Shareable Archive View Links, 2026-12-01)

Locked `9.60 / 10` scorecard above is unchanged. This section records a strictly
additive post-marathon feature; no locked score, verdict, or evidence row was
modified. (No version bump: the workbench ships without a version file; the
header already brands `v2.1`.)

- **Feature**: Shareable Archive View Links — a `Share View` control in the
  workbench header copies a `?view=<panel>` URL; opening it replays the exact
  view via a one-shot `applyViewFromURL()` (allowlist-checked against all 8
  archive views, unknown values ignored) and the boot sequence skips its
  redundant `loadOverview()` when a non-overview view was deep-linked.
  Copy confirmation uses the existing `toast()` with an `execCommand`
  fallback, wired through the file's delegation-style listeners. All DOM writes
  use `value`/`textContent`/`switchView` — `innerHTML` count verified unchanged
  (`42` app.js / `0` index.html, pinned by test).
- **Surfaces**: `copyViewLink` / `applyViewFromURL` in `public/app.js` +
  the header button in `public/index.html` + `tests/test_view_links.py`
  (`6` tests); `README.md` documents the URL contract.
- **Verification**: `24/24` pytest pass; GET-only staging proxy in front of the
  standing `:8161` daemon (never touched; POSTs refused by the probe) proved
  `?view=patterns` end to end (Pattern Radar view active from URL, live
  pattern data rendered); triple-viewport Playwright captures (`390×844`,
  `834×1112`, `1440×900`) inspected — `0` console errors, `overflowPx: 0` on
  all three (page-designed Google Fonts traffic is pre-existing; one
  intermittent mobile font-404 flake reproduced on the pristine file and is
  environmental; the `data:` favicon link closes the deterministic favicon
  404); showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

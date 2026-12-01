# #142 `zoth-relay` — Zoth Relay MCP Agent Bridge (`:8765`, UP)

- **Roster:** `#142` · Tool (CLI/Daemon) · `:8765` · UP ·
  repo `~/NullAITech/zoth-relay` (own git repo, `origin`
  `1nc0gn30/zoth-relay` — pushes reliable)
- **Surface audited:** FastAPI control plane (`zoth_relay/server.py`: bearer
  auth, allowlisted exec/file/dir, MCP bridge, ask/live/guide),
  `public/index.html` workstation, `electron/main.cjs`, live `:8765`
  (read-only GETs + one 413 probe — standing unit never restarted)
- **Baseline:** `8.20 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `138 / 138` green (`python3 -m pytest tests/ -q`; was 131, added 7)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P1 fixed:** no security headers anywhere (`nosniff`, `referrer-policy`,
  framing policy all absent) → fleet baseline now stamped on EVERY response
  (including MCPGuard 401s) via the guard's send wrapper: `nosniff` +
  `no-referrer` globally, `frame-ancestors 'self' http://127.0.0.1:*
  http://localhost:*` on HTML.
- **P0 fixed (rule compliance):** the dashboard carried `X-Frame-Options:
  DENY`, which blanks the `:3000` studio iframe embed — replaced with the
  same loopback `frame-ancestors` allowlist the iframe needs and nothing more.
- **P1 fixed:** `FileWrite.content` was unbounded at the transport layer
  (10 MiB was enforced only after full buffering) → `max_length=11_000_001`
  on the Pydantic model (422 on violation, verified live against hermetic).
- Auth stays hard: bearer per-agent tokens, profile allowlists, rate limits,
  `resolve_inside` sandboxes with re-check after mkdir (symlink races),
  413 oversized reads, audited allow/deny on every op; proxy whitelists
  (`X-Forwarded-*` ignored, Cloudflare headers mark non-local).

## L2 — User (9.6/10)

- Real bridge, live-verified read-only: `/health ok:true`, `/` workstation
  shell, `/v1/status` without token → `unauthorized` (no leak, no 500).

## L3 — Engineer (9.7/10)

- 7 new `test_hardening.py` tests (hermetic `TestClient` + isolated HOME):
  401-everywhere matrix incl. MCP/ask/guide surface, traversal 403s,
  `..` working-dir rejection, header presence on 200/401/HTML/JSON,
  11 MB body → 422, zero inline handlers + delegation presence, no
  wildcard CORS / XFO-setting in source.
- UI: 7 inline `onclick` handlers → one delegated listener (fleet
  uniformity); renderer already `textContent`-based for all outputs.

## L4 — UI Proof (9.6/10)

- Live `:8765`, GET-only, headless Chrome: `relay-1440/768/390.png` —
  workstation shell with live sanitizer demo + agent telemetry renders fully,
  **zero uncaught errors** all viewports; 390 stacks, 768 keeps a healthy
  2-col; no page-level bleed.

## L5 — Readability (9.5/10)

- Header policy rationale documented at the guard (why XFO had to go, what
  replaces it, and that the `:3000` embed is the reason).

## Files changed

- `zoth_relay/server.py` — MCPGuard header baseline; dashboard CSP
  allowlist (XFO removed); `FileWrite.content` 11 MB transport cap.
- `public/index.html` — 7 inline handlers → delegated `data-action` set.
- `tests/test_hardening.py` — new, 7 tests (138 total).

## Deploy note

- The standing `:8765` unit runs the pre-fix image; the file changes take
  effect on its next natural restart (verified live that the old unit still
  answers `{"ok":true}` + `unauthorized` correctly — no behavior broken).


## 7. Post-Marathon Enhancement (`v0.6.0` — Shareable Audit Batch Links, 2026-12-01)

Locked `9.60 / 10` scorecard above is unchanged. This section records a strictly
additive post-marathon feature; no locked score, verdict, or evidence row was
modified.

- **Feature**: Shareable Audit Batch Links — a `COPY BATCH LINK` control in the
  sanitizer panel copies a `?cmds=<batch>` URL (newline-separated commands,
  URL-encoded, capped at 50 lines / 4000 chars); opening it prefills the
  textarea via a one-shot `applyBatchFromURL()` and the page's existing boot
  audit replays the batch end to end through the audited client-side
  sanitizer. Copy confirmation flashes the button with an `execCommand`
  fallback, wired through the existing delegated `data-action` listener — zero
  new `innerHTML` sinks (file count stays at `0`).
- **Surfaces**: `copyBatchLink` / `applyBatchFromURL` in `public/index.html` +
  `tests/test_batch_links.py` (`6` tests); `README.md` protocol table documents
  the URL contract; version advanced `0.5.0` → `0.6.0` across
  `public/index.html` (title/OG/H1/OpenAPI info), `README.md`,
  `scripts/guide_bench.py`, and `zoth_relay/__init__.py`.
- **Verification**: `144/144` pytest pass (the fixed prefill-ordering test pins
  prefill-before-boot-audit); static staging (standing `:8765` untouched)
  proved `?cmds=sudo rm -rf …%0Aecho hello` end to end (textarea prefilled,
  `2 EVALUATED · 1 BLOCKED`, sudo BLOCKED in the JSON report);
  triple-viewport Playwright captures (`390×844`, `834×1112`, `1440×900`)
  inspected — `0` console errors, `0` external requests, `overflowPx: 0` on all
  three (one mobile favicon 404 closed with a `data:` icon link, same as prior
  increments); showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

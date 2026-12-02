# #116 zoth-egregore — 9.7/10 PASS (Host/CORS/body/HEAD hardening)

- slug: `zoth-egregore` · repo: `~/NullAITech/zoth-egregore` (stdlib-only OpenAI-compatible model face)
- audited surface: `egregore/server.py` (`/v1/chat|completions`, `/v1/egregore/*`,
  dashboard + SSE); no live `:8147` occupant (on-demand — all proof on ephemeral `:18099`)
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.7 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `server.py` (560 lines): model-name-as-deliberation-depth contract
  (`zoth-egregore:256` = 256 minds), rate limiting, caching, budget ledger,
  co-prime lens matrix, tool/codex matchers, live dashboard with deliberation
  console + SSE stats, `server_version` product banner.
- Gaps: wildcard `Access-Control-Allow-Origin: *` on every response
  (`application/*`, SSE, OPTIONS with `Allow-Headers: *`); no Host validation;
  no security headers; `int(Content-Length)` unguarded → 500 on garbage;
  unbounded body reads; malformed JSON silently `{}`; `int(n)`/`int(limit)`
  unguarded → 500; unvalidated `agents` int → 500; exception text leaked in
  500s (sync + SSE); no HEAD handler (stock 501 HTML).
- Existing tests: model-name parsing, render_prompt, HTTP round-trips on
  `start_background(port=0)` — which silently meant `:8147` (`or` bug).

## Remediation (P0/P1/P2 → v2)
- P0/P1 HTTP: Host allowlist (loopback + `.zoth`, 403s on GET/POST/OPTIONS);
  loopback-only CORS echo + `Vary` (no wildcard anywhere, incl. SSE +
  preflight); XCTO + Referrer-Policy on every response; kept the product
  `Server: zoth-egregore/0.1.0-beta` but blanked `sys_version` (was leaking
  `Python/3.12.13` — caught by the new test).
- P1 bodies: 1 MiB cap → 413 before reading; malformed/non-dict/empty → 400
  via one `_read_body_or_400` mapper (chat, completions, explicit run);
  `agents` int validated → 400; lenses `n`/seed/`limit` clamped with sane
  defaults (no more 500s); `do_HEAD` wired through the hardened GET path
  (headers only, no body).
- P1 errors: all 500s neutral (`engine error`); dashboard `model`/`stopped_by`
  HTML-escaped.
- P2 testability: `port or cfg.port` → `cfg.port if port is None else port`,
  so `start_background(port=0)` is truly ephemeral now.
- Tests: +2 guard tests (Host 403s, CORS echo/evil + preflight, headers +
  neutral banner; 400/413/health-followup/garbage-enum/agent-validation).
  **17 passed** (server file) — full repo: all green.

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- `/health` 200 with live uptime; evil-Host → 403; malformed JSON → 400;
  2 MiB body → 413 with follow-up health 200; `curl -I` → hardened 200 with
  neutral banner + XCTO + Referrer (previously stock 501 HTML).
- Screenshots inspected: desktop 1440 (deliberation console, lens matrix,
  waves table), tablet 768, mobile 390 (stacked cards, no overflow) — all with
  `--enable-logging=stderr` and **zero console errors/refusals**.
- `npm run test:routes`: **ALL 125 TESTED ROUTES PASSED** (now includes
  `/tools/zoth-egregore`).
- Secret scan: clean. No live `:8147` occupant existed or was touched.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | Real OpenAI-compatible contract; Host/400/413/headers proven live |
| L2 User | 9.7 | Deliberation console + lenses + stats all functional |
| L3 Engineer | 9.8 | 17/17 + full-repo green; secret scan clean; port-0 fixed |
| L4 UI Proof | 9.7 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.6 | Model-name contract documented; neutral errors honest |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors` used instead.

## Post-Marathon Enhancement (deck `v1.1.0` — Shareable Deliberation-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8147` workbench (`public/index.html`).

- **Feature**: `?preset=&mode=` deep-links the deliberation workbench — a
  `⧉ Copy View Link` button next to Convene Pantheon (own `btn-copy-view`
  id, `addEventListener` wiring, Clipboard API with `execCommand` textarea
  fallback) builds the URL from the live preset + mode select; one-shot
  `__egregoreApplyView()` (consume-guarded via
  `window.__egregoreViewConsumed`, runs in `DOMContentLoaded` after the
  default consensus boot) applies only validated values (preset ∈
  `consensus|design|security|motion`, mode ∈ `auto|probe|50|256|1000`)
  through the app's own state (preset chips, prompt text, mode select) plus
  a display-only `updateDeterministicRouting()` refresh. Prefill only —
  never convenes, never dispatches, never touches keys. Pure
  `public/egregore_share.js` UMD module (no DOM at import).
- **Tests**: new `tests/test_egregore_share.mjs` (4 cases, `node --test`)
  pins the allowlisted parser, the build→parse round trip, silent dropping
  of invalid values, and the exact preset/mode lists. Full Python suite
  `63/63` (`PYTHONPATH=src python3 -m pytest tests/ -q -p no:cacheprovider`).
- **Verification**: `4/4` new tests pass; full suite `63/63` green;
  ephemeral static staging on `:18168` (live `:8147` up; plain
  `http.server` since the repo ships no port-flag server; torn down by
  exact PID after) with HTTP 200 on `/index.html` and on
  `?preset=security&mode=256`, which renders the security preset active
  with its prompt, the 256 mode selected, and the Copy control visible;
  settled captures at 1440×900 / 834×1112 / 390×844 show zero overflow,
  zero console errors, zero external requests; all screenshots visually
  inspected; committed as `144530d` and pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

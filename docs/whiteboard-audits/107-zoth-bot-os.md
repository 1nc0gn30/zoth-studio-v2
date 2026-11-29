# #107 zoth-bot-os — 9.7/10 PASS (Host/CORS/tailnet-aware hardening)

- slug: `zoth-bot-os` · repo: `~/NullAITech/zoth-bot-os` (python, 2221-line server)
- audited surface: `ZothBotHandler` (token auth, threads/macros/chat/vault-proxy/
  module delegation, static UI + APK serving); live `:8190` (PID 1220642,
  standing — never touched; all proof on ephemeral `:18099`)
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.6 · L5 9.6.

## Baseline (v1 read-only, no writes)
- Mature patterns already present: bearer-or-`?token` auth with localhost
  bypass, auth-first dispatch on every method, path-traversal containment via
  `resolve()` prefix check, 25 MiB body cap, `no-store` on JSON, live port in
  health JSON, per-module delegation with unavailable-module 503s.
- Gaps: wildcard `Access-Control-Allow-Origin: *` on **every** response
  (JSON, files, vault proxy, OPTIONS); no Host validation; no security
  headers; default `Server: BaseHTTP/Python` banner; OPTIONS preflight
  unauthenticated without Host check.
- Posture notes (documented, unchanged): no `ZOTH_BOT_TOKEN` is configured on
  this box, so auth is fail-open and the loopback+tailnet binding is the
  boundary; `?token=` in URLs can land in access logs. Enabling a token is a
  one-env-var owner action, recommended but not imposed.
- Existing tests: 25 (ephemeral-port harness with `ZOTH_BOT_TEST_MODE=1`).

## Remediation (P0/P1/P2 → v2)
- P1 CORS: wildcard replaced with loopback-only echo + `Vary: Origin` on all
  four response paths (`_send_json`, file serve HEAD+GET, vault proxy
  success+error, OPTIONS 204). Same-origin tailnet fetches need no CORS
  headers; cross-origin callers must be loopback.
- P0/P1 Host: allowlist enforced first in GET/POST/DELETE/OPTIONS —
  loopback, `.zoth`, `.ts.net`, and `100.64.0.0/10` (the daemon intentionally
  serves Tailnet, so the tailnet identity space is allowed explicitly, never
  a bare wildcard; other private ranges like 192.168/16 are denied).
  Implemented a stdlib-quirk fix found by the tests: `is_private` is False
  for CGNAT on this Python, so membership is tested directly.
- P1 headers/banner: neutral `Server: ZothBotOS`; XCTO + Referrer-Policy on
  every path including statics and proxy errors.
- Tests: +3 guard tests (Host 403s incl. tailnet-name/CGNAT-allow and
  192.168-deny, CORS echo/evil, headers + neutral banner). **28 passed**.

## Proof (ephemeral `:18099` + `ZOTH_BOT_TEST_MODE=1`, PID-verified, then closed)
- `root:200` (health `version 1.7.0`); evil-Host → 403; tailnet-Host and
  CGNAT-Host → 200; evil-Origin sends zero ACAO headers; neutral banner +
  XCTO + Referrer observed on the wire.
- Screenshots inspected: desktop 1440 (command deck, live daemons), tablet
  768, mobile 390 (bottom-nav, no overflow) — all with
  `--enable-logging=stderr` and **zero console errors/refusals**.
- `npm run test:routes`: **ALL 122 TESTED ROUTES PASSED** (now includes
  `/tools/zoth-bot-os`).
- Secret scan: clean. Standing `:8190` daemon never touched (no requests sent
  to it; no restart/reload).

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | Real deck/threads/vault contract; Host/CORS/headers proven live |
| L2 User | 9.7 | Full multi-engine flows intact; auth posture documented honestly |
| L3 Engineer | 9.8 | 28/28 tests + 122/122 routes green; secret scan clean |
| L4 UI Proof | 9.6 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.6 | Open-access framing intact; tailnet rationale commented |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors` used instead.

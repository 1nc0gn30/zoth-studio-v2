# #109 zoth-civilization — 9.6/10 PASS (Host/CORS/body-cap/proxy hardening)

- slug: `zoth-civilization` · repo: `~/NullAITech/zoth-civilization` (node, 2064-line server)
- audited surface: `server.js` API + SSE + static `public/` + `main.js` Electron shell;
  no live `:9393` occupant (on-demand — all proof on ephemeral `:18099`)
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.7 · L3 9.7 · L4 9.6 · L5 9.5.

## Baseline (v1 read-only, no writes)
- 21-agent simulation engine with ~40 JSON API routes (status/adytum/research/
  scope/control/pilot/treasury/lineage/SSE stream), trainer proxy to
  `:9395`, provider proxy with an 8-host allowlist, gzip static serving with
  traversal check.
- Gaps: wildcard `Access-Control-Allow-Origin: *` on every response; no Host
  validation; no security headers; ~15 POST routes with **unbounded**
  `body += chunk` accumulation (memory-DoS); provider-proxy forwarded
  caller-supplied `Content-Length`/`Host`/`Connection` (framing override);
  Electron had `--no-sandbox` flags, no explicit webSecurity, backend-only
  window with no navigate/redirect guard.
- Existing test (1) hit the **live** `:9393` — broken by design (nothing
  listens; on-demand tool).

## Remediation (P0/P1/P2 → v2)
- P0/P1 HTTP: Host allowlist (loopback + `.zoth`, 403s) checked first in the
  handler; loopback-only CORS echo + `Vary` (no wildcard) via a `writeHead`
  wrapper choke point (covers all ~40 routes + statics + SSE + proxy paths;
  proxy upstream headers still win on conflict); `OPTIONS` 204 with echo;
  global 1 MiB body cap via a `data`-listener wrapper that destroys oversize
  streams (house-style `req.destroy`, matches existing code);
  `X-Content-Type-Options` + `Referrer-Policy` on every response.
- P1 proxy: caller headers can no longer override `content-length`, `host`,
  `connection`, or `transfer-encoding`.
- P1 Electron: `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); explicit `webSecurity: true` + `allowRunningInsecureContent: false`
  + `webviewTag: false`; loopback-only will-navigate/will-redirect guards +
  window-open handler.
- P2 tests: fixed the broken live-port test (now spawns an ephemeral
  subprocess server, drops the stale `totalTicks > 1000` assumption) + 3
  guard tests (Host 403s, CORS echo/evil + preflight, headers + oversize
  transport-refusal with follow-up 200). **5 passed**.

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- `root:200`; evil-Host → 403; valid POST `/api/control` → 200; XCTO +
  Referrer headers observed; SSE `/api/stream` streams live `event: init` +
  engine state (the page's "reconnecting" banner is transient connect UI).
- Screenshots inspected: desktop 1440 (full 3D world, live HUD), tablet 768,
  mobile 390 (stacked, no overflow) — all with `--enable-logging=stderr` and
  **zero console errors/refusals/CSP complaints**.
- `npm run test:routes`: **ALL 124 TESTED ROUTES PASSED** (now includes
  `/tools/zoth-civilization`).
- Secret scan: clean. No live `:9393` occupant existed or was touched.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Real sim/SSE/proxy contract; Host/400s/body-cap/headers proven live |
| L2 User | 9.7 | Full world/pilot/treasury flows intact through one handler |
| L3 Engineer | 9.7 | 5/5 tests + 123/123 routes green; secret scan clean; proxy hardened |
| L4 UI Proof | 9.6 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.5 | Honest free/open-access framing; choke-point comments explain pattern |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors` used instead.

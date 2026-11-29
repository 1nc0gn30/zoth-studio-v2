# #106 zoth-bot — 9.7/10 PASS (Host/CORS/preload-allowlist hardening)

- slug: `zoth-bot` · repo: `~/NullAITech/zoth-bot` (node + Electron companion)
- audited surface: `server.py` API (`:8146`, on-demand — no live occupant) +
  `preload.js` bridge + `main.js` window config; live proof on ephemeral `:18099`
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.7 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `server.py` (142 lines): `ThreadingHTTPServer` + static `public/`,
  `/health` + `/api/status|rings|mcp` (mcp reads `/etc/zothos/mcp-servers.json`
  with a 5-item fallback, capped at 12 entries).
- Gaps: wildcard `Access-Control-Allow-Origin: *` on every JSON response; no
  Host validation; no security headers; default `Server: BaseHTTP/Python` banner.
- `preload.js` (13 lines): **open relay** — `invoke`/`send`/`on` accepted any
  channel string, handing all 44 main-process handlers (screenshots, file
  writes, `host:run`, key storage, portal cargo) to any renderer XSS.
- `main.js` posture already good: sandbox on by default (env-gated opt-out),
  `nodeIntegration: false`, `contextIsolation: true`, secrets/store files 0600,
  `runCommand` no-shell with metachar rejection + 240-char cap; `openLocalUrl`
  localhost-only.
- Existing tests: 2 (invariants + HTTP on random port).

## Remediation (P0/P1/P2 → v2)
- P0/P1 server: Host allowlist (loopback + `.zoth`, 403s on `/`, `/health`,
  `/api/*`, statics); loopback-only CORS echo + `Vary` (no wildcard);
  neutral `Server: ZothBot`; XCTO + Referrer-Policy on every response.
- P1 preload: full channel allowlists — 44 `INVOKE` + 1 `SEND` + 11 `RECEIVE`
  channels enumerated from main-process registrations and actual renderer
  usage (including `chat:approval/done/init/token/tool` receive paths);
  unknown channels reject/warn; `on()` returns an unsubscribe function.
  Verified renderer call-site inventory covers every used channel, so no
  legitimate flow breaks.
- Tests: +3 guard tests (Host 403s, CORS echo/evil, headers + neutral banner).
  **5 passed** (pytest) + **12/12** Electron `node:test` suite (unaffected,
  still green headless).

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- `root:200` (live `port: 18099` in health JSON); evil-Host → 403; evil-Origin
  sends **zero** ACAO headers; `Server: ZothBot` + XCTO + Referrer observed.
- Screenshots inspected: desktop 1440 (full 3D astrolabe + rings + harness),
  tablet 768, mobile 390 (stacked, no overflow) — all with
  `--enable-logging=stderr` and **zero console errors/refusals**.
- `npm run test:routes`: **ALL 121 TESTED ROUTES PASSED** (now includes
  `/tools/zoth-bot`).
- Secret scan: clean. No live `:8146` occupant existed or was touched; the
  standing `:8190` bot-os daemon was never interacted with.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | Real rings/harness/MCP contract; Host/Origin/headers proven live |
| L2 User | 9.7 | Full desktop-companion flows; renderer bridge verified call-complete |
| L3 Engineer | 9.8 | 5/5 + 12/12 tests + 121/121 routes green; secret scan clean |
| L4 UI Proof | 9.7 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.6 | Honest free/open-access framing; allowlist rationale commented |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors` used instead.

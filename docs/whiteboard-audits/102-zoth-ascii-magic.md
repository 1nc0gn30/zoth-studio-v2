# #102 zoth-ascii-magic — 9.7/10 PASS (v2.8.0 Host/Origin/enum hardening)

- slug: `zoth-ascii-magic` · repo: `~/NullAITech/zoth-ascii-magic`
- version: `2.7.0` → `2.8.0` · health: `/health` on `:8132`
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.7 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `server.py` (198 lines): `SimpleHTTPRequestHandler` on `:8132` (`--host/--port`),
  `/health` + `/api/health` + `/api/status` + `/api/render` (SDF → text/html/svg),
  static `public/` (1843-line page, no API calls — pure showcase).
- Gaps: wildcard `Access-Control-Allow-Origin: *` on every API route; no Host
  validation; `cols=int(...)` unguarded (garbage → 500 with `str(e)` leak);
  no enum validation (engine happened to default); no clamp (50000-col DoS);
  default `Server: BaseHTTP/Python` banner; no XCTO/Referrer-Policy.
- `electron/main.cjs`: `--no-sandbox` + `disable-gpu-sandbox`, no explicit
  webSecurity, `loadURL(backend)` with only a window-open guard (no
  will-navigate/redirect guard).
- Existing suite: 14 tests incl. HTTP round-trips on random ports (extended, not replaced).

## Remediation (P0/P1/P2 → v2)
- P0/P1 HTTP: Host allowlist (loopback + `.zoth`, 403s on `/`, `/health`,
  `/api/*`, statics); loopback-only CORS echo + `Vary: Origin` (no wildcard
  anywhere); `/api/render` enum gates (preset/mode/tube/format → 400),
  `cols` int-parse → 400 + clamp 8–160 (CPU-DoS bound); neutral 500s (engine
  text logged to stderr, never to wire); `X-Content-Type-Options` +
  `Referrer-Policy` on every response; CSP on html-format output
  (`frame-ancestors 'self'`); neutral `Server: ZothAsciiMagic`;
  `daemon_threads=True`.
- P1 Electron: `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); explicit `webSecurity: true` + `allowRunningInsecureContent: false`
  + `webviewTag: false`; loopback-only will-navigate/will-redirect guard
  (externals via `shell.openExternal`).
- P2 docs/version: `2.7.0` → `2.8.0` in server, CLI, page badge, tests.
- Tests: +4 guard tests (`_spawn_guarded_server` on random ports — Host 403s,
  CORS echo/evil, 400 matrix + blank-means-default + clamp 8/160, headers +
  neutral banner + html CSP). **18 passed**.

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- `root:200` + health JSON `version 2.8.0`; evil-Host → 403; bad preset/cols →
  400; `cols=9999` → clamped `cols: 160`; `Server: ZothAsciiMagic` + XCTO +
  Referrer headers observed on the wire.
- Screenshots inspected: desktop 1440 (full SDF stage, v2.8.0 badge), tablet
  768, mobile 390 (stacked, no overflow) — all with `--enable-logging=stderr`
  and **zero console errors/refusals/CSP complaints**.
- `npm run test:routes`: **ALL 119 TESTED ROUTES PASSED** (now includes
  `/tools/zoth-ascii-magic`).
- Standing services untouched: no live `:8132` occupant existed or was
  touched; all proof on ephemeral `:18099`.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | Real SDF/SVG/HTML render contract; Host/Origin/400s/clamp/headers proven live |
| L2 User | 9.7 | Real quantizer/preset flows; honest clamp-vs-error semantics |
| L3 Engineer | 9.8 | 18/18 tests + 119/119 routes green; secret scan clean; README accurate |
| L4 UI Proof | 9.7 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.6 | Honest free/open-access framing; version + probes consistent |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors` used instead.

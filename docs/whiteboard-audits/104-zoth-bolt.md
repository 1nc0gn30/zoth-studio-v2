# #104 zoth-bolt — 9.7/10 PASS (Host/Origin/POST-guard hardening)

- slug: `zoth-bolt` · repo: `~/NullAITech/zoth-bolt` (bolt.diy fork, package `3.0.0`)
- audited surface: `server.py` standalone API server; live `:5173` is the Remix
  vite:dev daemon (PID 2029, standing — never touched; all proof on ephemeral `:18099`)
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.7 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `server.py` (267 lines): `ThreadingHTTPServer` + static `public/`,
  `/health` + `/api/providers|templates|assets` (static catalogs),
  `POST /api/synthesize` (SDF bundle synthesis).
- Gaps: wildcard `Access-Control-Allow-Origin: *` on every response; no Host
  validation; POST read the full body with **no cap**; malformed JSON silently
  became `{}`; unknown template/provider silently fell back to defaults;
  unbounded `prompt`; no Content-Type check (any body accepted); unknown POST
  paths 404'd only by accident of structure; default `Server: BaseHTTP/Python`
  banner; no XCTO/Referrer-Policy; no OPTIONS handler (cross-origin POST from
  the studio iframe would fail preflight); `health.port` hardcoded `5173`.
- Existing tests: 6 pure-function tests (catalogs + synthesize + page guards).

## Remediation (P0/P1/P2 → v2)
- P0/P1 POST: 1 MiB cap refused before reading (413); Content-Type must be
  `application/json` (400); empty/malformed/non-dict bodies → 400;
  template/provider validated against the live catalogs (400, no silent
  fallbacks); prompt must be a 1–4000-char string (400); unknown POST path →
  explicit JSON 404; new `do_OPTIONS` 204 preflight (loopback echo only).
- P0/P1 HTTP: Host allowlist (loopback + `.zoth`, 403s on `/`, `/health`,
  `/api/*`, statics); loopback-only CORS echo + `Vary: Origin` (no wildcard
  anywhere); neutral `Server: ZothBolt`; XCTO + Referrer-Policy on every
  response including statics (via guarded `end_headers`); `health.port` now
  reports the live bound port.
- P2: version strings left untouched (`3.5.0` health vs `3.0.0` package.json —
  conflicting canonicals, flagged not changed per rule).
- Tests: +5 HTTP guard tests on random ports (Host 403s, CORS echo/evil,
  preflight echo/evil, 400 matrix + neutral errors + 404, happy-path + headers
  + neutral banner). **11 passed**.

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- `root:200`; evil-Host → 403; bad template → 400; 2 MiB body → 413 with a
  follow-up healthy response; valid synthesize → 200 with correct template id;
  `Server: ZothBolt` + XCTO + Referrer observed on the wire; health `port`
  re-probed live (`18099`) after restart on the edited code.
- Screenshots inspected: desktop 1440 (full architect studio), tablet 768,
  mobile 390 (stacked, no overflow) — all with `--enable-logging=stderr` and
  **zero console errors/refusals/CSP complaints**.
- `npm run test:routes`: **ALL 120 TESTED ROUTES PASSED** (now includes
  `/tools/zoth-bolt`).
- Secret scan: clean. Standing `:5173` daemon never touched.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | Real synthesize contract; Host/Origin/413/400s/headers proven live |
| L2 User | 9.7 | Real provider/template/asset flows; honest 400-vs-clamp semantics |
| L3 Engineer | 9.8 | 11/11 tests + 120/120 routes green; secret scan clean |
| L4 UI Proof | 9.7 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.6 | Honest free/open-access framing; version conflict flagged, not fudged |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors` used instead.

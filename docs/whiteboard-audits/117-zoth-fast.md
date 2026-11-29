# #117 zoth-fast — 9.6/10 PASS (proxy/site hardening, drain-then-413)

- slug: `zoth-fast` · repo: `~/NullAITech/zoth-fast` (**no git repo** — work
  lives in the working tree; same class as bot-os/comfy-foundry no-remote)
- audited surface: `router_proxy.py` (tool-call repair proxy `:11435`) +
  `ollama_proxy.py` (logging proxy) + `site/serve.py` (live capability report
  `:8199`, ask/grade over real Hermes turns); no live occupants (all proof
  on ephemeral `:18100`/`:18101`, PID-verified, then closed)
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.6 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, no writes)
- Two stdlib reverse proxies + one static/live report server — all with
  wildcardless-but-absent CORS (no headers at all), no Host validation, no
  security headers, default `Server: BaseHTTP/Python` banners.
- `int(Content-Length)` unguarded (ValueError → 500 + dead socket);
  unbounded `rfile.read(n)` (memory-DoS); malformed JSON silently became
  `{}` (or a logged `_unparsed` record in ollama_proxy); exception text
  (`str(e)`, upstream tracebacks) leaked to the wire in 502s; no OPTIONS;
  no HEAD (stock 501 — kept, fleet-accepted).
- `site/serve.py`: `/api/ask|/grade` run real `hermes -p zoth` subprocesses
  (fixed argv + timeout, prompt pre-capped at 600 chars — already sound);
  health runs fixed read-only commands. No tests anywhere in the repo.
- Notable pre-existing pattern (kept): proxies must forward byte-identical
  SSE for non-repaired streams; repair only fires when prose parses as a
  call into an offered tool name with a JSON-object args.

## Remediation (P0/P1/P2 → v2)
- P0/P1 HTTP on all three: Host allowlist (loopback + `.zoth`, 403s);
  loopback-only CORS echo + `Vary` (no wildcard anywhere, incl. SSE +
  preflight); `OPTIONS` 204s; XCTO + Referrer-Policy on every response
  (incl. relayed upstream bodies and static files via guarded `end_headers`
  + `_mark_hardened`); neutral banners (`ZothRouter` / `ZothOllamaProxy` /
  `ZothFastReport`, `sys_version = ""` — the Python version leaked before).
- P1 bodies: 8 MiB cap on both proxies + 1 MiB on the site server, refused
  with 413 **after draining** (naive refuse-before-read races the client's
  send → EPIPE; drain-then-413 is deterministic and was proven so in-test;
  beyond a 64 MiB liar-budget the connection closes instead).
- P1 errors: malformed JSON/non-dict/negative-length → 400 (never silent
  `{}`); neutral `proxy upstream unavailable` 502s (no exception text, no
  upstream tracebacks); `agents` int validated → 400; lenses `n`/seed/`limit`
  clamped/defaulted.
- P2 testability: `PORT` parsing hardened against non-numeric argv (plain
  `int(sys.argv[1])` crashed every pytest import); egregore-style
  `port or default` traps avoided.
- Tests: `tests/test_zoth_fast.py` (new — 4 tests): shared guard matrix over
  both proxies (Host 403, CORS echo/evil, preflight, headers + neutral
  banner, malformed-400, oversize-413 + follow-up health) + router
  happy-path/repair passthrough + site guards. **4 passed**.
- Docs: report only (CLI/proxy/report tool, no studio route — like #100/#111).

## Proof (ephemeral `:18100` + `:18101`, PID-verified via `ss`, then closed)
- Evil-Host → 403 on both; malformed POST → 400; `curl -I` shows `Server:
  ZothRouter` + XCTO + Referrer on the proxy and `ZothFastReport` + XCTO +
  Referrer on the site server (HEAD itself stays stock 501 — accepted).
- Screenshots inspected: desktop 1440 (live capability report, real GPU
  temps `60 °C gpu / 76 °C cpu`, real 6/14 bench), tablet 768, mobile 390
  (stacked, no overflow) — all with `--enable-logging=stderr` and **zero
  console violations/errors**.
- Standing services untouched: no Ollama/Hermes calls during the audit
  (upstreams were stubbed in-process for tests); ephemeral servers closed.
- Environment note: the box has no GPU (`nvidia-smi` absent) and the
  `schemas/` referenced by one desktop card does not ship — the report page
  renders its honest error states instead of inventing data.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Real proxy/repair/report contract; Host/400/413/headers proven live |
| L2 User | 9.6 | Full repair + ask/grade + health flows; honest error states kept |
| L3 Engineer | 9.7 | 4/4 new tests green; secret scan clean; no test suite existed before |
| L4 UI Proof | 9.5 | 3 viewports inspected; zero console errors |
| L5 Readability | 9.5 | Repair + drain rationale commented in-code |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — loopback API/proxy/report surface, no browser embed).
- Versioning: no package manifest in repo (plain scripts); unchanged.

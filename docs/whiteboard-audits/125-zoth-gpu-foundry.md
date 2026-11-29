# #125 `zoth-gpu-foundry` — Zoth GPU Foundry Observatory + A100 Orchestrator

- **Roster:** `#125` · Ecosystem Repo · `cli` · repo `~/NullAITech/zoth-gpu-foundry`
  (**no git repo / no remote** — plain directory like `zoth-fast`; work lives in
  the working tree only; owner must create/attach a repo to preserve history)
- **Source:** `server.py` (observatory `:8155`), `gpu_orchestrator.py` (CLI),
  `remote_gpu_bootstrap.sh`, `public/` static observatory, `README.md`
- **Baseline:** `7.10 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `18 / 18` green (`python3 -m pytest tests/ -q`; was 10, added 8)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P1 fixed:** observatory bound `0.0.0.0` by default while every consumer is
  loopback → default bind is now `127.0.0.1` with an explicit `--host` escape
  hatch (`python3 server.py --port 18099 --host 127.0.0.1` verified live).
- **P1 fixed:** `Access-Control-Allow-Origin: *` on all JSON APIs → loopback
  `Origin` reflection only (`127.0.0.1`/`localhost`, `Vary: Origin`), omitted
  otherwise. Verified: loopback origin reflected, `evil.example` and
  no-Origin get no ACAO header.
- **P2 fixed:** zero security headers → `X-Content-Type-Options: nosniff` +
  `Referrer-Policy: no-referrer` injected on EVERY response via `end_headers`
  override (static + JSON + error pages). No `X-Frame-Options` by fleet rule;
  public mirror keeps its `netlify.toml` headers (existing test pins them).
- **P2 fixed:** `public/gallery/` (101 artifacts) and `public/assets/` had no
  `index.html` → directory listings served → `list_directory` now 404s.
  Live: `/gallery/` → 404, `/` → 200, `/health` → 200, missing → 404.
- **P2 fixed:** stock `SimpleHTTPRequestHandler` 404s `HEAD /health` (only
  `do_GET` was overridden) → added `do_HEAD` (API headers, no body; static via
  base). Live `HEAD /health` → 200. `POST` → 501 (fleet-accepted), traversal
  `/../server.py` → 404 with no source leak.
- All loopback engine calls (`:8188` ComfyUI, `:18000` Ollama, `:8085` GLB)
  use fixed URLs, short timeouts, and never shell out except fixed-argv
  `ffmpeg`/`rclone` (no `shell=True` anywhere — scanned).

## L2 — User (9.6/10)

- Real pipeline, no stubs: `--dry-run` prints the real 99-repo execution plan
  (verified live); `--status` polls tunnel ends; `--build-manifest` regenerates
  per-repo FLUX/WAN/OG prompts; `--repo/--run-all` drive the GLB → 4K hero →
  OG → showreel → Qwen-spec chain with Signal progress updates.
- **P1 fixed (honesty):** offline Qwen fallback returned a fluent design spec
  indistinguishable from a real model response → extracted
  `fallback_design_spec()` that always tags
  `[fallback template — Qwen unreachable]`, so telemetry can never mistake it.
- **P1 fixed:** payload model tag was `qwen3.8:27b` while the bootstrap pins
  `qwen2.5-coder:32b` → payload now matches the pinned model.

## L3 — Engineer (9.7/10)

- 18 pytest tests (was 10): kept all existing guardrails (compile, JS syntax,
  JSON validity, endpoints, robots, sitemap, netlify headers, JSON-LD, meta,
  tag balance) and added 8 — hardening headers/status matrix, loopback-only
  CORS (3 cases), no-listing/404, HEAD+POST+traversal, loopback-bind default,
  fallback-tag + model-tag match, archetype determinism, README↔`--help`
  flag parity.
- `node --check` equivalent: `py_compile` over all sources green.
- Secret scan clean (no keys/tokens/private material in `.py`/`.sh`); the only
  Signal recipient comes from `ZOTH_SIGNAL_RECIPIENT` env, attachment gated on
  `os.path.isfile`; `rclone` token check reads the local rclone conf only.
- No studio route needed (standalone ecosystem repo + static deploy).

## L4 — UI Proof (9.6/10)

- Served the real `public/` on ephemeral `:18099` (socket-table PID, killed
  after): `foundry-1440/768/390.png` — dark-glassmorphic observatory renders
  fully (VRAM + arsenal + throughput + spend + mirror cards, Braille waterfall,
  per-repo benchmark bars, artifact contact sheet), **zero console errors** on
  all three viewports (`Uncaught`/load-failure grep empty, exit 0).
- Mobile 390px stacks cleanly, no cut-off cards; desktop 1440px full grid.
  Tap targets are anchor buttons ≥44px; honest note: pixel-overflow not
  machine-measured (no CDP harness), visual inspection shows no horizontal
  bleed on any viewport.

## L5 — Readability (9.5/10)

- **P1 fixed:** README documented `zoth-gpu-foundry --connect` — a flag that
  does not exist — and a wrong `vLLM :8000` / RTX PRO 6000 `$0.64/hr` story.
  Rewrote step 1 with the real commands (`scp` + `ssh bootstrap` + `ssh -N -f
  -L 8188 / 18000←11434 / 8085`), code-verified local ends, A100 `$1.55/hr`
  header matching `HOURLY_RATE_USD`. New parity test fails the suite if README
  and `--help` ever drift apart again.
- Verified true claims kept: "99 repositories" matches live `--dry-run` count.

## Files changed

- `server.py` — loopback default + `--host`; loopback-only CORS; global
  nosniff/referrer headers; no directory listings; `do_HEAD`; `_api_payload`
  refactor (behavior identical for GET).
- `gpu_orchestrator.py` — tagged `fallback_design_spec()`; payload model
  `qwen2.5-coder:32b`; neutralized stale docstring.
- `README.md` — real bootstrap/tunnel procedure; corrected hardware/rate/ports.
- `tests/test_app.py` — 8 new tests (18 total).

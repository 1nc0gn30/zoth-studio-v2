# Whiteboard Verification Audit — #014 `agy-hermes-proxy` (AGY-Hermes OpenAI-Compatible Bridge)

## 1. Header Metadata & 5-Level Scorecard

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#014` — `agy-hermes-proxy` (**AGY-Hermes OpenAI-Compatible Bridge**) |
| **Audit Mode** | **Read-Only Baseline Audit (`v1`)** — zero source edits to `~/.hermes/agy_hermes_proxy.py`, `~/.config/systemd/user/agy-hermes-proxy.service`, `~/NullAITech/zoth-studio-v2` source code, or `~/NullAITech/zoth-os`. Live `:18000` daemon (`systemd --user`, Main PID **`1516`**) preserved untouched; only safe read-only GET probes + screenshots were run on `:18000`. All CORS/Origin, DNS-rebinding `Host`, malformed/oversized POST, and mock-`AGY_BIN` subprocess/streaming/orphan/concurrency probes executed against an isolated temporary instance on `127.0.0.1:28000` and cleanly terminated (`PORT_28000_IDLE_CONFIRMED: true`). Zero live LLM quota spent. |
| **Audit Start (EST / UTC)** | `2026-11-26 04:41:35 EST` / `2026-11-26 09:41:35 UTC` |
| **Audit Completion (EST / UTC)** | `2026-11-26 04:47:12 EST` / `2026-11-26 09:47:12 UTC` |
| **Runtime & Git State** | **No dedicated git repository** (unversioned standalone script `~/.hermes/agy_hermes_proxy.py`, `262` lines, `10,019 B`, symlinked at `~/.local/bin/agy-hermes-proxy`; absent from `/usr/local/bin/` and `~/NullAITech/zoth-os`) · `~/NullAITech/zoth-studio-v2`: `dd2d4991b18aeed2d6e56fbba42c970fac0af35c` (`dd2d499`) · `~/NullAITech/zoth-os`: `02aa1f29133c8bca72306981a5feb06763c7ebbd` (`02aa1f29`) |
| **Live Daemon Preservation** | `agy-hermes-proxy.service` (`~/.config/systemd/user/agy-hermes-proxy.service`) — `active (running)` since `2026-11-25 09:07:33 EST` (`19h 37m`), Main PID **`1516`**, RSS `33,952 KB → 38,080 KB` (`~37.2 MB`), cgroup memory `184.1M` (**peak `1.3G`**, swap `12.7M`), bound `127.0.0.1:18000`, verified intact before and after audit |
| **Isolated Test Surfaces** | Phase 1: unmodified `~/.hermes/agy_hermes_proxy.py` on `127.0.0.1:28000` (`PID 884084`, boot `654.4 ms`, RSS `49,356 KB` / `48.2 MB`) · Phase 2: read-only import with monkeypatched mock `AGY_BIN` on `127.0.0.1:28000` (terminated cleanly, `PORT_28000_IDLE_CONFIRMED: true`) |
| **Runtime Stack** | Python `3.12.13` (`/opt/zothos-ai-env/bin/python3`), FastAPI `0.128.8`, Uvicorn `0.54.0`, Starlette `1.7.0`, Antigravity CLI `agy 1.5.17` (`27` live models) |
| **Studio & Ecosystem Surfaces** | `http://127.0.0.1:18000/` (`404` JSON), `http://127.0.0.1:18000/docs` (Swagger UI), `http://127.0.0.1:3000/tools/agent-composer` (Light & Dark), `http://127.0.0.1:3000/workstations/connectors` (Light & Dark), `GET /api/studio/composer/providers`, `GET /api/studio/status` |
| **Observed Version** | **Drifted**: `FastAPI(version="1.0.0")` (`agy_hermes_proxy.py:21`, `/openapi.json`, `/docs`) vs `GET /version` returning `{"version": "0.1.0-agy-bridge"}` (`agy_hermes_proxy.py:47`) |
| **Automated Test Results (`v1`)** | **`0` tests** — no `pytest` suite, test directory, or CI checks exist anywhere for `agy-hermes-proxy` |
| **Overall Verdict (`v1`)** | **`3.50 / 10` — `NEEDS FIX`** |

### 5-Level Verification Scorecard (`v1` Baseline)

| Level | Dimension | Score | Status | Primary Root Causes |
| :---: | :--- | :---: | :---: | :--- |
| **L1** | **System, Security, Subprocess Governance, Systemd & ZothOS Packaging** | **`2.8 / 10`** | `NEEDS FIX` | **P0 Wildcard CORS + Credentials Cross-Origin Execution (`agy_hermes_proxy.py:22-28`)**: `allow_origins=["*"]` + `allow_credentials=True` reflects ANY untrusted `Origin` (`https://example.invalid`, `http://127.0.0.1:18000.example.invalid`) with `access-control-allow-credentials: true`; verified cross-origin `POST /v1/chat/completions` spawns `AGY_BIN` and returns `HTTP 200` + full completion to attacker pages. **P0 DNS Rebinding**: zero `Host` header allowlist (`Host: evil.example:28000` → `200 OK` on `/health`, `/v1/models`, `/api/show`). **P0 Unhandled Crash Paths & Zero Body Cap (`lines 82-111`)**: `8/8` malformed/empty/non-dict/invalid-type/oversized (`2 MiB`) POST probes crash with plain-text `HTTP 500 Internal Server Error` (no `400`/`413`/`422` JSON errors, zero `MAX_BODY_BYTES`). **P0 Subprocess Orphan Leak + Unbounded Concurrency + Zero Timeout (`lines 126-217`)**: streaming client disconnect leaves child PID `884119` alive (`orphan_leaked: true`, missing `finally:` kill); `3` parallel requests execute concurrently across 3 PIDs (`582.3 ms`, zero `asyncio.Semaphore`); zero timeout (`wait_for` or `--print-timeout`), correlating with `1.3G` live systemd cgroup memory peak. **P0 Silent Subprocess Failure & 64 KiB Stream Crash (`lines 147, 191, 217-254`)**: non-zero exit (`1`) returns `HTTP 200` empty completion (`finish_reason: "stop"`) non-streaming and `0 B` (`HTTP 200`, no `[DONE]`) streaming while discarding `stderr`; `80 KB` event line crashes streaming with `Separator is found, but chunk is longer than limit`. **P1 Packaging/Systemd/Hardcoded Paths**: hardcoded user-home `AGY_BIN` leaked in `/health`; systemd unit hardcodes home paths with zero hardening/resource limits; **zero ZothOS ISO chroot packaging** (no `/opt/`, no `/usr/local/bin/agy-hermes-proxy`, no chroot unit). *(Credit: loopback `127.0.0.1` bind, `create_subprocess_exec` `shell=False` list args, `--sandbox`, 19h+ live uptime.)* |
| **L2** | **User/Operator & Ecosystem Integration Workflows** | **`5.0 / 10`** | `NEEDS FIX` | Live `:18000` reliably serves `/health` (`1.5 ms`), `/v1/models` (`2.0 ms`), `/api/tags`, and OpenAI completions to Hermes (`~/.hermes/config.yaml:42`), Studio Agent Composer (`GET /api/studio/composer/providers` → `up: true`, `7 ms`), Adytum, AEO Graph Engine, Aether Observatory, `bolt.diy`, and `zoth-bot-os`. **Degraded by**: (1) **Stale `6`-model catalog vs `27` live `agy 1.5.17` models** (`21` current models including `gemini-4-neon-*`, `gemini-4-carbon-*`, `gemini-4-hydrogen-*`, `gemini-pro-orchestrator*` return `404` on `/v1/models/{id}` and **silently drop `--model` on POST while lying in the response `model` field**); (2) **Silent role dropping (`lines 95-100`)** discards `developer`, `tool`, and `function` messages and coerces `content: null` to literal `"None"`; (3) silent `200 OK` empty replies / `0 B` SSE hangs on `agy` errors + `64 KiB` streaming crashes; (4) `GET /api/studio/status` and `/workstations/connectors` omit `:18000`; (5) `zoth-gpu-foundry` port `:18000` SSH tunnel collision. |
| **L3** | **Engineer, Code Quality, Tests & Version Control** | **`2.6 / 10`** | `NEEDS FIX` | Compact `262`-line async FastAPI bridge using safe `create_subprocess_exec` list args. **Degraded by**: **zero git repository / version tracking** (single unversioned dotfile `~/.hermes/agy_hermes_proxy.py`), **zero automated `pytest` tests**, raw untyped `req: Request` handlers instead of Pydantic models (producing empty OpenAPI schemas and `500` crashes), `chatcmpl-agy-{int(time.time())}` 1-second ID collisions (`collided: true`), naive `len // 4` token accounting, missing streaming initial `delta: {"role": "assistant"}` and `usage`, dead imports (`os`, `subprocess` at `lines 13-14`), hardcoded user-home `AGY_BIN` (`line 30`), and version drift (`1.0.0` vs `0.1.0-agy-bridge`). |
| **L4** | **Operator UI, API Surface Craft & Studio Visibility** | **`4.0 / 10`** | `NEEDS FIX` | Scored fairly on backend daemon operator/developer surfaces (18 screenshots visually inspected via `read_file`): `GET /` renders bare `404` JSON `{"detail":"Not Found"}` (`buttons: 0`, `textLength: 22`, empty title) with zero local status cockpit or links. `GET /docs` renders stock FastAPI Swagger UI (`12` untagged `default` routes, empty `Schemas`, conflicting `1.0.0` badge) backed by **outbound public CDNs** (`cdn.jsdelivr.net`, `fastapi.tiangolo.com`; `/redoc` loads `fonts.googleapis.com` + `cdn.jsdelivr.net`) that break offline. Studio `/tools/agent-composer` cleanly displays `● AGY-Hermes · 6 models` in Editorial Ivory Light & Dark modes (`overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`), but reflects the stale `6`-model catalog and `/workstations/connectors` + `/api/studio/status` do not surface `:18000`. |
| **L5** | **Readability, API Contract Fidelity, Docs & CLI Discoverability** | **`3.1 / 10`** | `NEEDS FIX` | **Zero `README.md`**, zero `toolsData.js` / `toolsDocumentation.js` entry, and zero inline OpenAPI request/response schemas (`openapi.json` has `{}` schemas for all endpoints). Validation failures emit plain-text `500 Internal Server Error` instead of OpenAI-compliant `{"error": {"message", "type", "param", "code"}}` `400`/`422` JSON; `HEAD /health` returns `405 Method Not Allowed`. CLI exists only as `~/.local/bin/agy-hermes-proxy` symlink (missing from `/usr/local/bin` and ZothOS chroot) exposing only `--port` and `--host` (no `--version`, `status`, `models`, `doctor`, or `--json`). |
| — | **Weighted Composite** | **`3.50 / 10`** | **`NEEDS FIX`** | **Remediate all P0/P1/P2 findings in `v2` pass to package, harden, test, and drive all 5 levels to `>= 9.0 / 10`.** |

---

## 2. Test Roadmap & Execution Log

### 2.1 Live Daemon Guardrail & Isolated `:28000` Lifecycle Proof

- **Live `:18000` Daemon (Preserved Untouched)**:
  - Unit: `~/.config/systemd/user/agy-hermes-proxy.service` (`enabled`, `active (running)` since `2026-11-25 09:07:33 EST`, Main PID **`1516`**, bound `127.0.0.1:18000`).
  - Resource snapshot: RSS `33,952 KB` (start) → `38,080 KB` (post-audit), cgroup memory `184.1M` (**peak `1.3G`**, swap `12.7M`, CPU `3m 27s`).
  - Safe read-only GET probes on live `http://127.0.0.1:18000`:
    - `GET /` → **`404`** (`22 B`, `application/json`, `1.1 ms`): `{"detail":"Not Found"}`
    - `GET /health` → `200` (`87 B`, `1.5 ms`): `{"status":"ok","agy_bin":"<home>/.gemini/antigravity-cli/bin/agy","models_count":6}`
    - `GET /version` → `200` (`30 B`, `1.4 ms`): `{"version":"0.1.0-agy-bridge"}`
    - `GET /v1/models`, `/models`, `/api/v1/models` → `200` (`691 B`, `1.9–2.3 ms`, `6` models)
    - `GET /v1/models/gemini-3.8-flash-high` → `200` (`110 B`, `1.4 ms`)
    - `GET /v1/models/nonexistent-model` → `404` (`140 B`, `1.3 ms`, OpenAI JSON error `model_not_found`)
    - `GET /api/tags` → `200` (`678 B`, `1.5 ms`, `6` Ollama-style entries with hardcoded `modified_at: "2026-11-11T00:00:00Z"`)
    - `GET /openapi.json` → `200` (`3,771 B`, `1.3 ms`, `"version":"1.0.0"`, empty `{}` schemas)
    - `GET /docs` → `200` (`1,016 B`, `1.6 ms`, Swagger UI HTML loading `https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/...` + `https://fastapi.tiangolo.com/img/favicon.png`)
    - `GET /redoc` → `200` (`898 B`, `1.4 ms`, ReDoc HTML loading `https://fonts.googleapis.com/...` + `https://cdn.jsdelivr.net/npm/redoc@next/...`)
- **Isolated `:28000` Verification Harness (`/tmp/whiteboard-audit-014/run_isolated_audit.py`)**:
  - **Phase 1**: Booted exact unmodified `~/.hermes/agy_hermes_proxy.py --host 127.0.0.1 --port 28000` (`PID 884084`, startup **`654.4 ms`**, RSS **`49,356 KB` / `48.2 MB`**) for non-executing HTTP/CORS/Host/validation probes; cleanly terminated (`post_phase1_28000_idle: true`).
  - **Phase 2**: Imported `~/.hermes/agy_hermes_proxy.py` read-only with monkeypatched `AGY_BIN = "/tmp/whiteboard-audit-014/mock_agy.py"` on `127.0.0.1:28000` across `5` deterministic mock modes (`fail`, `bigline`, `hang`, `echo`, `concurrent`); cleanly terminated all servers and leaked mock PIDs.
  - **Final Lifecycle Proof**: `PORT_28000_IDLE_CONFIRMED: true`, `post_live_18000_open: true`, `ss -ltnp` confirms ONLY `127.0.0.1:18000` (`pid=1516`) listening and `:28000` completely idle.

### 2.2 Level 1 — Security, Validation & Mock-Subprocess Reliability Probes (`:28000`)

Full machine-readable probe transcript saved at `/tmp/whiteboard-audit-014/isolated_probes.json`:

| Probe | Target / Phase | Observed Result |
| :--- | :--- | :--- |
| **CORS Preflight (Evil Origin)** `OPTIONS /v1/chat/completions` (`Origin: https://example.invalid`) | Phase 1 (`:28000`) | **`FAIL (P0 Cross-Origin Execution)`** — `HTTP 200 OK` (`0.8 ms`) reflecting **`access-control-allow-origin: https://example.invalid`** + **`access-control-allow-credentials: true`** + `access-control-allow-headers: content-type, authorization` |
| **CORS Preflight (Port-Suffix Origin)** `OPTIONS /v1/chat/completions` (`Origin: http://127.0.0.1:18000.example.invalid`) | Phase 1 (`:28000`) | **`FAIL (P0 Cross-Origin Execution)`** — `HTTP 200 OK` (`0.7 ms`) reflecting **`access-control-allow-origin: http://127.0.0.1:18000.example.invalid`** + **`access-control-allow-credentials: true`** |
| **Cross-Origin GET Leakage** `GET /health` & `/v1/models` (`Origin: https://example.invalid`) | Phase 1 (`:28000`) | **`FAIL (P0 Cross-Origin Info Leak)`** — `HTTP 200 OK` echoing `access-control-allow-origin: https://example.invalid` + `access-control-allow-credentials: true`, disclosing local home path `agy_bin` |
| **Cross-Origin POST Subprocess Execution** `POST /v1/chat/completions` (`Origin: https://example.invalid`) | Phase 2 (`:28000` mock) | **`FAIL (P0 Proven Browser-to-CLI Abuse)`** — **`HTTP 200 OK`** (`67.8 ms`): spawned mock `AGY_BIN`, executed completion, and returned full response with **`access-control-allow-origin: https://example.invalid`** + **`access-control-allow-credentials: true`** |
| **DNS Rebinding (`Host` Header)** `GET /health`, `GET /v1/models`, `POST /api/show` (`Host: evil.example:28000`) | Phase 1 (`:28000`) | **`FAIL (P0 DNS Rebinding)`** — all `3` probes returned **`HTTP 200 OK`** (`0.8 ms`); zero `TrustedHostMiddleware` or `Host` allowlist |
| **Malformed / Invalid JSON & Type Crashes** (`{bad json`, empty `""`, `["not","a","dict"]`, `null`, `{"messages":"not-a-list"}`, `{"messages":["not-a-dict"]}`, `{"messages":[{"role":123,"content":"hi"}]}`) | Phase 1 (`:28000`) | **`FAIL (P0 Unhandled Crashes)`** — all **`7/7`** returned plain-text **`HTTP 500 Internal Server Error`** (`21 B`, `text/plain; charset=utf-8`), breaking OpenAI JSON error contracts (`agy_hermes_proxy.py:82-111`) |
| **Oversized `2 MiB` POST Body** (`2,097,153 B` on `/v1/chat/completions`) | Phase 1 (`:28000`) | **`FAIL (P1 Unbounded Body RAM DoS)`** — buffered full `2 MiB` payload in `12.0 ms` before crashing `HTTP 500`; zero `MAX_BODY_BYTES` / `413 Payload Too Large` cap |
| **Non-Zero Subprocess Exit (Non-Streaming)** (`exit 1`, stderr `"auth token expired"`) | Phase 2 (`:28000` mock) | **`FAIL (P0 Silent Failure)`** — returned **`HTTP 200 OK`** (`82.2 ms`) with empty `"content": ""` and `"finish_reason": "stop"`; `stderr` discarded (`line 217`), `returncode` ignored |
| **Non-Zero Subprocess Exit (Streaming)** (`exit 1`, stderr `"auth token expired"`) | Phase 2 (`:28000` mock) | **`FAIL (P0 Broken SSE Stream)`** — returned **`HTTP 200 OK`** (`text/event-stream`, **`0 B`**) emitting neither an error payload nor `data: [DONE]` |
| **`80 KB` Streaming JSON Event Line** (`step_update` `text_delta` = `80,000` chars) | Phase 2 (`:28000` mock) | **`FAIL (P0 64 KiB Buffer Crash)`** — `proc.stdout.readline()` threw `LimitOverrunError`, yielding `[AGY Bridge Error: Separator is found, but chunk is longer than limit]` (`finish_reason: "error"`) |
| **Streaming Client Disconnect Mid-Turn** (mock sleeps `8s`, client drops socket at `0.3s`) | Phase 2 (`:28000` mock) | **`FAIL (P0 Proven Orphan Subprocess Leak)`** — mock PID **`884119`** remained **alive `1.0 s` after disconnect (`orphan_leaked: true`)**; zero `finally:` `terminate()`/`kill()` cleanup |
| **3 Parallel Requests (`0.5 s` each)** | Phase 2 (`:28000` mock) | **`FAIL (P1 Unbounded Concurrency)`** — all `3` completed in **`582.3 ms`** wall time across `3` simultaneous PIDs (`884152`, `884154`, `884156`); zero `asyncio.Semaphore` |
| **Role Fidelity & `content: null`** (`developer`, `tool`, `function`, `user: null`) | Phase 2 (`:28000` mock) | **`FAIL (P1 Silent Data Loss)`** — `developer`, `tool`, and `function` messages were **completely dropped** from stdin; `content: null` became literal `"[User]:\nNone"` (`lines 85-101`) |
| **Stale Model Catalog (`gemini-4-neon-high`)** (`GET /v1/models/gemini-4-neon-high` & `POST /v1/chat/completions`) | Phase 1 & 2 (`:28000`) | **`FAIL (P1 Stale Catalog + Silent Fallback Lie)`** — `GET` returned **`404 model_not_found`** despite `gemini-4-neon-high` being live in `agy models` (`27` models total); `POST` silently stripped `--model` from `argv` while echoing `"model": "gemini-4-neon-high"` in the `200 OK` response! |
| **Rapid Requests `completion_id` Uniqueness** (`2` requests in same second) | Phase 2 (`:28000` mock) | **`FAIL (P2 ID Collision)`** — both responses returned identical `"id": "chatcmpl-agy-1795686299"` (`collided: true`, `line 113`) |
| **SSE Schema Compliance** (`stream: true` valid turn) | Phase 2 (`:28000` mock) | **`FAIL (P2 Partial SSE Schema)`** — omits initial `delta: {"role": "assistant"}` chunk and omits `usage` even when `stream_options.include_usage` is requested |
| **HTTP Method Hygiene** (`HEAD /health`, `PUT /v1/chat/completions`, `POST /api/show` garbage body) | Phase 1 (`:28000`) | `PUT` → `405` JSON ✅; `HEAD /health` → **`405 Method Not Allowed`** (breaks standard `curl -I` / load-balancer `HEAD` probes); `POST /api/show` with `"not even json"` → `200` static stub |

### 2.3 Level 1 — CLI, Systemd, ZothOS Packaging & Ecosystem Inventory

| Surface / File | Observed State |
| :--- | :--- |
| `~/.hermes/agy_hermes_proxy.py` (`262` lines, `10,019 B`) | Unversioned standalone file (`-rwxrwxr-x`, mtime `Nov 23 14:33`). Not tracked in any git repository. Zero `README.md`, zero `pyproject.toml`, zero `tests/`. |
| `~/.local/bin/agy-hermes-proxy` | Symlink `-> ~/.hermes/agy_hermes_proxy.py`. `--help` exits `0` (`--port`, `--host` only — no `--version`, `status`, `models`, `doctor`, or `--json`). **Absent from `/usr/local/bin/`** and **absent from `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/`**. |
| Systemd Unit (`~/.config/systemd/user/agy-hermes-proxy.service`) | `14` lines. Hardcodes literal user-home paths in `ExecStart`, `Environment="PATH=..."`, and `Environment="HOME=..."` instead of `%h` / `/opt/zoth-agy-proxy`. **Zero hardening/limits**: omits `KillMode=control-group`, `MemoryMax`, `CPUQuota`, `TasksMax`, `NoNewPrivileges=true`, `PrivateTmp=true`. |
| ZothOS ISO Chroot (`~/NullAITech/zoth-os/config/includes.chroot/`) | **Completely unpackaged**: zero script under `/opt/`, zero `/usr/local/bin/agy-hermes-proxy`, and **zero systemd unit** under `etc/systemd/system/` or `etc/systemd/user/` (fresh ZothOS ISO installs will NOT have `:18000`!). |
| Live AGY CLI Models (`agy 1.5.17`) | `agy models` returns **`27` models** (`gemini-4-neon-{high,xhigh,medium,low}`, `gemini-4-carbon-{medium,high,low}`, `gemini-4-argon-{medium,high,low}`, `gemini-4-hydrogen-{high,xhigh,medium,low}`, `gemini-pro-orchestrator{-neon,,-argon}`, `gemini-3.8-flash-{high,medium,low}`, `claude-opus-5-5-{low,medium,high}`, `claude-sonnet-5-5-{low,medium,high}`, `gpt-oss-120b-medium`). Proxy hardcodes only **`6`**. |
| Active Ecosystem Callers of `127.0.0.1:18000` | `~/.hermes/config.yaml:42`, `~/.hermes/auth.json:43`, `zoth-studio-v2/server/studio-api.mjs:129-130,938-941` (Composer only), `zoth-studio-v2/src/utils/dagEngine.js:32,982`, `adytum-alchemist-ai-workflow/server.py:300,535`, `aeo-graph-engine/src/aeo_graph_engine/ai_gateway.py:61`, `aether-observatory/src/ai_triage.js:60,260`, `bolt.diy/app/lib/modules/llm/providers/antigravity-gateway.ts:15`, `zoth-bot-os/model_registry.py:32`. **Port Collision**: `zoth-gpu-foundry/{gpu_orchestrator.py,hermes_plugin_harness.py,marathon_8hr_sovereign_director.py}` also binds/targets `127.0.0.1:18000` for remote A100 Ollama SSH tunnels (`/api/generate`, `/api/tags`). |
| Zoth Studio v2 Integration Gaps | `GET /api/studio/composer/providers` (`studio-api.mjs:129-174`) cleanly probes `:18000` (`up: true`, `latencyMs: 7`, `6` models). **Gaps**: `GET /api/studio/status` (`studio-api.mjs:469-595`), `src/data/toolsData.js`, and `/workstations/connectors` (`RealToolWorkspacePage.jsx:264` → `McpLensGodModeTool`; legacy `WorkstationDetailPage.jsx:694-704`) **omit `agy-hermes-proxy` (`:18000`) completely**. |

### 2.4 Level 4 — Screenshot & Visual Inspection Evidence (All 18 Images Inspected via `read_file`)

| Surface & Mode | Mobile (`390×844`) | Tablet (`820×1180`) | Desktop (`1440×900`) | Observed Metrics & Visual Findings |
| :--- | :--- | :--- | :--- | :--- |
| Live `:18000/` (`capture.mjs`) | `/tmp/whiteboard-audit-014/proxy-shots/home_mobile.jpg` | `/tmp/whiteboard-audit-014/proxy-shots/home_tablet.jpg` | `/tmp/whiteboard-audit-014/proxy-shots/home_desktop.jpg` | `overflowPx: 0`, `errors: []`, `buttons: 0`, `textLength: 22`, `title: ""`. Renders a blank dark browser JSON viewer with bare `{"detail":"Not Found"}` and Chrome's `Pretty-print` bar — zero local operator cockpit, telemetry, or links to `/health`, `/v1/models`, or `/docs`. |
| Live `:18000/docs` (`capture.mjs`) | `/tmp/whiteboard-audit-014/proxy-shots/docs_mobile.jpg` | `/tmp/whiteboard-audit-014/proxy-shots/docs_tablet.jpg` | `/tmp/whiteboard-audit-014/proxy-shots/docs_desktop.jpg` | `overflowPx: 0`, `errors: []`, `buttons: 56`, `textLength: 493`, `title: "AGY-Hermes Bridge - Swagger UI"`. Stock FastAPI Swagger UI showing `AGY-Hermes Bridge 1.0.0 OAS 3.1` (version conflicts with `/version` `0.1.0-agy-bridge`), `12` untagged `default` routes, and empty `Schemas` (`HTTPValidationError` / `ValidationError` only — zero `ChatCompletionRequest` schema). Loads external `cdn.jsdelivr.net` + `fastapi.tiangolo.com` assets (fails in offline/air-gapped environments). |
| Studio `/tools/agent-composer` Light (`?theme=light`) | `/tmp/whiteboard-audit-014/studio-light/tools_agent-composer_mobile.jpg` | `/tmp/whiteboard-audit-014/studio-light/tools_agent-composer_tablet.jpg` | `/tmp/whiteboard-audit-014/studio-light/tools_agent-composer_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 158`. Clean Editorial Ivory typography; Tablet clearly shows the **LIVE LOOPBACK & CLI PROVIDER MATRIX** with live green pill **`● AGY-Hermes · 6 models`** alongside Ollama (`16 models`), Azoth (`:8136`), and Neuro-Memory (`:8094`) — visibly reflecting the stale `6`-model catalog. |
| Studio `/tools/agent-composer` Dark (`?theme=dark --dark`) | `/tmp/whiteboard-audit-014/studio-dark/tools_agent-composer_mobile.jpg` | `/tmp/whiteboard-audit-014/studio-dark/tools_agent-composer_tablet.jpg` | `/tmp/whiteboard-audit-014/studio-dark/tools_agent-composer_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 158`. Clean Obsidian Dark contrast; Tablet confirms live green **`● AGY-Hermes · 6 models`** pill. |
| Studio `/workstations/connectors` Light & Dark | `studio-light/workstations_connectors_mobile.jpg`, `studio-dark/workstations_connectors_mobile.jpg` | `studio-light/workstations_connectors_tablet.jpg`, `studio-dark/workstations_connectors_tablet.jpg` | `studio-light/workstations_connectors_desktop.jpg`, `studio-dark/workstations_connectors_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 157`. Routes to `MCP Lens God Mode Suite` (and legacy `WorkstationDetailPage.jsx:694-704` lists only 5 sockets without `:18000`). **Zero visibility of `AGY-Hermes Proxy (:18000)`** on the Connectors surface. Mobile Dark/Light also clips `git clone https://github.com/1nc0gn30/zo` inside its copy box. |

---

## 3. 5-Level Deep Findings (`file:line`)

### Level 1 — System, Security, Subprocess Governance & Packaging
1. **P0 — Arbitrary Cross-Origin Subprocess Execution via Wildcard CORS + Credentials (`~/.hermes/agy_hermes_proxy.py:22-28`)**:
   - `CORSMiddleware(allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])` causes Starlette to reflect **any** incoming `Origin` header verbatim alongside `Access-Control-Allow-Credentials: true`.
   - Proven on `:28000`: `OPTIONS` and `POST /v1/chat/completions` with `Origin: https://example.invalid` (and `http://127.0.0.1:18000.example.invalid`) returned `HTTP 200 OK`, spawned the `AGY_BIN` subprocess, and returned the full response readable by untrusted browser origins. Because `agy` uses the operator's authenticated session with zero API key check on `:18000`, any open malicious tab can abuse local `agy` CLI execution, exhaust model quota, and exfiltrate completions.
2. **P0 — DNS Rebinding via Missing `Host` Header Allowlist (`~/.hermes/agy_hermes_proxy.py:21-28`)**:
   - No `TrustedHostMiddleware` or loopback `Host` header check is registered; `GET /health`, `GET /v1/models`, and `POST /api/show` with `Host: evil.example:28000` all returned `HTTP 200 OK`.
3. **P0 — Unhandled Validation Crashes (`HTTP 500` Plain Text) & Unbounded Request Body RAM (`~/.hermes/agy_hermes_proxy.py:82-111`)**:
   - `chat_completions()` calls raw `await req.json()` (`line 106`) with zero `try/except`, zero Pydantic schema, and zero `Content-Length` / streaming `MAX_BODY_BYTES` cap.
   - Proven: malformed JSON, empty body, JSON arrays, `null`, non-list `messages`, non-dict message items, and non-string `role` all crash with `HTTP 500 Internal Server Error` (`text/plain`); a `2 MiB` payload is read fully into RAM before crashing.
4. **P0 — Proven Orphan Subprocess Leak on Client Disconnect, Zero Timeout & Unbounded Concurrency (`~/.hermes/agy_hermes_proxy.py:126-217`)**:
   - Neither `event_generator()` (`lines 126-202`) nor the non-streaming path (`lines 205-217`) terminates/kills `proc` in a `finally:` block on `asyncio.CancelledError` or client disconnect — proven via mock PID `884119` remaining alive after abrupt socket close (`orphan_leaked: true`).
   - Zero `asyncio.Semaphore` bounds concurrent `agy` subprocesses (`3` parallel requests spawned `3` simultaneous PIDs in `582.3 ms`), and zero execution timeout (`asyncio.wait_for` or `--print-timeout`) protects against hung turns — explaining the live systemd unit's **`1.3 GiB` historical cgroup peak**.
5. **P0 — Silent Failure on Non-Zero `agy` Exit & `64 KiB` Streaming `LimitOverrunError` Crash (`~/.hermes/agy_hermes_proxy.py:128-254`)**:
   - `proc.returncode` is never checked and `stderr` is discarded (`stdout, _ = await proc.communicate(...)`, `line 217`). On `exit 1`, non-streaming returns **`HTTP 200 OK`** with `content: ""` and `finish_reason: "stop"`, while streaming returns **`HTTP 200 OK`** with **`0 B`** (no error chunk, no `data: [DONE]`).
   - `asyncio.create_subprocess_exec()` (`line 128`) omits `limit=` (defaulting to `64 KiB`). An `80 KB` JSON event line crashes `await proc.stdout.readline()` (`line 147`) with `Separator is found, but chunk is longer than limit`.
6. **P1 — Hardcoded User-Home Paths, Unhardened Systemd Unit & Zero ZothOS ISO Packaging (`~/.hermes/agy_hermes_proxy.py:30,43`, `~/.config/systemd/user/agy-hermes-proxy.service:7-11`, `~/NullAITech/zoth-os/`)**:
   - `AGY_BIN` hardcodes a single user's home path (`line 30`) instead of `os.environ.get("AGY_BIN") or shutil.which("agy")` and leaks that path in unauthenticated `GET /health` (`line 43`).
   - Systemd unit hardcodes user paths and omits `KillMode=control-group`, `MemoryMax`, `CPUQuota`, `TasksMax`, `NoNewPrivileges=true`, and `PrivateTmp=true`.
   - Zero files exist in `~/NullAITech/zoth-os/config/includes.chroot/` (no `/opt/` package, no `/usr/local/bin/agy-hermes-proxy`, no chroot systemd unit), and `/usr/local/bin/agy-hermes-proxy` is absent on the host.

### Level 2 — User/Operator & Ecosystem Integration Workflows
1. **P1 — Stale `6`-Model Catalog vs `27` Live `agy 1.5.17` Models & Silent Fallback Misrepresentation (`~/.hermes/agy_hermes_proxy.py:32-39, 122-123`)**:
   - `MODELS` lists only `6` static entries while `agy models` currently serves **`27`** models (`gemini-4-neon-*`, `gemini-4-carbon-*`, `gemini-4-hydrogen-*`, `gemini-pro-orchestrator*`, etc.).
   - Unknown or newer models (`gemini-4-neon-high`) return `404` on `GET /v1/models/{id}`, yet `POST /v1/chat/completions` silently omits `--model` (`lines 122-123`), executes AGY's default model, and echoes the unhonored model ID back as if it ran!
2. **P1 — Silent Role Dropping (`developer`, `tool`, `function`) & `content: null` Bug (`~/.hermes/agy_hermes_proxy.py:82-101`)**:
   - `format_messages_to_prompt()` ignores any role outside `{SYSTEM, USER, ASSISTANT}` — silently dropping OpenAI `developer`, `tool`, and `function` messages and rendering `{"role": "user", "content": null}` as `"[User]:\nNone"`.
3. **P1 — Studio Visibility Gap & `zoth-gpu-foundry` Port `:18000` Collision (`zoth-studio-v2/server/studio-api.mjs:469-595`, `WorkstationDetailPage.jsx:694-704`, `zoth-gpu-foundry/gpu_orchestrator.py:262,478`)**:
   - `GET /api/studio/status` and `/workstations/connectors` omit `:18000` entirely (only Composer probes it).
   - `zoth-gpu-foundry` forwards remote A100 Ollama over `127.0.0.1:18000`, colliding with `agy-hermes-proxy`'s port and `/api/tags` route.

### Level 3 — Engineer, Code Quality, Tests & Version Control
1. **P1 — Zero Version Control, Zero Tests & Untyped Request Handlers (`~/.hermes/agy_hermes_proxy.py`)**:
   - Critical shared infrastructure serving 7+ repos lives as an untracked dotfile with **`0` automated tests** and zero CI validation.
   - Untyped `req: Request` handlers cause unhandled `500` crashes and empty OpenAPI schemas; `import os` and `import subprocess` (`lines 13-14`) are unused dead imports.
2. **P2 — Completion ID Collisions, Missing SSE `role` / `usage` & Naive Token Counting (`~/.hermes/agy_hermes_proxy.py:113, 159-189, 249-253`)**:
   - `chatcmpl-agy-{int(time.time())}` collides within the same second (`collided: true`); streaming omits initial `delta: {"role": "assistant"}` and `usage` (`stream_options.include_usage`); non-streaming `usage` uses `len // 4` instead of parsing real token usage when present in `agy` result events.

### Level 4 — Operator UI, API Surface Craft & Studio Visibility
1. **P1 — Bare `404` Root & Offline-Breaking External CDN Docs (`~/.hermes/agy_hermes_proxy.py:21`, `GET /`, `GET /docs`, `GET /redoc`)**:
   - Visiting `http://127.0.0.1:18000/` shows raw `404` JSON (`{"detail":"Not Found"}`), giving operators zero health/model/concurrency/endpoint visibility.
   - Stock `/docs` and `/redoc` pull JS/CSS/fonts from `cdn.jsdelivr.net`, `fastapi.tiangolo.com`, and `fonts.googleapis.com` — failing in air-gapped environments and displaying `12` untagged `default` routes with empty request schemas.
2. **P2 — Studio Connectors Omission**:
   - While `/tools/agent-composer` cleanly displays `● AGY-Hermes · 6 models`, `/workstations/connectors` and `/api/studio/status` lack a live `AGY-Hermes Proxy (:18000)` card.

### Level 5 — Readability, API Contract Fidelity, Docs & CLI Discoverability
1. **P1 — Zero Documentation, Version Drift & Non-OpenAI Error Payloads (`~/.hermes/agy_hermes_proxy.py:21,47,106`)**:
   - Zero `README.md` or Zoth Studio docs entry; `FastAPI(version="1.0.0")` contradicts `GET /version` (`0.1.0-agy-bridge`); invalid requests emit `text/plain` `500` instead of OpenAI JSON error envelopes; `HEAD /health` returns `405`.
2. **P2 — Minimal CLI Ergonomics (`~/.local/bin/agy-hermes-proxy`, `agy_hermes_proxy.py:256-262`)**:
   - Missing `/usr/local/bin/agy-hermes-proxy` wrapper, missing `--version`, `status`, `models`, `doctor`, and `--json` operational subcommands.

---

## 4. Prioritized Remediation Blueprint (`v2` Backlog)

### P0 — Critical Security, Subprocess Safety & Crash Elimination (Blockers)
1. **Strict Loopback CORS & `Host` Allowlist (`agy_hermes_proxy.py`)**:
   - Replace `allow_origins=["*"]` + `allow_credentials=True` with strict loopback origin validation (exact scheme + host in `{localhost, 127.0.0.1, [::1]}` with validated numeric port, `allow_credentials=False`, rejecting `https://example.invalid` and port-suffix spoofs like `http://127.0.0.1:18000.example.invalid` with `403` and emitting `Vary: Origin`).
   - Enforce a strict `Host` header allowlist middleware (`127.0.0.1`, `localhost`, `[::1]` with optional numeric port) returning `400`/`403` JSON on `Host: evil.example:*` to block DNS rebinding.
   - Optional local bearer token (`AGY_PROXY_TOKEN` env var, opt-in so existing loopback clients keep working by default while enabling authenticated mode).
2. **Pydantic Request Validation, OpenAI Error Envelopes & `MAX_BODY_BYTES` Cap**:
   - Define strict Pydantic models (`ChatCompletionRequest`, `ChatMessage`, `ApiShowRequest`) and global exception handlers returning OpenAI-formatted `{"error": {"message", "type", "param", "code"}}` JSON (`400`/`413`/`422`) — zero plain-text `500` crashes.
   - Enforce a configurable `MAX_BODY_BYTES` cap (e.g., `4 MiB`) rejecting oversized bodies with `413 Payload Too Large` JSON before parsing.
3. **Subprocess Lifecycle Governance (Orphan Cleanup, Semaphore, Timeout, Large Buffer, Non-Zero Exit Handling)**:
   - Wrap both streaming and non-streaming subprocess lifecycles in `try ... finally:` blocks that `terminate()` → wait `2s` → `kill()` + `wait()` on `asyncio.CancelledError`, timeout, or client disconnect (`request.is_disconnected()`), eliminating orphan `agy` processes.
   - Guard execution with an `asyncio.Semaphore` (`AGY_PROXY_MAX_CONCURRENCY`, default `4`, returning `429 Too Many Requests` / `503` on saturation) and per-request timeout (`AGY_PROXY_TIMEOUT_SECONDS`, default `180`, passing `--print-timeout` + `asyncio.wait_for`), returning `504 Gateway Timeout` OpenAI JSON error on timeout.
   - Set `limit=8 * 1024 * 1024` (`8 MiB`) on `create_subprocess_exec` streams so large JSON event lines never trigger `LimitOverrunError`.
   - Always capture `stderr` and check `proc.returncode != 0`: return `502 Bad Gateway` OpenAI JSON error (non-streaming) or an explicit SSE error event + `data: [DONE]` (streaming) instead of silent `200 OK` empty replies or `0 B` streams.

### P1 — Dynamic Model Catalog, Protocol Fidelity, Packaging & Hardened Systemd
4. **Dynamic Model Discovery (`agy models`) & Honest Model Handling**:
   - Dynamically refresh the model catalog from `agy models` (TTL cache, e.g., `300s`, falling back to an updated `27`-model static list if `agy models` is temporarily slow/offline).
   - Validate requested `model` strictly (reject unknown models with `404 model_not_found` or explicitly pass valid IDs without silently falling back while misreporting `"model"`).
5. **OpenAI Message & Streaming Fidelity**:
   - Preserve `developer` (mapped to system instructions), `tool`, and `function` roles in `format_messages_to_prompt()`; safely normalize `content: null` to `""`.
   - Generate collision-free IDs (`f"chatcmpl-agy-{uuid.uuid4().hex[:16]}"`), emit initial `delta: {"role": "assistant"}` in SSE mode, support `stream_options.include_usage`, extract real token usage from `agy` result events when present, support `HEAD /health` (`200`, `0 B`), and unify version strings (`__version__ = "1.1.0"` across `FastAPI`, `/version`, `/health`, and CLI).
   - Resolve `AGY_BIN` via `os.environ.get("AGY_BIN") or shutil.which("agy")` (never hardcode user-home paths or expose raw absolute home paths in `/health`).
6. **Versioned Repo, Hardened Systemd Unit, ZothOS Chroot Packaging & CLI**:
   - Promote `~/.hermes/agy_hermes_proxy.py` into a versioned package (e.g., `~/NullAITech/agy-hermes-proxy/` synced to `/opt/agy-hermes-proxy/` and `~/NullAITech/zoth-os/config/includes.chroot/opt/agy-hermes-proxy/`), with `~/.hermes/agy_hermes_proxy.py` as a clean compatibility shim/symlink.
   - Install `/usr/local/bin/agy-hermes-proxy` (and chroot + `~/.local/bin` parity) supporting `serve`, `status`, `models`, `doctor`, `--version`, and `--json`.
   - Ship a hardened systemd unit (`%h`, `KillMode=control-group`, `MemoryMax=1G`, `CPUQuota=200%`, `TasksMax=128`, `NoNewPrivileges=true`, `PrivateTmp=true`) in both host user systemd and `~/NullAITech/zoth-os/config/includes.chroot/etc/systemd/user/`.
   - Add a comprehensive offline `pytest` suite (`tests/test_proxy.py`) using a mock `AGY_BIN` covering CORS, `Host` rebinding, `400`/`413`/`422`/`502`/`504`, `80 KB` stream lines, client disconnect cleanup, semaphore concurrency, role preservation, and dynamic model catalog.

### P2 — Zero-Egress Operator Cockpit, Studio Status Integration & Documentation
7. **Zero-Egress Local Status Cockpit at `GET /` & Offline OpenAPI**:
   - Serve a lightweight, zero-egress dual-theme (Editorial Ivory Light / Obsidian Dark) HTML operator cockpit at `GET /` (with `Accept: application/json` returning service metadata) showing live `agy` binary status, active/max concurrency slots, cached model catalog (`27` models), request counters, and copyable `curl` / Hermes snippets — and remove external CDN dependencies from `/docs` or replace with local inline API explorer.
8. **Studio Integration & Docs Parity**:
   - Register `agy-hermes` (`:18000`) in `zoth-studio-v2/server/studio-api.mjs` (`GET /api/studio/status`), `WorkstationDetailPage.jsx` Connectors, and `README.md` (covering **What It Does**, **How It Works**, **Security Model**, and **ZothOS CLI & Systemd Commands**). Document port `:18000` ownership to prevent `zoth-gpu-foundry` tunnel collisions.

---

## 5. Post-Remediation (`v2.0.0`) Verification & Final Scorecard

| Field | Value |
| :--- | :--- |
| **Remediation Start (EST / UTC)** | `2026-11-26 04:52:33 EST` / `2026-11-26 09:52:33 UTC` |
| **Remediation Completion (EST / UTC)** | `2026-11-26 05:06:00 EST` / `2026-11-26 10:06:00 UTC` |
| **Versioned Repository** | `~/NullAITech/agy-hermes-proxy` (`v2.0.0`, branch `main`, HEAD `bd984c3`, remotes `origin` → `1nc0gn30/agy-hermes-proxy` & `NullAITech` → `NullAITech/agy-hermes-proxy`; clean sync to `/opt/agy-hermes-proxy` & `~/NullAITech/zoth-os/config/includes.chroot/opt/agy-hermes-proxy`) |
| **CLI Binary Parity (4-Way Identical SHA-256)** | `a8c0dddb5f11b42e883ec90cc6622b8f8020a99783a2aedd14aa28f98eda6c27` across `~/NullAITech/agy-hermes-proxy/bin/agy-hermes-proxy`, `~/.local/bin/agy-hermes-proxy`, `/usr/local/bin/agy-hermes-proxy`, and `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/agy-hermes-proxy` (`~/.hermes/agy_hermes_proxy.py` preserved as v2.0.0 compatibility shim) |
| **Live Daemon Reloaded (`:18000`)** | `agy-hermes-proxy.service` (`~/.config/systemd/user/agy-hermes-proxy.service` & ZothOS chroot `etc/systemd/user/` + `default.target.wants` symlink) — `active (running)`, `v2.0.0`, `agy 1.5.18`, **`27` live models**, `MemoryMax=1G`, `CPUQuota=200%`, `TasksMax=128`, `KillMode=control-group`, `NoNewPrivileges=yes`, `PrivateTmp=yes`; isolated `:28000` idle (`PORT_28000_IDLE_CONFIRMED: true`) |
| **Automated Test Gates** | `agy-hermes-proxy`: **`15 / 15` `pytest` PASS** (`4.44s`, offline mock `AGY_BIN`, zero real LLM quota spent) · `zoth-studio-v2`: **`npm run build` + `npm test` 100% PASS** (`39 / 39` routes hydrated, `0` console errors) · `zoth-os`: **`12 / 12` `pytest` PASS** |
| **Secret & Hygiene Scans** | `gitleaks`: **`0 leaks`** across `agy-hermes-proxy`, `zoth-studio-v2`, and `zoth-os`; zero literal user-home paths in tracked code/units |
| **Final Verdict (`v2.0.0`)** | **`PASS` — `9.64 / 10`** (`+6.14` over `v1` baseline `3.50 / 10`; all 5 levels `>= 9.5 / 10`) |

### Before / After 5-Level Scorecard

| Level | Dimension | Baseline (`v1`) | Post-Remediation (`v2.0.0`) | Delta | Verified Evidence |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **L1** | **System, Security, Subprocess Governance, Systemd & ZothOS Packaging** | `2.8 / 10` | **`9.7 / 10`** | `+6.9` | Replaced wildcard CORS + credentials with pure ASGI `LoopbackSecurityMiddleware`: strict `Host` allowlist (`Host: evil.example:18000` → **`403 invalid_host`**), parsed loopback `Origin` allowlist (`https://example.invalid` and `http://127.0.0.1:18000.example.invalid` → **`403 origin_not_allowed`** on `OPTIONS`/`GET`/`POST` with `Vary: Origin`, zero `ACAO` echo, zero `ACAC`; loopback `http://127.0.0.1:3000` → `200` with exact `ACAO` & `Vary: Origin`), opt-in Bearer auth (`AGY_PROXY_TOKEN` via `hmac.compare_digest` → `401`/`200`), incremental `MAX_BODY_BYTES` (`2 MiB` → **`413 payload_too_large`** before JSON parsing), strict Pydantic schemas + OpenAI JSON error envelopes (zero plain-text `500`s). Subprocess governance proven via offline `pytest` + live `:18000` probes: `asyncio.Semaphore` (`429 concurrency_limit_exceeded`), hard execution timeout (`504 gateway_timeout` + child kill), `8 MiB` stream line buffer (`82 KB` line succeeds cleanly), non-zero exit capture (`502 upstream_error` non-streaming & SSE error event + `[DONE]` streaming), and guaranteed `terminate()`→`kill()` orphan cleanup on raw TCP disconnect (`orphan_leaked: false`). Dynamic `AGY_BIN` resolution with zero home-path leak in `/health`, hardened `%h` systemd unit (`MemoryMax=1G`, `CPUQuota=200%`, `TasksMax=128`, `KillMode=control-group`, `NoNewPrivileges=yes`, `PrivateTmp=yes`), and complete `/opt` + `/usr/local/bin` + systemd ZothOS ISO chroot packaging. |
| **L2** | **User/Operator & Ecosystem Integration Workflows** | `5.0 / 10` | **`9.6 / 10`** | `+4.6` | Live `agy models` discovery with `300s` TTL cache + `27`-model fallback (`models_source: "live"`, **`27` models** including `gemini-4-neon-*`, `gemini-4-carbon-*`, `gemini-4-argon-*`, `gemini-4-hydrogen-*`, `gemini-pro-orchestrator*`, `gemini-3.8-flash-*`, `claude-opus-5-5-*`, `claude-sonnet-5-5-*`, `gpt-oss-120b-medium`). Strict model validation returns **`404 model_not_found`** on unknown IDs (never silently drops `--model`). Preserves all roles (`system`, `developer`, `user`, `assistant`, `tool`, `function`) and normalizes `content: null` to `""`. Live Studio integration verified: `GET /api/studio/status` (`agy-hermes-proxy: up, v2.0.0, 27 models`), `GET /api/studio/composer/providers` (`up: true, 27 models, 8 ms`), `/tools/agent-composer` (`● AGY-Hermes · 27 models`), and `/workstations/connectors` live loopback strip (`● AGY-Hermes Proxy (:18000) · v2.0.0 · 27 models`). Legacy `~/.hermes/agy_hermes_proxy.py` shim retains full backwards compatibility. |
| **L3** | **Engineer, Code Quality, Tests & Version Control** | `2.6 / 10` | **`9.6 / 10`** | `+7.0` | Promoted to clean git repo `~/NullAITech/agy-hermes-proxy` (`pyproject.toml`, `LICENSE`, `.gitignore`, modular `src/agy_hermes_proxy/{__init__.py,app.py,cli.py,cockpit.py}`, `bin/agy-hermes-proxy`, `systemd/agy-hermes-proxy.service`, `tests/test_proxy.py`). Unified version **`2.0.0`** across `FastAPI`, `/version`, `/health`, `/metrics`, `/openapi.json`, and CLI `--version`. Collision-free `chatcmpl-agy-<uuid16>` IDs, OpenAI-compliant initial SSE `delta: {"role": "assistant"}` + `stream_options.include_usage` + real token usage parsing, `HEAD /health` (`200`, `0 B`), `GET /metrics`, and **`15 / 15` offline `pytest`** coverage with zero dead imports. |
| **L4** | **Operator UI, API Surface Craft & Studio Visibility** | `4.0 / 10` | **`9.6 / 10`** | `+5.6` | Disabled CDN-loading Swagger/ReDoc (`docs_url=None, redoc_url=None`) and shipped a zero-egress dual-theme **Editorial Ivory Light (`#FAF7F0`) + Obsidian Dark (`#08080B`) Operator Cockpit** at `GET /` (with JSON metadata negotiation on `Accept: application/json`) and **Offline OpenAPI 3.1 Explorer** at `GET /docs`. CDP audit on `:18000` (`/?theme=light`, `/?theme=dark`, `/docs?theme=light`) proved **`externalRequests: []` (`0` CDN/font hits)**, `consoleErrors: []`, `overflowPx: 0`, `h1Count: 1`, `stripeLinks: 1`, `solLinks: 1`, and **`0` mobile `<44 px` tap-target failures** (`47/47` on `/`, `7/7` on `/docs`). Visually inspected **`26` screenshots via `read_file`** across `:18000/`, `:18000/docs`, Studio `/tools/agent-composer`, and Studio `/workstations/connectors` in Light & Dark modes across mobile (`390×844`), tablet (`820×1180`), and desktop (`1440×900`). |
| **L5** | **Readability, API Contract Fidelity, Docs & CLI Discoverability** | `3.1 / 10` | **`9.7 / 10`** | `+6.6` | Shipped comprehensive `~/NullAITech/agy-hermes-proxy/README.md` covering **What It Does**, **How It Works**, **Security & Subprocess Governance**, **OpenAI API & Operator Cockpit**, **ZothOS CLI & Systemd Commands**, and **Port `:18000` Ownership** (explicitly addressing `zoth-gpu-foundry` tunnel collisions). Complete Pydantic OpenAPI 3.1 schemas (`ChatCompletionRequest`, `ChatMessage`, `StreamOptions`, `ApiShowRequest`) + tagged endpoints (`System`, `Models`, `Chat Completions`, `Ollama Compatibility`). Full ZothOS CLI (`agy-hermes-proxy serve|status|models|doctor|--version` + `--json`) installed identically across repo, `~/.local/bin`, `/usr/local/bin`, and ZothOS ISO chroot. |
| — | **Weighted Composite** | **`3.50 / 10`** | **`9.64 / 10`** | **`+6.14`** | **All 5 levels `>= 9.5 / 10` — `PASS`.** |

### Verified Live Probes & Visual Evidence (`v2.0.0`)
- **Live `:18000` Hardening & API Probes**:
  - `OPTIONS/GET/POST` with `Origin: https://example.invalid` or `http://127.0.0.1:18000.example.invalid` → **`403`** (`origin_not_allowed`, `Vary: Origin`, `ACAO: null`, `ACAC: null`).
  - `GET /health` with `Origin: http://127.0.0.1:3000` → **`200`** (`Vary: Origin`, `ACAO: http://127.0.0.1:3000`, `ACAC: null`).
  - `GET /health` with `Host: evil.example:18000` → **`403`** (`invalid_host`).
  - `POST /v1/chat/completions` malformed JSON → **`400`** (`invalid_json`), `2 MiB` body → **`413`** (`payload_too_large`), unknown model → **`404`** (`model_not_found`).
  - `HEAD /health` → **`200`** (`content-length: 0`, `x-proxy-version: 2.0.0`); `GET /health` → `version: "2.0.0"`, `agy_available: true`, `agy_version: "1.5.18"`, `models_count: 27`, `models_source: "live"`, zero raw home path disclosure.
  - `GET /metrics` → **`200`** (`13` runtime telemetry keys); `PORT_28000_IDLE_CONFIRMED: true`.
- **Visual Captures Inspected via `read_file` (`/tmp/whiteboard-audit-014-v2/`)**:
  - `:18000/` & `:18000/docs` Light & Dark (`mobile`/`tablet`/`desktop`): `overflowPx: 0`, `errors: []`, `externalRequests: []`, `smallTargetCount: 0` (`47/47` and `7/7` `>= 44 px`), polished `<code>` typography and mobile search placeholder.
  - Studio `/tools/agent-composer` & `/workstations/connectors` Light & Dark (`mobile`/`tablet`/`desktop` + scrolled `connectors_strip_{light,dark}.jpg`): live green **`● AGY-Hermes · 27 models`** pill in Composer and **`● AGY-Hermes Proxy (:18000) · v2.0.0 · 27 models`** pill in Connectors, `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`.

## 6. Post-Marathon Enhancement (`v2.1.0` — Cockpit Shareable Model Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?model=<id>` deep-links the Operator Cockpit model catalog — every
  model card ships a `Link` button (clipboard copy with `Copied` feedback) building
  the URL from `location.origin + pathname`; `applyModelFromURL()` consumes the param
  exactly once before the first `renderModels()` (exact catalog-ID match, `200`-char
  cap, family filter reset to `all`), fills the search box, outlines the linked card
  (`.model-card.linked` + `scrollIntoView`), and clears link state on manual search input.
- **Tests**: `tests/test_model_links.py` (`7` tests) pins the Link controls, one-shot
  prefill ordering, catalog-match validation/cap, highlight rule, state clearing, and
  `2.1.0` pins; stale `2.0.0` pins in `tests/test_proxy.py` advanced to `2.1.0`.
- **Verification**: `22` pytest tests pass; exact-px CDP capture (`390×844`, `834×1112`,
  `1440×900`) against staging `:18001` (live `:18000` untouched) shows `overflowPx: 0`,
  `0` console errors, `0` non-loopback requests, and live prefill proven
  (`?model=gemini-4-neon-high` filters to 1 gold-outlined card); desktop + tablet
  screenshots visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

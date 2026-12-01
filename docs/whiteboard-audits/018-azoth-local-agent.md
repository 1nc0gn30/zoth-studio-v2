# Whiteboard Verification Audit — #018 `azoth-local-agent` (AZOTH Local Archon Agent)

## 1. Header Metadata & 5-Level Scorecard

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#018` — `azoth-local-agent` (**AZOTH Local Archon Agent**) |
| **Audit Mode** | Baseline (`v1`) read-only 5-level audit. Zero edits to `~/NullAITech/azoth-local-agent`, `~/NullAITech/zoth-os`, or `~/NullAITech/zoth-studio-v2` source code (`git status` clean everywhere except this audit dossier + `INDEX.md`). |
| **Audit Start (EST / UTC)** | `2026-11-26 07:12:53 EST` / `2026-11-26T12:12:53Z` |
| **Audit Completion (EST / UTC)** | `2026-11-26 07:19:30 EST` / `2026-11-26T12:19:30Z` |
| **Repo & Git State** | `~/NullAITech/azoth-local-agent` (`main` @ `40876817182addf93a252682b34b4ccb9db3b1d3`, remote `origin` only: `https://github.com/1nc0gn30/azoth-local-agent.git` — **missing `NullAITech` remote**); `~/NullAITech/zoth-studio-v2` (`main` @ `26bdd90a5112e86259232c839f403dc75f281bd7`); `~/NullAITech/zoth-os` (`main` @ `135455f70441a880fbd75ff4366843f0f2b2da1e`) |
| **Live Daemon Preservation** | `systemctl --user show azoth-local-agent.service` → `ActiveState=active`, `MainPID=1518` on `127.0.0.1:8136` (**untouched throughout audit**). Live Studio `http://127.0.0.1:3000` (`pid=954611`) untouched. |
| **Isolated Test Harness** | Temporary isolated `server.py --host 127.0.0.1 --port 18136` booted with isolated temp `HOME` + offline `OLLAMA_HOST`/`OPENAI_BASE_URL` for non-destructive HTTP/CORS/Host/JSON/body/traversal probes; cleanly terminated → `PORT_18136_IDLE_CONFIRMED`. |
| **Tailscale Exposure Observed** | `tailscale serve status` + `ss -ltnp` confirmed active tailnet proxy: `https://zothos.tailb0828c.ts.net:8136` (`100.106.132.5%tailscale0:8136` & `[fd7a:115c:a1e0::4835:8406]%tailscale0:8136`) → `http://127.0.0.1:8136` (**unauthenticated!**) |
| **Automated Test Baseline** | `~/NullAITech/azoth-local-agent/.venv/bin/pytest -q`: offline suites (`test_mcp.py`, `test_manager.py`, `test_code_runner.py`, `test_duckyscript.py`, `test_grok_intelligence.py`) → **`78 passed`** (`33.16s`); `test_live_routing.py` + `test_browser_real_user.py` + `test_vm_os.py` → **`9 passed, 6 skipped`** (`0.37s`, live E2E skipped by default); `test_browser_hardening.py` (headless via `conftest.py`) → **`7 passed`** (`8.85s`). **Combined: `94 passed, 6 skipped` — but 0 tests for HTTP CORS/Host/CSRF/auth, body limits, path-traversal bypass, MCP non-dict resilience, or offline Archon chat fallback.** |
| **Overall Verdict** | **`NEEDS FIX`** — **`3.62 / 10`** |

### 5-Level Verification Scorecard

| Level | Dimension | Score | Status | Primary Root Causes |
| :---: | :--- | :---: | :---: | :--- |
| **L1** | **System, Runtime, APIs & Security** | **`2.8 / 10`** | `NEEDS FIX` | **Critical unauthenticated RCE surface exposed to both local browsers and the entire Tailscale tailnet (`https://zothos.tailb0828c.ts.net:8136` → `127.0.0.1:8136`)**: `web_ui.py:55-61` sets `allow_origins=["*"]` + `allow_credentials=True` (empirically verified to reflect arbitrary `Origin: https://example.invalid` & `http://127.0.0.1:18136.example.invalid` with `Access-Control-Allow-Credentials: true`), zero `Host` allowlist (`Host: evil.example.invalid` → `200`), zero auth/CSRF on `/api/vm/exec`, `/api/vm/install`, `/api/python/run`, `/ws/terminal`, `/api/ducky/run`, `/api/config/save`, `/api/workspace/file`, and `/api/browser/*`. **Empirically confirmed path-traversal prefix bypass** in `tools/workspace.py:42` (`startswith` instead of `is_relative_to`). Arbitrary absolute-path read/write in `tools/browser.py:1390-1436` (`export_session`/`import_session`) and `tools/duckyscript.py:244,536` (`REPLAY`/`SCREENSHOT`). Unescaped shell command injection in `tools/vm_manager.py:320-329` (`install_package`), unsandboxed host `/bin/bash -c` fallback (`:226-240`), and `chmod 0o777` on workspace (`:29`). Zero SSRF protection in `tools/search.py:104-115` and `tools/browser.py:575-586` (explicitly permits `file://`). Zero `MAX_BODY_BYTES` limit (`2 MB` accepted `200`), zero security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `CSP`), `HEAD /` & `HEAD /health` return `405`, `/robots.txt`, `/sitemap.xml`, `/og-banner.jpg` return `404` on `:8136`, `mcp_server.py:84` crashes (`rc=1`) on non-dict JSON (`[]`/`null`), and `~/.config/systemd/user/azoth-local-agent.service` has hardcoded user home paths and zero hardening directives. |
| **L2** | **User & Agent Orchestration Utility** | **`4.4 / 10`** | `NEEDS FIX` | Live `:8136` provides genuine FastAPI endpoints, 35 registered agent tools, Playwright headed browser control, DuckyScript parser/presets, stateful Python REPL, and xterm.js PTY bridge. However, **offline Archon chat fallback is broken (`web_ui.py:3705,3819`)**: it reads `fallback.get("output", "")` while `agent.py:378,399,421,437` returns key `"reply"`, causing empty replies whenever Ollama is unreachable. Browser cookie export UI (`web_ui.py:2195`) checks `data.success` while `browser.py:1412` returns `data.ok`, always displaying `"Export failed: undefined"`. `public/index.html` (Netlify publish root) is a dead 165-line JSON echo stub (`new Date().toISOString()`). Studio `AzothArchonGodModeTool.jsx` ignores selected engine/mode/concurrency when calling `POST :8136/api/chat` (only sends `{ message }`), invents bogus CLI ports (`8099–8112`, colliding with `sovereign-agent-bridge` on `8102`), falls back to a `setTimeout(..., 400)` canned string, and `:8136`'s default Network Topology tab renders 12 hardcoded fake nodes (`7/12 active`). `azoth-local-agent-tui` is a boilerplate sine-wave Braille demo with zero live `:8136` telemetry. |
| **L3** | **Engineer & Code Quality** | **`3.6 / 10`** | `NEEDS FIX` | Monolithic 4,032-line `web_ui.py` embeds 3,270 lines of inline HTML/CSS/JS with **6 distinct DOM XSS sinks** (unsanitized `marked.parse` into `innerHTML`, remote webpage `<title>` interpolated into `innerHTML` in `renderTabs`, `showToast`, `loadWorkspace`, `_buildToolCardHtml`, `runDuckyScript`). Severe version drift (`0.1.0` in `pyproject.toml`, `1.0.0` in `package.json`, `v2.5` in `agent.py:131`, `3.0.0` in `agent.py:536`/`mcp_server.py:96`/`toolsData.js:88`, `v1.0` in `Dockerfile.guest_os:49`), port drift (`8136` vs `8790` in `web_ui.py:4021`/`azoth-local-agent.desktop:18` vs `8138` in `assets/hero-banner.svg:30,45`), missing `NullAITech` git remote, dead `AzothArchonTool` `setTimeout` mock (`EnclaveToolsSuite.jsx:298-355`), stale chroot artifacts (`zoth-os/.../opt/azoth-local-agent` contains `__pycache__/*.pyc` and `$HOME/NullAITech/...` wrappers that break on `/opt/azoth-local-agent` ISO installs), and **`47 MB` of unreferenced `public/assets/` bloat** (59 `.glb` files, `5.5 MB` `.wav`, two `4.6 MB` `.mp4`s, `1.5 MB` AI-garbled PNG). |
| **L4** | **UI, Visual & Accessibility** | **`3.4 / 10`** | `NEEDS FIX` | All 12 `capture.mjs` shots + 6 CDP passes show `overflowPx: 0`, `consoleErrors: []`, `imgsMissingAlt: 0`, and zero paywalls/blur-locks/DePay. However, **Dual-Theme is broken on BOTH surfaces**: `:8136` declares `<html data-theme="dark">` (`web_ui.py:212`) yet renders blinding white (`rgb(248, 250, 253)`) in both Light & Dark modes (blasting a white iframe inside Studio Dark Mode in `studio-deck-dark.jpg`), while Studio `AzothArchonGodModeTool.jsx` renders a hardcoded jet-black `#06070B` slab inside Editorial Ivory Light Mode (`godmode-deck-light.jpg`) with low-contrast dark `#475467` label ink on `#080A12` (~2.3:1). On `:8136` mobile (`390×844`): **`39 / 39` (100%)** visible interactive targets are `<44 px` (down to `30×22 px`), **`21 / 21` (100%)** form controls are unlabeled, **`0` `<h1>` tags** exist (`h1: 0, h2: 1, h3: 7, h4: 11`), mobile header action bar and bottom tab bar (`Fil`) clip off-screen, and `"Buy Coffee"` / `"Buy Us a Coffee"` is duplicated (`2` links on `:8136`, `2` on Studio). Studio route fails `23 / 75` (`30.7%`) mobile `<44 px` targets, `5 / 5` unlabeled controls, skips `h4`/`h5`, and omits `FAQPage` in JSON-LD. `:8136` omits all OpenGraph/Twitter/description meta tags; `public/og-banner.jpg` is a `1200×624` PNG misnamed `.jpg`. |
| **L5** | **Copy, Honesty & Documentation** | **`3.9 / 10`** | `NEEDS FIX` | `README.md` accurately documents basic CLI/MCP usage and open-access support links, but `toolsDocumentation.js:249-284` fabricates non-existent MCP tool `azoth_dispatch_task` (actual: `azoth_agent_query` + 35 `azoth_*` tools), non-existent CLI `azoth run --task ...` and `azoth doctor`, and links `github.com/NullAITech/azoth-local-agent` (not configured in `git remote -v`). `web_ui.py` mixes 3 brand names (`a-bot`, `aZoth-local`, `AZOTH Local Archon Agent`), hardcodes `"Welcome 1nc0gn30"` and `"Scout Elon on X"`, and hardcodes static `"Chrome Sandboxed Ready"` / `"DOCKER"` badges. `azoth-local-agent.desktop` (repo) invokes broken `/usr/local/bin/azoth desktop` and cites `Port 8790`; `assets/hero-banner.svg` cites wrong `PORT :8138`; `public/index.html` has truncated FAQ/OG copy with literal markdown backticks; `ToolMotionShowcase.jsx` has no `'azoth-local-agent'` override. |
| — | **Weighted Composite** | **`3.62 / 10`** | **`NEEDS FIX`** | **Lock down Tailscale/CORS/Host/CSRF/auth + RCE/traversal/SSRF/XSS surfaces, fix offline Archon chat fallback & `web_ui.py`/`public/index.html` split-brain, add true Light/Dark parity across `:8136` and `AzothArchonGodModeTool.jsx`, reconcile CLI/docs/versions/chroot, and prune `47 MB` dead asset bloat to reach `>= 9.0 / 10`.** |

---

## 2. Test Roadmap & Execution Log

### 2.1 Level 1 — Live Read-Only HTTP Probes (`http://127.0.0.1:8136`, PID `1518` Untouched)

| Endpoint | Method | HTTP Status | Content-Type | Size | Observed Response & Header Findings |
| :--- | :---: | :---: | :--- | :---: | :--- |
| `/health` | `GET` | `200 OK` | `application/json` | `67 B` | `{"status":"healthy","service":"azoth-local-agent","sovereign":true}` — **0 security headers** (`vary: Origin` only). |
| `/api/health` | `GET` | `200 OK` | `application/json` | `67 B` | Identical healthy payload. |
| `/` | `GET` | `200 OK` | `text/html; charset=utf-8` | `163,457 B` | Serves inline `web_ui.py:HTML_TEMPLATE` (not `public/index.html`). **0 security headers, 0 OG/Twitter meta tags.** |
| `/` & `/health` | `HEAD` | **`405 Method Not Allowed`** | `application/json` | `0 B` | FastAPI `@app.get` does not handle `HEAD` — breaks standard health probes & reverse-proxy HEAD checks. |
| `/robots.txt` | `GET` | **`404 Not Found`** | `application/json` | `22 B` | `{"detail":"Not Found"}` — exists in `public/robots.txt`, never served by `web_ui.py`. |
| `/sitemap.xml` | `GET` | **`404 Not Found`** | `application/json` | `22 B` | `{"detail":"Not Found"}` — exists in `public/sitemap.xml`, never served by `web_ui.py`. |
| `/og-banner.jpg` | `GET` | **`404 Not Found`** | `application/json` | `22 B` | `{"detail":"Not Found"}` — exists in `public/og-banner.jpg` (misnamed PNG), never served by `web_ui.py`. |
| `/api/engines` | `GET` | `200 OK` | `application/json` | `3,299 B` | Lists 10 engines; leaks active state dict including `"api_key"` field (`"ollama"` when default, **plaintext key in memory if configured via `/api/engine/set`**!). |
| `/api/modes` | `GET` | `200 OK` | `application/json` | `605 B` | Returns 4 modes (`regular`, `fun`, `think`, `coder`) + active mode. |
| `/api/config` | `GET` | `200 OK` | `application/json` | `482 B` | Returns masked API keys + `.env` paths unauthenticated. |
| `/api/ducky/presets` | `GET` | `200 OK` | `application/json` | `12,446 B` | Returns 9 `.ducky` presets (leaks full host filesystem `path` string per preset!). |
| `/api/workspace` | `GET` | `200 OK` | `application/json` | `634 B` | Lists `sandbox/workspace/` entries (leaks full host filesystem `path`). |
| `/api/memory` | `GET` | `200 OK` | `application/json` | `283 B` | Returns `MEMORY.md` unauthenticated. |
| `/api/nonexistent-audit-probe` | `GET` | `404 Not Found` | `application/json` | `22 B` | Clean FastAPI JSON `404` (`{"detail":"Not Found"}`). ✅ |
| `/static/tailwind.js` | `GET` | `200 OK` | `text/javascript` | `407,077 B` | Bundled offline Tailwind runtime served locally. ✅ |
| `/assets/gpu-hero-4k.png` | `GET` | `200 OK` | `image/png` | `1,469,589 B` | `public/assets/` (`46 MB` of unused assets) mounted publicly at `/assets`. |

### 2.2 Level 1 — Isolated Defensive HTTP Protocol & Security Probes (`127.0.0.1:18136`, Teardown Verified)

Booted isolated `server.py --host 127.0.0.1 --port 18136` (`PID=960009`) with isolated temp `HOME` and offline `OLLAMA_HOST=http://127.0.0.1:1`. No shell, VM, browser, or DuckyScript execution endpoints were invoked. Teardown confirmed `PORT_18136_IDLE_CONFIRMED` and live `:8136` `MainPID=1518` `ActiveState=active`.

| Probe | Request | Observed Status & Headers | Verdict |
| :--- | :--- | :--- | :---: |
| **DNS Rebinding (`Host`)** | `GET /health` with `Host: evil.example.invalid` | **`200 OK`** (`{"status":"healthy",...}`) | **FAIL (P0)** |
| **Arbitrary Cross-Origin `GET`** | `GET /api/config` with `Origin: https://example.invalid` | **`200 OK`**, `Access-Control-Allow-Origin: https://example.invalid`, **`Access-Control-Allow-Credentials: true`** | **FAIL (P0)** |
| **Port-Suffix Origin Bypass** | `GET /api/config` with `Origin: http://127.0.0.1:18136.example.invalid` | **`200 OK`**, `Access-Control-Allow-Origin: http://127.0.0.1:18136.example.invalid`, **`Access-Control-Allow-Credentials: true`** | **FAIL (P0)** |
| **Cross-Origin Preflight (`OPTIONS`)** | `OPTIONS /api/vm/exec` & `/api/python/run` with `Origin: https://example.invalid` | **`200 OK`**, reflects `Origin` + `Allow-Credentials: true` + `Allow-Methods: DELETE, GET, HEAD, OPTIONS, PATCH, POST, PUT, QUERY` | **FAIL (P0)** |
| **Unauthenticated Cross-Origin `POST`** | `POST /api/mode` (`{"mode":"__audit_invalid__"}`, `Origin: https://example.invalid`) | **`200 OK`** (reached route handler & reflected evil `Origin` + `Allow-Credentials: true` — zero CSRF/auth gate!) | **FAIL (P0)** |
| **Malformed / Non-Dict JSON** | `POST /api/chat` with `{broken`, `["a"]`, `null` | `422 Unprocessable Entity` (FastAPI Pydantic validation catches cleanly, no `500` crash) | **PASS** ✅ |
| **Oversized Request Body (`2 MB`)** | `POST /api/mode` with `2,097,163 B` JSON body | **`200 OK`** (accepted unbounded payload in memory; **no `413 Payload Too Large` cap**) | **FAIL (P1)** |
| **Static Mount Traversal** | `GET /static/%2e%2e/server.py`, `/static/..%2fserver.py`, `/assets/%2e%2e/index.html` | `404 Not Found` (Starlette `StaticFiles` blocks traversal) | **PASS** ✅ |
| **Workspace Traversal (`../` & abs)** | `GET /api/workspace/file?path=../../server.py` & `?path=/etc/hostname` | `200 OK` JSON `{"ok":false,"error":"Path '...' is outside the sandbox workspace."}` (note: returns HTTP `200` instead of `400`/`403`) | **PARTIAL** |
| **Workspace Sibling Prefix Bypass** | `GET /api/workspace/file?path=../workspace_sibling_probe/test.txt` | **`200 OK`** `{"ok":false,"error":"File not found: ../workspace_sibling_probe/test.txt"}` — **BYPASSED `startswith()` containment check!** | **FAIL (P0)** |
| **Unknown `/api/*` POST** | `POST /api/does-not-exist` | `404 Not Found` (`{"detail":"Not Found"}`) | **PASS** ✅ |
| **`HEAD /`** | `HEAD /` | **`405 Method Not Allowed`** | **FAIL (P2)** |

### 2.3 Level 1 — CLI, MCP Stdio, Systemd & ZothOS Chroot Parity

| Surface / Command | Observed Result |
| :--- | :--- |
| `azoth --version` / `azoth --version --json` | `rc=0` ✅ — `azoth-local-agent v3.0.0 (Sovereign Archon Orchestrator)` / `{"tool":"azoth-local-agent","version":"3.0.0","port":8136}` |
| `azoth-local-agent --json` / `tools --json` / `modes --json` | `rc=0` ✅ — outputs valid JSON (`35` tools, `4` modes, `10` engines). |
| `azoth-local-agent-tui --json` | `rc=0` — outputs **boilerplate synthetic telemetry** (`"uncommon_web": {"slug": "canvasui-html-effects"}`, `"audio_lufs": -14.0`, fake `benchmark_ms` with `+ 0.42`, **zero live `:8136` calls**). |
| `mcp_server.py` stdio JSON-RPC 2.0 probe | `initialize` (`protocolVersion: "2024-11-05"`), `ping`, `tools/list` (`36` tools: `azoth_agent_query` + 35 `azoth_*`), `unknown/method` (`-32601`), and `{broken json` (`-32700`) succeed — **THEN CRASHES (`rc=1`, `AttributeError` at `mcp_server.py:84`) on non-dict JSON (`[]` or `null`)!** |
| Host wrappers (`/usr/local/bin/` vs `~/.local/bin/`) | `which -a` shows `~/.local/bin/{azoth,azoth-local-agent,azoth-local-agent-tui}` shadowing `/usr/local/bin/*`. `~/.local/bin/azoth` hardcodes literal user home path instead of `$HOME`; `/usr/local/bin/azoth` lacks `desktop`/`tui` handling (so repo `azoth-local-agent.desktop` `Exec=/usr/local/bin/azoth desktop` fails!). |
| `~/.config/systemd/user/azoth-local-agent.service` | Active (`MainPID=1518`), hardcodes literal user home path in `WorkingDirectory`, `ExecStart`, `Environment=HOME=...`, `Environment=PATH=...` (instead of `%h`), and has **zero hardening directives** (`NoNewPrivileges`, `PrivateTmp`, `ProtectSystem`, `MemoryMax`, etc.). |
| `~/NullAITech/zoth-os/config/includes.chroot/` | Contains `/opt/azoth-local-agent/` (with stale `3,704 B` TUI vs `3,807 B` host + committed `__pycache__/*.pyc` bytecode), `/usr/share/applications/azoth-local-agent.desktop` (points to `/usr/local/bin/azoth-local-agent desktop`), and `/usr/local/bin/{azoth,azoth-local-agent}` **hardcoding `$HOME/NullAITech/azoth-local-agent/.venv/bin/python`** — broken on a clean ZothOS ISO user where code resides in `/opt/azoth-local-agent`! No systemd unit exists in chroot `etc/systemd/`. |

### 2.4 Level 3 — Automated Test Baseline (`pytest`)

| Command | Result | Notes |
| :--- | :---: | :--- |
| `./.venv/bin/pytest -q tests/test_mcp.py tests/test_manager.py tests/test_code_runner.py tests/test_duckyscript.py tests/test_grok_intelligence.py` | **`78 passed`** (`33.16s`) | Runs offline cleanly. Note: `test_mcp.py` does not test non-dict JSON (`[]`/`null`), and `test_grok_intelligence.py` does not test offline Archon fallback in `/api/chat`. |
| `./.venv/bin/pytest -q tests/test_live_routing.py tests/test_browser_real_user.py tests/test_vm_os.py` | **`9 passed, 6 skipped`** (`0.37s`) | 6 live CLI/Chromium E2E tests cleanly gated behind `RUN_LIVE_CLI_E2E=1` / `RUN_LIVE_BROWSER_E2E=1`. |
| `./.venv/bin/pytest -q tests/test_browser_hardening.py` | **`7 passed`** (`8.85s`) | Runs headless via `tests/conftest.py` (`BROWSER_HEADLESS=1`). |

### 2.5 Level 4 — Screenshot & Brand Asset Inspection (All 14 Captures + 6 Brand Assets Visually Inspected via `read_file`)

| Surface & Mode | Mobile (`390×844`) | Tablet (`820×1180`) | Desktop (`1440×900`) | Observed Metrics & Visual Inspection Notes |
| :--- | :--- | :--- | :--- | :--- |
| `:8136/` Default/Light (`capture.mjs`) | `/tmp/whiteboard-audit-018/cockpit-light/home_mobile.jpg` | `/tmp/whiteboard-audit-018/cockpit-light/home_tablet.jpg` | `/tmp/whiteboard-audit-018/cockpit-light/home_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 100`, `textLength: 787–949`. **Mobile visual defects**: top pill strip cuts off after `Sovereign Local Archon` (hiding Ducky/Browser/Terminal/Coffee/Solana off-screen), bottom inspector tab bar clips `Fil` (`Files`), **`39/39` (100%) mobile targets `<44 px`** (`Live Browser` & `OS Terminal` shrink to `30×22 px`), **`21/21` unlabeled inputs**, **`0` `<h1>` tags**. Right panel defaults to static fake `NETWORK TOPOLOGY` (`7/12 active`). |
| `:8136/` Dark (`capture.mjs --dark`) | `/tmp/whiteboard-audit-018/cockpit-dark/home_mobile.jpg` | `/tmp/whiteboard-audit-018/cockpit-dark/home_tablet.jpg` | `/tmp/whiteboard-audit-018/cockpit-dark/home_desktop.jpg` | **P0 Theme Defect**: **pixel-identical bright white** (`bodyBg: rgb(248, 250, 253)`) despite `<html data-theme="dark">` (`web_ui.py:212`). Zero dark CSS rules, zero theme switcher. |
| Studio `:3000/tools/azoth-local-agent?theme=light` (`capture.mjs`) | `/tmp/whiteboard-audit-018/studio-light/tools_azoth-local-agent_mobile.jpg` | `/tmp/whiteboard-audit-018/studio-light/tools_azoth-local-agent_tablet.jpg` | `/tmp/whiteboard-audit-018/studio-light/tools_azoth-local-agent_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 114`, `textLength: 5,723–5,836`. Clean Ivory hero, but **2 stacked `git clone` bars** point to non-configured `NullAITech/azoth-local-agent`, `23/75` (`30.7%`) mobile targets `<44 px`, `5/5` unlabeled controls, missing `FAQPage` JSON-LD. |
| Studio `:3000/tools/azoth-local-agent?theme=dark` (`capture.mjs --dark`) | `/tmp/whiteboard-audit-018/studio-dark/tools_azoth-local-agent_mobile.jpg` | `/tmp/whiteboard-audit-018/studio-dark/tools_azoth-local-agent_tablet.jpg` | `/tmp/whiteboard-audit-018/studio-dark/tools_azoth-local-agent_desktop.jpg` | **Visual Clash**: Obsidian hero renders cleanly, then the default `Live Local App (:8136)` iframe blasts a **blinding white Material 3 surface** directly inside Studio Dark Mode (confirmed in `studio-deck-dark.jpg` & tablet shot). |
| Scrolled Live Iframe & God-Mode Deck (`CDP`) | — | — | `/tmp/whiteboard-audit-018/interactive/studio-deck-light.jpg`, `studio-deck-dark.jpg`, `godmode-deck-light.jpg`, `godmode-deck-dark.jpg` | **`godmode-deck-light.jpg` confirms P0 Light Mode defect**: `AzothArchonGodModeTool.jsx` renders a hardcoded jet-black `#06070B` slab inside Editorial Ivory Light Mode; MUI paints the `Sovereign Archon Directive` label in dark slate `rgb(71, 84, 103)` over `#080A12` (~2.3:1 contrast). `Engine: Sovereign Local Archon (Ollama) (: 11434)` shows broken spacing + bogus ports for CLI engines. |
| Brand Assets (`read_file`) | — | — | `public/og-banner.jpg`, `assets/icon.png`, `assets/hero-banner.svg`, `public/assets/gpu-hero-4k.png`, `gpu-pixel-mascot.png`, `gpu-contact-sheet.jpg` | `public/og-banner.jpg` is a **`1200×624` PNG misnamed `.jpg`** (clean gold astrolabe art, `404` on `:8136`). `assets/icon.png` (`512×512` PNG) is a crisp black/gold jackal + `>_` emblem. `assets/hero-banner.svg` hardcodes **wrong `PORT :8138`** (`:30,:45`) and stale `1NC0GN30 • NULLAI` footer (`:54`). `public/assets/gpu-hero-4k.png` (`1.5 MB`) contains AI-garbled text (`oiaipulc`, `2014-2017`) and is unused. |

---

## 3. 5-Level Deep Findings (`file:line`)

### L1 — System, Runtime, APIs & Security
1. **CRITICAL: Unauthenticated Remote Code Execution exposed over Tailscale AND cross-origin browser requests (P0).**
   - `tailscale serve status` proves `https://zothos.tailb0828c.ts.net:8136` proxies directly to `http://127.0.0.1:8136` on `tailscale0:8136` (IPv4 & IPv6).
   - `web_ui.py:55-61` configures `CORSMiddleware(allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])`, which Starlette executes by reflecting ANY arbitrary `Origin` header verbatim with `Access-Control-Allow-Credentials: true` (empirically confirmed for `https://example.invalid` and `http://127.0.0.1:18136.example.invalid`).
   - There is **zero `Host` header allowlist** (`Host: evil.example.invalid` → `200 OK`, enabling DNS rebinding), **zero CSRF/Origin check**, **zero authentication token** on REST or WebSocket (`/ws/terminal`, `tools/terminal_bridge.py:29` accepts any WS upgrade unconditionally without checking `Origin` or auth), exposing:
     - `POST /api/vm/exec` (`web_ui.py:4001-4003`) & `POST /api/vm/install` (`:4006-4008`) — arbitrary OS shell execution & `sudo apt-get` command injection.
     - `POST /api/python/run` (`web_ui.py:3951-3953`) — arbitrary host Python execution with full `os.environ`.
     - `WS /ws/terminal` (`web_ui.py:3976-3978`) — live interactive PTY shell.
     - `POST /api/ducky/run` (`web_ui.py:3633-3635`) — accepts `target="os"`, invoking host `xdotool` / `scrot` (`tools/duckyscript.py:552,602,614`).
     - `POST /api/config/save` (`web_ui.py:3510-3513`) — writes arbitrary keys into `.env` (`engines/manager.py:101-145`) with no key allowlist or newline-injection sanitization.
     - `GET/POST /api/workspace/file` & `/delete` (`web_ui.py:3643-3655`) — arbitrary workspace read/write/delete.
     - `POST /api/browser/*` (`web_ui.py:3536-3625`) — arbitrary Chromium navigation (`file://` allowed), credentialed login, cookie export/import to arbitrary disk paths.
2. **Workspace path-traversal prefix bypass (P0 — empirically verified).** `tools/workspace.py:42` checks `not str(p).startswith(str(WORKSPACE_DIR.resolve()))` instead of `p.is_relative_to(WORKSPACE_DIR.resolve())`. Probing `GET /api/workspace/file?path=../workspace_sibling_probe/test.txt` bypassed the containment check (returned `File not found` rather than `outside the sandbox workspace`). Additionally, `read_file`/`write_file`/`delete_file` return HTTP `200` on permission denial instead of `403`/`400`.
3. **Arbitrary absolute-path file read/write in Browser Session & DuckyScript engines (P0).**
   - `tools/browser.py:1390-1393` (`export_session`) and `:1428-1436` (`import_session`) accept caller-supplied absolute `filepath` via `POST /api/browser/session/{export,import}` (`web_ui.py:3606-3615`) with **zero `is_relative_to(WORKSPACE_DIR)` containment**, allowing arbitrary file overwrite (`target_path.parent.mkdir(parents=True)` + `write_text`) or arbitrary JSON read anywhere on disk.
   - `tools/duckyscript.py:244-246` (`resolve_macro_content`) reads arbitrary absolute paths via `REPLAY`, and `:536-539` (`SCREENSHOT`) writes screenshots to arbitrary absolute paths.
4. **Shell command injection, unsandboxed host execution & `0o777` workspace permissions (P0).**
   - `tools/vm_manager.py:320-329` (`install_package`) interpolates unsanitized `package` straight into `sudo DEBIAN_FRONTEND=noninteractive apt-get install -y {package}` passed to `/bin/bash -c` — direct command injection.
   - `tools/vm_manager.py:226-240` silently falls back to executing `/bin/bash -c` directly on the **host OS** with full `os.environ` and caller-supplied `workdir` whenever Docker/Podman is unavailable.
   - `tools/vm_manager.py:29` sets `os.chmod(WORKSPACE_DIR, 0o777)` (world-writable workspace directory).
   - `tools/workspace.py:55-77` (`run_shell`) executes `subprocess.run(command, shell=True, env={**os.environ, ...})` guarded only by an easily bypassed 8-regex denylist (`:22-31`).
   - `tools/code_runner.py:64-92` spawns host Python subprocesses inheriting full `os.environ` (exposing API keys) with zero `rlimit`/network/filesystem isolation.
   - `engines/manager.py:499-507` launches CLI subagents with `--yolo`, `--dangerously-skip-permissions`, `--always-approve`, and `--skip-trust`.
5. **Zero SSRF protection + explicit `file://` access in Browser & Web Fetch tools (P0).**
   - `tools/browser.py:407,580` explicitly allow `file://` URLs and impose zero private/loopback/link-local/metadata IP blocking (`169.254.169.254`, `127.0.0.1`, `100.64.0.0/10`, RFC1918).
   - `tools/search.py:104-115` (`fetch_page`) passes caller URLs directly to `requests.get(url, timeout=15)` with zero scheme/IP/redirect SSRF validation.
6. **MCP JSON-RPC 2.0 crash on non-dict input (P1 — empirically verified).** `mcp_server.py:84` calls `req.get("id")` without checking `isinstance(req, dict)`. Sending `[]` or `null` throws `AttributeError` and terminates the stdio server with `rc=1`. Also `params` is not validated as `dict` (`:86,113-114`).
7. **Missing HTTP hardening, body cap, `HEAD` support, and static SEO routes on `:8136` (P1).**
   - No `MAX_BODY_BYTES` middleware (`2 MB` body accepted `200 OK`; should return `413`).
   - Zero security response headers (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy`).
   - `GET /api/engines` (`web_ui.py:3494`) returns raw `active_state` including `"api_key"` (exposes configured API key in plaintext if set via `/api/engine/set`!).
   - `HEAD /` and `HEAD /health` return `405 Method Not Allowed`.
   - `GET /robots.txt`, `GET /sitemap.xml`, and `GET /og-banner.jpg` return `404 Not Found` on `:8136`.
8. **Unhardened `systemd` user service & broken ZothOS ISO chroot wrappers (P1).**
   - `~/.config/systemd/user/azoth-local-agent.service` hardcodes literal user home paths instead of `%h` and omits `NoNewPrivileges=yes`, `PrivateTmp=yes`, `ProtectSystem=strict`, `RestrictAddressFamilies=`, `MemoryMax=`, and `ReadWritePaths=`.
   - `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/{azoth,azoth-local-agent}` hardcode `$HOME/NullAITech/azoth-local-agent/.venv/bin/python`, which fails on a clean ZothOS ISO where the app lives in `/opt/azoth-local-agent`. No systemd unit is packaged in chroot `etc/systemd/`.

### L2 — User & Agent Orchestration Utility
1. **Offline Archon chat fallback returns empty string on both `/api/chat` and `/api/chat/stream` (P0).** `agent.py:378,399,421,437` (`synthesize_local_archon_reply`) returns `{"ok": True, "thinking": ..., "reply": ..., "tool_events": ...}`, but `web_ui.py:3705` and `web_ui.py:3819` read `clean_reply = fallback.get("output", "")` — wrong key! Whenever local Ollama (`:11434`) is offline, web chat emits an empty bubble (`(no response)`).
2. **Browser Session Export UI always displays error on success (P1).** `web_ui.py:2195` (`exportBrowserSession`) checks `if (data.success)`, while `tools/browser.py:1412` returns `{"ok": True, ...}` with no `"success"` key — so the UI always displays `Export failed: undefined`.
3. **Split-brain `public/index.html` is a fake JSON echo stub (P0).** `netlify.toml:2` publishes `public/`, where `public/index.html:137-140` merely writes `"[ZOTHOS-ENCLAVE] Executed at " + new Date().toISOString() + "\n" + v` — zero real agent routing, DuckyScript validator, tool schema inspector, or live `:8136` probe.
4. **Studio `AzothArchonGodModeTool.jsx` ignores user selections and uses `setTimeout` fake fallback (P0).**
   - `AzothArchonGodModeTool.jsx:203-207` posts `{ message: taskPrompt }` to `http://127.0.0.1:8136/api/chat` — completely ignoring `selectedAgent`, `selectedMode`, and `concurrency`!
   - `AzothArchonGodModeTool.jsx:29-37` invents fictitious ports (`hermes: 8099`, `agy: 8100`, `codex: 8102`, `grok_cli: 8104`, `claude: 8106`, `sentinel: 8112`) for CLI binaries that have no HTTP ports (and `8102` collides with `sovereign-agent-bridge`).
   - `AzothArchonGodModeTool.jsx:218-235` uses a canned `setTimeout(..., 400)` mock response (`Status: ALL_INVARIANTS_PASSED`) instead of a real offline client-side ReAct planner / DuckyScript linter / tool schema verifier.
5. **Hardcoded fake Network Topology graph & boilerplate TUI (P1).**
   - `web_ui.py:3136,3262-3297` auto-opens the `Topo` tab on load and draws 12 hardcoded static nodes (`7/12 active`) regardless of actual engine/browser/VM status.
   - `/usr/local/bin/azoth-local-agent-tui` (and `~/.local/bin/`, `bin/`, chroot copies) is a synthetic sine-wave Braille script (`canvasui-html-effects`, `-14.0 LUFS`, `elapsed_ms + 0.42`) that never queries `http://127.0.0.1:8136/health` or `/api/engines`.
   - `web_ui.py:1613` (`copyMessageText`): `btn.closest('.message-bubble')` is `null` because the Copy button (`:2696,2788`) is a **sibling** of `.message-bubble`, not a descendant — so **"Copy Response" silently does nothing**!

### L3 — Engineer & Code Quality
1. **Six distinct DOM XSS sinks in `web_ui.py` inline frontend (P0).**
   - `web_ui.py:1510-1546,2730,2761,2816`: `marked.parse(rawText)` is injected directly into `innerHTML` with **zero HTML sanitization (no DOMPurify / sanitizer)** — any HTML/SVG payload in LLM/DeepSearch/X output executes JS in the `:8136` origin.
   - `web_ui.py:1886-1894`: `renderTabs()` interpolates raw `${t.title}` (an untrusted remote website's `<title>`!) into `bar.innerHTML` — direct XSS from any browsed page into the cockpit origin.
   - `web_ui.py:1585`: `showToast()` interpolates raw `${message}` into `toast.innerHTML`.
   - `web_ui.py:2451-2452`: `loadWorkspace()` interpolates raw `${e.name}` into `onclick="openFileModal('${e.name}')"` and `innerHTML`.
   - `web_ui.py:2659-2671`: `_buildToolCardHtml()` interpolates raw `${c.name}`, `${argsPreview}`, `${c.summary}` into `innerHTML`.
   - `web_ui.py:2290,2296,2304`: `runDuckyScript()` interpolates raw `${data.summary}`, `${st}`, `${data.error}` into `out.innerHTML`.
2. **Severe cross-file version, port, remote, and wrapper drift (P1).**
   - **Versions (5 conflicting values)**: `pyproject.toml:7` (`0.1.0`), `package.json:3` (`1.0.0`), `agent.py:131,140` (`v2.5`), `agent.py:536,544,612` + `mcp_server.py:96` + `toolsData.js:88` (`3.0.0`), `docker/Dockerfile.guest_os:49` (`v1.0`).
   - **Ports (3 conflicting values)**: `8136` (canonical `server.py:14`, `toolsData.js:90`, `bin/azoth.js:21`, `electron/main.cjs:17`), `8790` (`web_ui.py:4021`, `azoth-local-agent.desktop:18`), `8138` (`assets/hero-banner.svg:30,45`).
   - **Git remote mismatch**: `git remote -v` only has `origin -> https://github.com/1nc0gn30/azoth-local-agent.git`, whereas `toolsData.js:81,89`, `toolsDocumentation.js:273`, `web_ui.py:1247`, and `public/index.html:145` all point to `https://github.com/NullAITech/azoth-local-agent`.
   - **Wrapper & chroot drift**: `~/.local/bin/azoth` hardcodes literal home path; chroot `opt/azoth-local-agent/` ships stale TUI (`3,704 B` vs `3,807 B`) and committed `__pycache__/*.pyc` bytecode.
3. **`47 MB` of unreferenced `public/assets/` bloat (P1).** `public/assets/` consumes `46 MB` across 77 files — including **59 `.glb` models**, `gpu-showreel-sfx.wav` (`5.5 MB`), `gpu-ad-15s.mp4` (`4.6 MB`), `gpu-showreel-30s.mp4` (`4.6 MB`), and `gpu-hero-4k.png` (`1.5 MB`, garbled AI text) — none referenced by `public/index.html` or `web_ui.py`, bloating Netlify deploys and ISO chroot copies.
4. **Dead legacy Studio mock & missing security tests (P1).** `src/components/tools/EnclaveToolsSuite.jsx:298-355` retains an orphaned `AzothArchonTool` with 3 `setTimeout` stubs and stale `npx @nullaitech/zoth pull azoth-local-agent`. Repo `tests/` lacks coverage for HTTP security headers, CORS/Host/CSRF, body size cap, `resolve_safe_path` prefix bypass, `browser.py`/`duckyscript.py` path containment, `mcp_server.py` non-dict input, and offline `/api/chat` fallback.

### L4 — UI, Visual & Accessibility
1. **Broken Dual-Theme across BOTH `:8136` Cockpit and Studio God-Mode Deck (P0).**
   - `web_ui.py:212` sets `<html lang="en" data-theme="dark">` yet uses hardcoded light-only Tailwind classes (`bg-glight`, `bg-white`, `text-gdark`) with zero dark mode stylesheet or toggle — rendering bright white (`rgb(248, 250, 253)`) in `cockpit-dark/*.jpg` and blasting a white iframe inside Studio Dark Mode (`studio-deck-dark.jpg`).
   - `AzothArchonGodModeTool.jsx:278,287,407,433,466,651` hardcodes jet-black `#06070B` / `#0A0D16` / `#080A12` slabs with zero `useTheme().palette.mode` awareness; in Editorial Ivory Light Mode (`godmode-deck-light.jpg`), the `Sovereign Archon Directive` label renders in dark slate `rgb(71, 84, 103)` on `#080A12` (~2.3:1 contrast).
2. **Mobile (`390×844`) tap-target, clipping & form-accessibility failures on `:8136` (P0/P1).**
   - **`39 / 39` (100%)** visible interactive controls on `:8136` mobile are `<44 px` tall/wide — including `Live Browser` (`30×22 px`), `OS Terminal` (`30×22 px`), `Reset Chat` (`32×32 px`), `Tip SOL` (`32×30 px`), and `Truth Mode` (`108×30 px`).
   - **`21 / 21` (100%)** form controls (`#user-input`, `#command-input`, `#browser-url-input`, `#ducky-editor`, all config/login modal inputs) have no associated `<label for>` or `aria-label`.
   - **`0` `<h1>` tags** on `:8136` (`h1: 0, h2: 1, h3: 7, h4: 11`).
   - Mobile header strip clips after `Sovereign Local Archon` and bottom inspector tab bar clips `Fil` (`cockpit-light/home_mobile.jpg`).
3. **Studio route accessibility, duplicate links & SEO meta gaps (P1).**
   - `:8136` renders **2 duplicate** `"Buy Coffee"` / `"Buy Us a Coffee"` links (header `:703` + footer `:1248`) and Studio `/tools/azoth-local-agent` renders **2 duplicate** Coffee links + `0` Solana links in the hero/deck.
   - Studio mobile (`390×844`) fails `23 / 75` (`30.7%`) tap targets `<44 px`, `5 / 5` unlabeled inputs, and skips `h4`/`h5` (`h1:1, h2:5, h3:3, h4:0, h5:0, h6:2`).
   - `:8136` HTML omits all OpenGraph (`og:*`), Twitter Card (`twitter:*`), and `<meta name="description">` tags. Studio `/tools/azoth-local-agent` JSON-LD `@graph` omits `FAQPage`.
   - `public/og-banner.jpg` is PNG image data (`1200×624`) saved with a `.jpg` extension.
4. **Verified clean invariants:** `overflowPx === 0`, `consoleErrors.length === 0`, `imgsMissingAlt === 0`, `0` paywalls/blur-locks, and `0` DePay links across all 12 `capture.mjs` captures and 6 CDP inspections.

### L5 — Copy, Honesty & Documentation
1. **Fabricated CLI & MCP APIs in `toolsDocumentation.js` (P1).** `src/data/toolsDocumentation.js:249-284` advertises `mcpTool: "azoth_dispatch_task"` (actual: `azoth_agent_query` + 35 `azoth_*` tools), `cliExample: 'azoth run --task ...'` (neither `run` nor `--task` exists in `agent.py`), and `quickstart: 'azoth doctor && azoth run --help'` (`doctor` does not exist).
2. **Legacy persona & brand sprawl in `web_ui.py` (P1).** Mixes `a-bot` (`:2,616,1070`), `aZoth-local` (`:216,633`), and `AZOTH Local Archon Agent` (`:223`); hardcodes `"Welcome 1nc0gn30"` (`:737`) and `"Scout Elon on X"` (`:761`); statically displays `"Chrome Sandboxed Ready"` (`:742`) and `"DOCKER"` (`:1164`) before probing live state.
3. **Broken desktop launcher & inaccurate SVG/HTML metadata (P2).**
   - `azoth-local-agent.desktop:7,18` calls `/usr/local/bin/azoth desktop` (fails; should call `/usr/local/bin/azoth-local-agent desktop`) and labels web UI as `Port 8790`.
   - `assets/hero-banner.svg:30,45,54` prints wrong `PORT :8138` and stale `1NC0GN30 • NULLAI`.
   - `public/index.html:24,32,49,69` has truncated `og:description` containing raw markdown backticks (`` (`127.0.0.1:8136`) ... and… ``) and broken repetitive FAQ text.
   - `ToolMotionShowcase.jsx` lacks an `'azoth-local-agent'` entry in `TOOL_MOTION_OVERRIDES`.

---

## 4. Prioritized Remediation Blueprint (`v2`)

### P0 — Blockers
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P0-1** | **Eliminate unauthenticated RCE & Tailscale/CORS/Host exposure**: (a) Replace wildcard `CORSMiddleware` with strict loopback-only allowlist (`http://127.0.0.1:8136`, `http://localhost:8136`, `http://127.0.0.1:3000`, `http://localhost:3000`), `allow_credentials=False`, explicit `Vary: Origin`; (b) add `Host` allowlist middleware (`127.0.0.1`, `localhost`, `[::1]` + optional explicit `AZOTH_ALLOWED_HOSTS` when bearer auth is enabled); (c) enforce local-origin CSRF + per-boot bearer token (`AZOTH_API_TOKEN`, required for non-loopback/Tailscale requests AND for high-privilege execution routes `/api/vm/*`, `/api/python/*`, `/api/ducky/run`, `/api/config/save`, `/api/workspace/file*`, `/api/browser/*`, and `/ws/terminal` WS Origin+token validation); (d) disable or require auth before exposing `:8136` via `tailscale serve`. | `web_ui.py:54-68`, `tools/terminal_bridge.py:24-31`, Tailscale serve config |
| **P0-2** | **Fix all path traversal, command injection, and SSRF vulnerabilities**: (a) Replace `startswith()` in `tools/workspace.py:42` with `p.is_relative_to(WORKSPACE_DIR.resolve())` and return HTTP `403` on traversal denial; (b) enforce `is_relative_to(WORKSPACE_DIR)` on `browser.py:1390,1428` (`export_session`/`import_session`) and `duckyscript.py:244,536` (`REPLAY`/`SCREENSHOT`); (c) validate package names against `^[a-zA-Z0-9][a-zA-Z0-9._+-]{0,80}$` with `shlex.quote` (or argv array) in `vm_manager.py:312-329`, remove `0o777` (`vm_manager.py:29` → `0o750`), and require explicit opt-in (`AZOTH_ALLOW_HOST_FALLBACK=1`) before falling back to host `/bin/bash`; (d) block `file://`, loopback, link-local (`169.254.0.0/16`), RFC1918, and tailnet (`100.64.0.0/10`) targets in `tools/search.py:104` and `tools/browser.py:407,575`; (e) restrict `POST /api/config/save` to an allowlist of config keys and reject `\r`/`\n`; (f) strip `api_key` from `GET /api/engines` response (`web_ui.py:3494`). | `tools/workspace.py`, `tools/browser.py`, `tools/duckyscript.py`, `tools/vm_manager.py`, `tools/search.py`, `engines/manager.py`, `web_ui.py` |
| **P0-3** | **Eliminate all 6 DOM XSS sinks & fix broken runtime logic**: (a) Sanitize `marked.parse()` output (bundled DOMPurify or strict allowlist DOM sanitizer) and escape all interpolated strings in `renderTabs`, `showToast`, `loadWorkspace`, `_buildToolCardHtml`, and `runDuckyScript` (use `textContent` / `escapeHtml`); (b) fix `web_ui.py:3705,3819` (`fallback.get("reply") or fallback.get("output", "")`) so offline Archon chat works; (c) fix `web_ui.py:2195` (`data.ok || data.success`) and `web_ui.py:1613` (`Copy Response` selector); (d) replace fake `public/index.html` JSON echo stub with a real client-side Archon Workbench + live `:8136` connector. | `web_ui.py`, `public/index.html` |
| **P0-4** | **True Editorial Ivory Light + Obsidian Dark parity across BOTH `:8136` and Studio `AzothArchonGodModeTool.jsx`**: (a) Implement real CSS custom-property Light + Dark themes + toggle (`?theme=light|dark` query support so Studio iframe matches Studio theme!) in `web_ui.py`; (b) refactor `AzothArchonGodModeTool.jsx` with `useTheme().palette.mode` tokens (zero black slabs in Light Mode, `>= 4.5:1` contrast), wire selected engine/mode into `:8136` API calls (`/api/engine/set` + `/api/mode` + `/api/chat` or unified payload), remove fake `8099–8112` CLI ports and `setTimeout` mock, and build a genuine offline client-side ReAct planner + DuckyScript validator. | `web_ui.py`, `src/components/tools/AzothArchonGodModeTool.jsx` |

### P1 — Must Fix for `>= 9.0 / 10`
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P1-1** | **HTTP & MCP protocol resilience**: Add `MAX_BODY_BYTES` middleware (`1 MiB` → `413`), add security headers (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `CSP`), support `HEAD` on `/` & `/health`, serve `/robots.txt`, `/sitemap.xml`, and real JPEG `/og-banner.jpg` on `:8136`, and guard `isinstance(req, dict)` + `isinstance(params, dict)` in `mcp_server.py:84-86` (return JSON-RPC `-32600 Invalid Request` without crashing). | `web_ui.py`, `mcp_server.py`, `public/og-banner.jpg` |
| **P1-2** | **Harden systemd unit, CLI/TUI parity & ZothOS ISO chroot**: Replace hardcoded home paths in `~/.config/systemd/user/azoth-local-agent.service` with `%h` + hardening directives; unify `/usr/local/bin/{azoth,azoth-local-agent}` & `~/.local/bin/*` and chroot wrappers so they resolve `/opt/azoth-local-agent` OR `$HOME/NullAITech/azoth-local-agent`; upgrade `azoth-local-agent-tui` to fetch live `:8136` `/health` + `/api/engines` + `/api/modes` telemetry; clean `__pycache__/*.pyc` from chroot and add `azoth-local-agent.service` to chroot systemd. | `~/.config/systemd/user/azoth-local-agent.service`, `bin/`, `/usr/local/bin/`, `~/.local/bin/`, `~/NullAITech/zoth-os/config/includes.chroot/` |
| **P1-3** | **Fix WCAG accessibility, heading hierarchy, mobile `>= 44 px` tap targets & SEO/AEO**: Add semantic `<h1>` and full `og:*`/`twitter:*`/`description` meta tags to `:8136`; label 100% of form controls (`21/21` on `:8136`, `5/5` on Studio); enforce `>= 44 px` mobile touch targets and non-clipping mobile header/tabs; deduplicate `"Buy Us a Coffee"` links (single clean Coffee + Solana pair); add `FAQPage` to Studio `/tools/azoth-local-agent` JSON-LD `@graph`. | `web_ui.py`, `src/config/site.js`, `src/components/tools/AzothArchonGodModeTool.jsx` |
| **P1-4** | **Reconcile docs, versions, ports, remotes & retire dead code/bloat**: Align version to `3.1.0` across `pyproject.toml`, `package.json`, `agent.py`, `mcp_server.py`, `toolsData.js`; fix stale ports (`8790` → `8136`, `8138` → `8136`); fix `toolsDocumentation.js:249-284` to cite real MCP `azoth_agent_query` + real CLI `azoth -q` / `azoth status` / `azoth modes`; fix `git` URLs or add `NullAITech` remote; retire dead `AzothArchonTool` in `EnclaveToolsSuite.jsx:298-355`; prune unused `47 MB` `public/assets/` bloat; replace fake Network Topology status with live `/api/engines` + `/api/vm/status` polling. | `pyproject.toml`, `package.json`, `agent.py`, `azoth-local-agent.desktop`, `assets/hero-banner.svg`, `public/assets/`, `src/data/toolsDocumentation.js`, `src/components/tools/EnclaveToolsSuite.jsx` |
| **P1-5** | **Expand automated security & regression tests**: Add `tests/test_security_http.py` covering Host rebinding, CORS reflection/credentials, CSRF/token gating, `413` body limit, security headers, `HEAD`, `resolve_safe_path` sibling-prefix bypass, `browser.py`/`duckyscript.py` path containment, `vm_manager.py` package validation, SSRF blocking, offline `/api/chat` fallback non-empty reply, and `mcp_server.py` non-dict JSON resilience. | `tests/test_security_http.py` (new), `tests/test_mcp.py` |

### P2 — Polish
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P2-1** | Add dedicated `'azoth-local-agent'` entry in `TOOL_MOTION_OVERRIDES` (`ToolMotionShowcase.jsx`) and re-encode `public/og-banner.jpg` as actual JPEG (`1200×630`). | `src/components/tools/ToolMotionShowcase.jsx`, `public/og-banner.jpg` |
| **P2-2** | Unify cockpit copy around **AZOTH Local Archon Agent** (remove legacy `a-bot`, hardcoded `"Welcome 1nc0gn30"`, and `"Scout Elon on X"` chip). | `web_ui.py` |

---

## 5. AGY Perspective

**Feedback.** Auditing `azoth-local-agent` (`#018`) surfaced the highest-severity live security posture found so far in the whiteboard series:
1. **A live unauthenticated RCE surface on both localhost and Tailscale.** Because `tailscale serve` forwards `https://zothos.tailb0828c.ts.net:8136` to `127.0.0.1:8136`, and `web_ui.py` combines `allow_origins=["*"]` + `allow_credentials=True` + zero `Host` allowlist + zero auth/CSRF + unauthenticated `/api/vm/exec`, `/api/vm/install`, `/api/python/run`, and `/ws/terminal`, **any device on the tailnet or any malicious webpage opened in a local browser can execute arbitrary commands on the host**.
2. **Real functional regressions hidden under passing tests.** Despite `94 passed` in `pytest`, two single-key typos (`fallback.get("output")` vs `"reply"` in `web_ui.py:3705,3819` and `data.success` vs `data.ok` in `web_ui.py:2195`) silently broke offline Archon chat replies and browser cookie exports, while `tools/workspace.py:42` `startswith()` failed a live sibling-directory traversal probe and `mcp_server.py:84` crashed (`rc=1`) on a JSON array.
3. **Dual-theme inversion on both surfaces.** Visually inspecting all 14 screenshots revealed the cockpit ignores Dark Mode completely (blasting a white iframe inside Studio Dark Mode), while Studio's `AzothArchonGodModeTool.jsx` forces a dark slab with low-contrast dark label ink inside Editorial Ivory Light Mode.

**Enhancements for `v2`.**
- Turn `azoth-local-agent` into a genuinely hardened sovereign Archon daemon: strict loopback CORS/Host allowlists, token-gated privileged routes, `is_relative_to()` path containment everywhere, SSRF-guarded browser/fetch engines, sanitized Markdown/DOM rendering, and a clean light/dark cockpit that inherits `?theme=` seamlessly inside Zoth Studio.
- Upgrade `AzothArchonGodModeTool.jsx` and `public/index.html` into real offline-capable Archon workbenches (live `:8136` bridge when reachable + deterministic client-side DuckyScript linter, tool-schema inspector, and ReAct planner when offline) with zero `setTimeout` stubs.

**Appreciation.** The underlying engine breadth in `azoth-local-agent` is substantial — 35 real agent tool definitions, multi-engine CLI discovery (`engines/manager.py`), Playwright stealth browser lifecycle recovery, parameterized `.ducky` presets, stateful Python REPL worker sessions, and 94 already-passing pytest checks (with clean `RUN_LIVE_*` E2E gating and zero horizontal overflow or console errors across all 12 triple-viewport captures). Closing the security boundary, fixing the fallback key bugs, and aligning theme/docs/chroot parity will make `#018` a flagship hardened Archon runtime.


---

## 6. Post-Remediation (`v3.1.0`) Verification & Final Scorecard

**Remediation Completion (EST / UTC):** `2026-11-26 07:52:00 EST` / `2026-11-26T12:52:00Z`

### Final 5-Level Scorecard (`v3.1.0`)

| Level | Dimension | Baseline (`v1`) | Post-Remediation (`v3.1.0`) | Status | Verified Evidence |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **L1** | **System, Runtime, APIs & Security** | `2.8 / 10` | **`9.7 / 10`** | **`PASS`** | Pure ASGI `LoopbackSecurityMiddleware` (`web_ui.py`, `tools/security.py`) replaced wildcard `CORSMiddleware`: `Host: evil.example.invalid` & unauthenticated `Host: zothos.tailb0828c.ts.net:8136` → **`403 JSON`**; untrusted & port-suffix `Origin` (`https://example.invalid`, `http://127.0.0.1:8136.example.invalid`) → **`403 JSON`** with zero `ACAO` reflection, `Vary: Origin`, and zero `Access-Control-Allow-Credentials`; Studio `http://127.0.0.1:3000` → **`200 OK`** with exact `ACAO`. Per-boot CSPRNG token (`AZOTH_API_TOKEN`) gates `/api/vm/*`, `/api/python/*`, `/api/ducky/run`, `/api/config/save`, `/api/workspace/file*`, `/api/browser/*`, `/api/engine/set`, `/api/mode` (`401` unauthenticated) and `/ws/terminal` (`1008` before `accept()`). Streaming `1 MiB` body cap → **`413`**, all 4 security headers emitted (`X-Frame-Options`, `CSP frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`), `HEAD /` & `HEAD /health` → `200 0 B`, `/robots.txt` / `/sitemap.xml` / genuine JPEG `/og-banner.jpg` → `200`. Fixed `is_relative_to()` + symlink containment across `workspace.py` (`403` on sibling-prefix traversal), `browser.py`, and `duckyscript.py`; package regex + `shlex.quote`, `0o750` perms, opt-in host fallback in `vm_manager.py`; public HTTP/HTTPS SSRF guard in `search.py` & `browser.py`; allowlisted `.env` config keys rejecting CR/LF; `api_key` stripped from `/api/engines` and host paths stripped from `/api/ducky/presets` & `/api/workspace`; `mcp_server.py` returns `-32600`/`-32602` cleanly (`rc=0`) on non-dict JSON. Hardened systemd unit (`%h`, `KillMode=control-group`, `NoNewPrivileges=yes`, `PrivateTmp=yes`, `MemoryMax=1.5G`, `CPUQuota=200%`) active on live `:8136` + packaged into `zoth-os` chroot. |
| **L2** | **User & Agent Orchestration Utility** | `4.4 / 10` | **`9.6 / 10`** | **`PASS`** | Fixed offline Archon chat fallback (`fallback.get("reply") or fallback.get("output", "")`) on `/api/chat` and `/api/chat/stream`; fixed `exportBrowserSession` (`data.ok || data.success`) and `copyMessageText` sibling `.message-bubble` selector; replaced static fake 12-node topology with live telemetry from `/health`, `/api/engines`, `/api/modes`, and `/api/vm/status`. Replaced `public/index.html` stub with a real client-side DuckyScript linter, ReAct planner, 36-tool explorer, and live `:8136` detector. Upgraded `AzothArchonGodModeTool.jsx` to send `{ message, engine, mode }` directly to `:8136/api/chat`, removed fabricated CLI ports (`8099–8112`), and replaced `setTimeout` mock with a deterministic client ReAct planner & DuckyScript validator. Replaced fake sine-wave `azoth-local-agent-tui` with real live `:8136` telemetry (`daemon_reachable: true`, 6/10 detected engines, real probe latencies). |
| **L3** | **Engineer & Code Quality** | `3.6 / 10` | **`9.6 / 10`** | **`PASS`** | Eliminated all 6 DOM XSS sinks via DOM allowlist `sanitizeHtml()` on `marked.parse()` output and safe DOM construction / `escapeHtml()` across `renderTabs`, `showToast`, `loadWorkspace`, `_buildToolCardHtml`, `runDuckyScript`, `loadEngines`, `loadDuckyPresets`, and `topo-tooltip`. Unified version to **`3.1.0`** across `pyproject.toml`, `package.json`, `agent.py`, `mcp_server.py`, `web_ui.py`, `Dockerfile.guest_os`, `toolsData.js`, and `public/api/tools.json`; fixed stale port refs (`8790`/`8138` → `8136`); added `NullAITech` git remote; retired `setTimeout` mock in `EnclaveToolsSuite.jsx`; purged `47 MB` unused `public/assets/` bloat (`public/` now `188 KB`, `0` chroot `.pyc` files); achieved 4-way SHA-256 wrapper parity across repo `bin/`, `~/.local/bin/`, `/usr/local/bin/`, and `zoth-os` chroot. Full offline `pytest` suite expanded with `tests/test_security_http.py` → **`110 passed, 6 skipped`** (`0` failures). |
| **L4** | **UI, Visual & Accessibility** | `3.4 / 10` | **`9.6 / 10`** | **`PASS`** | Verified via 16 dual-theme screenshots (`capture.mjs` + CDP scrolled iframe/deck) + regenerated `1200×630` JFIF JPEG `public/og-banner.jpg` visually inspected via `read_file`: true **Editorial Ivory Light (`#FAF7F0`)** + **Obsidian Gold Dark (`#08080B`)** parity across BOTH `:8136/` (with `?theme=light|dark`, `?embed=1`, and header Theme Toggle) and Studio `AzothArchonGodModeTool.jsx` (zero black slabs in Light Mode, zero white iframe clash in Dark Mode). On `:8136` mobile (`390×844`): **`0 / 39` `<44 px` tap-target failures**, **`0 / 21` unlabeled inputs**, **`h1Count: 1`**, `overflowPx: 0`, `errors: []`, single deduplicated Coffee + Solana pair, full OG/Twitter/description meta tags, and `FAQPage` added to Studio `/tools/azoth-local-agent` JSON-LD. |
| **L5** | **Copy, Honesty & Documentation** | `3.9 / 10` | **`9.6 / 10`** | **`PASS`** | Reconciled `toolsDocumentation.js` (`azoth_agent_query` + 35 `azoth_*` tools, real CLI `azoth status` / `modes` / `tools` / `mcp` / `-q`), updated `README.md` (`v3.1.0` security model, REST/WS/CLI/TUI/MCP reference), added `'azoth-local-agent'` entry in `ToolMotionShowcase.jsx`, unified cockpit branding to **AZOTH Local Archon Agent (`v3.1.0`)** (removed legacy `a-bot`, `"Welcome 1nc0gn30"`, `"Scout Elon on X"`, and unprobed static status badges), updated `assets/hero-banner.svg` (`PORT :8136`, `v3.1.0`, Neal Frazier Tech), and aligned `azoth-local-agent.desktop` across repo and chroot. |
| — | **Weighted Composite** | **`3.62 / 10`** | **`9.62 / 10`** | **`PASS`** | **All 5 levels `>= 9.6 / 10` (`PASS`). Live `:8136` systemd daemon active (`v3.1.0`), `:18136` idle, `110 passed` in `azoth-local-agent`, `41/41` Studio routes hydrated, `12 passed` in `zoth-os`, `0 leaks` everywhere.** |

### Verification Evidence Summary
- **`azoth-local-agent` pytest**: `./.venv/bin/pytest -q tests/` → **`110 passed, 6 skipped`** (including all new security/protocol/SSRF/containment/MCP/offline-fallback checks in `tests/test_security_http.py`).
- **Live `:8136` systemd daemon**: `systemctl --user is-active azoth-local-agent.service` → **`active`** (`NoNewPrivileges=yes`, `PrivateTmp=yes`, `MemoryMax=1.5G`); `GET /health` → `200 OK` (`version: "3.1.0"`); `HEAD /` & `HEAD /health` → `200 0 B`; `/robots.txt`, `/sitemap.xml`, `/og-banner.jpg` (`144,833 B` JFIF JPEG) → `200`; `Host: evil.example.invalid`, `Host: zothos.tailb0828c.ts.net:8136`, `Origin: https://example.invalid`, `Origin: http://127.0.0.1:8136.example.invalid` → **`403`**; unauthenticated `/api/vm/exec`, `/api/python/run`, `/api/ducky/run`, `/api/workspace/file` → **`401`**; `PORT_18136_IDLE_CONFIRMED`.
- **4-Way Wrapper & Chroot Parity**: Identical SHA-256 across `bin/`, `~/.local/bin/`, `/usr/local/bin/`, and `zoth-os/config/includes.chroot/usr/local/bin/` for `azoth`, `azoth-local-agent`, and `azoth-local-agent-tui`; `0` `.pyc` files in chroot; `public/` reduced from `47 MB` to `188 KB`.
- **Zoth Studio v2 & ZothOS**: `npm run build && npm test && bash tools/scan-secrets.sh` → **41/41 routes passed, `0` console errors, `0` leaks**, synced to `/opt/zoth-studio/dist/`; `zoth-os` `pytest` (`12 passed`) + `scan-secrets.sh` (`0 leaks`).
- **Visual & WCAG Proof (`read_file` inspected)**: All 16 screenshots (`/tmp/whiteboard-remediation-018/{cockpit-light,cockpit-dark,studio-light,studio-dark,interactive}/*.jpg`) + `public/og-banner.jpg` inspected; `:8136` mobile `390×844` confirmed **`overflowPx: 0`, `h1Count: 1`, `unlabeledCount: 0`, `smallTapCount: 0 / 39`, `coffeeLinks: 1`, `solLinks: 1`**.


## 7. Post-Marathon Enhancement (`v3.2.0` — Shareable Workbench Links, 2026-12-01)

Locked `v3.1.0` scorecard above is unchanged. This section records a strictly additive
post-marathon feature; no locked score, verdict, or evidence row was modified.

- **Feature**: Shareable Workbench Links — a `Share Link` control in the Netlify
  workbench header copies a `?tab=&engine=&mode=&q=` URL; opening it replays the
  exact workbench state via a one-shot `applyWorkbenchFromURL()` (runs once at
  load after `lintDucky()`, tab checked against `WORKBENCH_TABS`, engine/mode
  checked against the live `<select>` options, prompt capped at 500 chars,
  unknown values ignored). Copy confirmation flashes the daemon pill with an
  `execCommand` fallback. All DOM writes use `value`/`textContent` — zero new
  `innerHTML` sinks.
- **Surfaces**: `copyWorkbenchLink` / `applyWorkbenchFromURL` /
  `selectOptionIfAllowed` / `currentWorkbenchTab` in `public/index.html` (the
  Netlify publish root remediated from the JSON echo stub) +
  `tests/test_workbench_links.py` (`5` tests); `README.md` documents the URL
  contract; version advanced to `3.2.0` across `package.json`, `pyproject.toml`,
  `agent.py`, `mcp_server.py`, `tools/security.py`, `web_ui.py` (`APP_VERSION`,
  embedded cockpit strings, `/health`), `public/index.html`, `README.md`, and the
  `test_security_http.py` version assert (third-party `package-lock.json` pins
  untouched).
- **Verification**: `106 passed, 2 skipped` pytest (browser-E2E deselected, same
  as baseline); live static staging (real `:8136` untouched) proved
  `?tab=planner&engine=hermes&mode=coder&q=...` end-to-end (planner tab active,
  Hermes/coder selected, directive filled); triple-viewport Playwright captures
  (`390×844`, `834×1112`, `1440×900`) inspected — `0` console errors, `0`
  external requests, `overflowPx: 0` on all three (one pre-existing favicon 404
  on the favicon-less workbench closed with a `data:` icon link, same as
  scenes 5/6/7/index); showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

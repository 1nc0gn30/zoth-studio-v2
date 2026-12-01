# Whiteboard Verification Audit — #015 `anderson-security-sentinel` (Anderson Security Sentinel)

## 1. Header Metadata & 5-Level Scorecard

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#015` — `anderson-security-sentinel` (**Anderson Security Sentinel**) |
| **Audit Mode** | **Read-Only Baseline Audit (`v1`)** — zero source edits to `~/NullAITech/anderson-security-sentinel`, `~/NullAITech/zoth-os`, or `~/NullAITech/zoth-studio-v2` source code. Only this dossier and `INDEX.md` were written. All REST, WebSocket, MJPEG, CORS/CSRF, DNS-rebinding `Host`, body-cap, path-traversal, and CLI probes ran against a **temporary isolated daemon** on `127.0.0.1:8103` using an isolated `HOME` (`/tmp/whiteboard-audit-015/fakehome`) with `camera_index: 99`, `armed: false`, and notifications/audio/lockdown disabled so `/dev/video0`, audio speakers, desktop notifications, screen lock, and `~/.config/anderson_security/` were never mutated during isolated testing. Cleanly terminated on exit (`PORT_8103_IDLE_CONFIRMED: true`). Live Zoth Studio `:3000` (`pid=891015`) preserved untouched. |
| **Audit Start (EST / UTC)** | `2026-11-26 05:15:28 EST` / `2026-11-26 10:15:28 UTC` |
| **Audit Completion (EST / UTC)** | `2026-11-26 05:21:42 EST` / `2026-11-26 10:21:42 UTC` |
| **Git State & Remotes** | `~/NullAITech/anderson-security-sentinel`: `a4dc2754469eb56f84994b9b35021705878e42cd` (`a4dc275`), remotes: `origin` → `https://github.com/1nc0gn30/anderson-security-sentinel.git` (**missing `NullAITech` org remote**) · `~/NullAITech/zoth-studio-v2`: `af3786d938a70eb49b5a678f0a33bf806a4b0728` (`af3786d`) · `~/NullAITech/zoth-os`: `498ff9e2b6aa9c01c4f3d2df513171051254ce17` (`498ff9e2`) |
| **Isolated `:8103` Lifecycle** | `server.py --host 127.0.0.1 --port 8103` (`PID 901430`, boot **`1,547 ms`**, RSS **`169,524 KB` / `165.6 MB`**) — terminated cleanly after probes & screenshots. *(Note: browsing Studio `/tools/anderson-security-sentinel` with `:8103` offline triggered Studio's on-demand daemon pool to auto-spawn `PID 904251` against real `HOME`/`/dev/video0`, documented as Finding L1-6; `PID 904251` was terminated cleanly and `PORT_8103_IDLE_CONFIRMED: true` re-verified.)* |
| **Runtime Stack** | Python `3.12.13` (`/opt/zothos-ai-env/bin/python3`), FastAPI + Uvicorn (`web.server:app`), OpenCV `5.0.0` (`YuNet` + `SFace` ONNX), NumPy, `edge-tts`, Linux `nmcli` / `bluetoothctl` / `/sys/bus/usb/devices/`, optional stdlib `control/panel.py` (`:8150`, currently inactive/disabled) |
| **Observed Versions (Drifted)** | **`2.5.0`** (`package.json:3`, `engine/forensic_dossier.py:65`, `/usr/local/bin/anderson-security-sentinel:178`, `toolsData.js:580`, `public/index.html:235`) vs **`2.4.0`** (`pyproject.toml:7`, `web/templates/index.html:121`) vs **`0.1.0`** (`FastAPI` `/openapi.json`) |
| **Automated Test Results (`v1`)** | `python3 -m pytest -v tests`: **`9 passed in 0.28s`** (`tests/test_core.py` — config defaults/roundtrip, `resolve_bind`, RSSI-to-dBm, distance clamping, Kalman convergence). **`0` FastAPI/HTTP/WS/security/dossier/USB/BLE/CLI tests.** |
| **Overall Verdict (`v1`)** | **`3.72 / 10` — `NEEDS FIX`** |

### 5-Level Verification Scorecard (`v1` Baseline)

| Level | Dimension | Score | Status | Primary Root Causes |
| :---: | :--- | :---: | :---: | :--- |
| **L1** | **System, Security, FastAPI/Static Hygiene, Systemd & ZothOS Packaging** | **`2.9 / 10`** | `NEEDS FIX` | **P0 Cross-Origin CSRF + DNS Rebinding (`web/server.py`, `control/panel.py`)**: zero `Origin` validation and zero `Host` allowlist; proven cross-origin `POST /api/disarm` and `POST /api/usb/baseline` (`Origin: https://example.invalid`, `text/plain`) returned **`HTTP 200 OK`** and mutated perimeter/USB state (same surface exposes `/api/lockdown`, `/api/clear_faces`, `/api/test_voice/*`, and `control/panel.py` `/api/deactivate`); `Host: evil.example:8103` returned **`200 OK`** on `/health`, `/api/settings`, and `POST /api/disarm`. Legitimate Studio loopback (`http://127.0.0.1:3000`) gets zero `ACAO` (`OPTIONS` → `405`). **P0 Proven Symlink Path Traversal (`web/server.py:251-256`)**: `GET /api/intruders/sym_escape.jpg` returned **`HTTP 200 OK`** reading a canary file outside `INTRUDERS_DIR` (zero `Path.resolve().is_relative_to()` or symlink check). **P0 Proven HTML Injection / XSS (`engine/forensic_dossier.py:108-242`, `web/static/js/app.js:200,276,376,579`)**: unescaped f-string HTML in `/api/export_dossier_html` (`dossier_html_xss_unescaped: true`) and raw `.innerHTML` for Wi-Fi SSIDs/vendors/events in `app.js`. **P0 Unbounded `2 MiB` Body + Negative Interval Crash + Webhook SSRF (`web/server.py:129-156,231-235`)**: `POST /api/settings` accepted `2,097,172 B` (`HTTP 200`, wrote to disk), accepted `wifi_scan_interval_sec: -5.0` (crashes `time.sleep(-5.0)`), and accepted `http://169.254.169.254/latest/meta-data/`. **P1 Broken Systemd & Packaging**: `service/anderson-sentinel.service` uses literal `~` (invalid in systemd) + port `7890`; `package.json` `"start"`/`"serve"` is a static `python3 -m http.server 8103 --directory public` trap; zero `/opt/anderson-security-sentinel` or chroot systemd unit; chroot ships `usr/local/bin/__pycache__/*.pyc`; CLI symlink divergence (`~/.local/bin/anderson-sentinel` shadows `/usr/local/bin/anderson-sentinel`). *(Credit: `shell=False` list-arg subprocess calls across all engine modules; atomic `.tmp` + `os.replace` config writes; unknown `/api/*` returns JSON `404`.)* |
| **L2** | **User/Operator & Ecosystem Integration Workflows** | **`4.4 / 10`** | `NEEDS FIX` | Live `:8103` delivers real `/api/wifi_xray` (`37` live nodes, `25×25` VRTI grid), `/api/usb_status` (`4` sysfs devices), `/api/bluetooth_status` (`3` BlueZ devices), `/api/building_perimeter`, `/api/export_dossier` (SHA-256 root seal), graceful standby MJPEG `/video_feed`, and `WS /ws` (`32,005 B` init). **Degraded by**: (1) **Runtime `AttributeError` crash (`engine/sentinel.py:164`)** calling non-existent `self.synth.play_sfx("sonar_ping")`; (2) **Broken Optical-to-RF fusion (`engine/sentinel.py:329` vs `detector.py:163`)** reading `"bbox"` instead of `"box"`; (3) **Broken CLI `xray` & `dossier` subcommands** returning `null`/`false` on mismatched JSON keys (`/usr/local/bin/anderson-security-sentinel:95-118`) plus fake sine-wave `anderson-security-sentinel-tui`; (4) **Studio mismatch** routing `/tools/anderson-security-sentinel` to unrelated `AttackSurfaceSentinelGodModeTool` (CVE/UFW manifest parser with zero `:8103` binding), forcing wrong `git clone` (`zoth-studio-v2.git`), and mislabeling as `IN-BROWSER`; (5) false-positive camera detection flagging HP Wi-Fi Direct printers (`4a:ea:62`) as surveillance cameras, silent ignore of documented `vision_mode: "optical"`, and `~14` lines/s OpenCV log flood when camera is absent. |
| **L3** | **Engineer, Code Quality, Tests & Repo Hygiene** | **`3.6 / 10`** | `NEEDS FIX` | Modular `engine/` layout with `9 / 9` passing offline `pytest` tests (`0.28s`). **Degraded by**: **`45 MB` `public/` bloat** (`59` tracked `.glb` Blender meshes + `.mp4`/`.webm`/`.wav` showreels inflating `.git` to `62 MB`), leftover `engine/wifi_xray.py.bak` (`17.7 KB`) + tracked `shots/` & `shots-therm/` in repo root, missing `NullAITech` remote, **zero HTTP/WS/security/CLI tests**, hardcoded personal Bluetooth MAC & phone model in source (`engine/config.py:54`, `engine/bluetooth_scanner.py:18,116`), profanity in default `intruder_phrase`, 3-way version drift (`2.5.0` / `2.4.0` / `0.1.0`), module-import `AndersonSentinel()` side effects triggering cloud `edge_tts` downloads (`web/server.py:13`), deprecated `@app.on_event` & `.dict()`, and blocking sync `time.sleep(0.033)` MJPEG loop. |
| **L4** | **Operator UI, Visual Craft, Dual-Theme & Studio Surface** | **`3.8 / 10`** | `NEEDS FIX` | Zero console errors (`errors: []`), `overflowPx: 0`, `imgsMissingAlt: 0`, `depayLinks: 0` across all 18 visually inspected screenshots + 4 brand assets. **Degraded by**: (1) **Zero Light Mode** on `:8103/` (dark-only `rgb(5, 8, 10)`) and light-only `control/ui.html`, plus dark-only `AttackSurfaceSentinelGodModeTool` card on Studio Editorial Ivory Light Mode with truncated radar labels; (2) **`44 / 50` (`88%`) mobile tap-target failures `<44 px`** on `:8103/` (`22–38 px`) and **`24 / 24` (`100%`)** on `/public/index.html`; (3) **Duplicate Coffee/Solana links** (`stripeLinks: 2, solanaLinks: 2`) on `:8103/` and `/public/index.html` plus recursive `Open Zoth Studio God-Mode ↗` button inside Studio iframe; (4) **Broken `/public/index.html` when mounted at `/public` on `:8103`** (all `7` CSS/JS assets `404`, unstyled HTML); (5) **Live Camera HUD text collision** (`detector.py:236-241`: `ARMED // ACTIVE SECURITY` overlaps `DEFCON 5 // PERIMETER CLEAR`) and iframe right-edge clipping (`REFRESH` → `REF`); (6) **Broken `banner.png` / `public/assets/banner.png`** (zero text, jagged two-tone seam, raw black icon box, 50% empty canvas), misnamed PNG `public/og-banner.jpg`, and outbound Google Fonts / jsDelivr CDN egress on all HTML surfaces + `/docs`. |
| **L5** | **Readability, API Contract Fidelity, Docs & CLI Discoverability** | **`3.9 / 10`** | `NEEDS FIX` | Clean `README.md` structure and valid `public/robots.txt`, `public/sitemap.xml`, `netlify.toml`, and JSON-LD `WebApplication` + `FAQPage`. **Degraded by**: (1) **Fabricated MCP & broken quickstart in `toolsDocumentation.js:928-962`** claiming non-existent MCP tool `sentinel_scan_rf`, non-existent CLI `python3 engine/sentinel.py --port 7890 --accuracy high` (`engine/sentinel.py` has no `__main__`), wrong `zoth-studio-v2.git` clone command, and non-existent Tailscale auth on `:7890`; (2) `README.md:42` cites non-existent `engine/bluetooth_guard.py` (actual: `bluetooth_scanner.py`) and `README.md:87` documents `optical` instead of `normal`; (3) `HEAD /health` → `405`, `/openapi.json` version `0.1.0` untagged, `web/templates/index.html` missing OpenGraph/Twitter meta tags & listing JSON-LD creator as `"1nc0gn30"` instead of `"Neal Frazier"` / `"Neal Frazier Tech"`; (4) wrong tutorial copy in `public/index.html:503-505` (describes a port scanner); (5) **3-way divergent `anderson-sentinel` CLI scripts** across `~/.local/bin`, `/usr/local/bin`, and repo `bin/`. |
| — | **Weighted Composite** | **`3.72 / 10`** | **`NEEDS FIX`** | **Remediate all P0/P1/P2 findings in `v2` pass to harden, deduplicate, test, and drive all 5 levels to `>= 9.0 / 10`.** |

---

## 2. Test Roadmap & Execution Log

### 2.1 Isolated `:8103` Lifecycle, Hardware Safety & `pytest` Baseline

- **Existing Automated Tests (`python3 -m pytest -v tests`)**:
  - **`9 passed in 0.28s`** (`tests/test_core.py`): `test_defaults_bind_localhost`, `test_settings_roundtrip_merges_defaults`, `test_corrupt_or_wrong_type_settings_fall_back`, `test_resolve_bind[3 cases]`, `test_rssi_pct_to_dbm`, `test_distance_model_monotonic_and_clamped`, `test_kalman_converges_on_static_target`.
  - **Coverage Gaps**: `0` tests for `web/server.py` endpoints, WebSocket `/ws`, CORS/Origin/Host guards, path traversal, body caps, `ForensicDossierGenerator`, `SurveillanceScanner`, `BuildingPerimeterEstimator`, `UsbTripwireGuard`, `BluetoothPerimeterGuard`, `LivenessAnalyzer`, `control/panel.py`, or any CLI command.
- **Isolated `:8103` Boot & Teardown Proof**:
  - Booted `HOME=/tmp/whiteboard-audit-015/fakehome /opt/zothos-ai-env/bin/python3 ~/NullAITech/anderson-security-sentinel/server.py --host 127.0.0.1 --port 8103` (`PID 901430`, startup **`1,547 ms`**, RSS **`169,524 KB` / `165.6 MB`**) with symlinked read-only ONNX models, `camera_index: 99`, `armed: false`, and notifications/audio/lockdown disabled.
  - Headless camera resilience: `/video_feed` returned valid standby MJPEG JPEG frames (`200 OK`, `multipart/x-mixed-replace; boundary=frame`, JPEG SOI `0xFFD8FF`, `60.4 ms`), `/api/enroll` returned graceful `{"success":false,"message":"Camera stream not available. Cannot enroll.","enrolled_count":0}`, and zero canvas NaN/Infinity errors occurred — **but** `CameraStream._capture_loop()` (`engine/camera_stream.py:56-60`) spammed OpenCV V4L2/FFMPEG tracebacks every `1.0 s` (`1,149` log lines in `~60 s`).
  - Final teardown proof: `ss -tlnp` confirmed `PORT_8103_IDLE_CONFIRMED: true` with ONLY `127.0.0.1:3000` (`pid=891015`) listening.

### 2.2 Level 1 — Live REST, WebSocket, Security & Defensive Probes (`:8103`)

Full machine-readable probe transcript saved at `/tmp/whiteboard-audit-015/probes.json`:

| Probe | Target / Method | Observed Result |
| :--- | :--- | :--- |
| **Core GET Endpoints** (`/`, `/health`, `/favicon.ico`, `/api/status`, `/api/vision_mode`, `/api/usb_status`, `/api/bluetooth_status`, `/api/wifi_xray`, `/api/cameras`, `/api/building_perimeter`, `/api/export_dossier`, `/api/export_dossier_html`, `/api/export_audit`, `/api/settings`, `/api/intruders`, `/docs`, `/openapi.json`) | `:8103` `GET` | All **`17/17` returned `HTTP 200 OK`** (`1.1–35.6 ms`). Live telemetry: `37` ambient Wi-Fi nodes (`30,933 B`), `4` sysfs USB nodes, `3` BlueZ devices, `1` false-positive HP printer flagged as camera, `25.5m × 42.8m` building perimeter, SHA-256 sealed dossier (`1,821 B`). **Zero security headers** (`X-Frame-Options: null`, `X-Content-Type-Options: null`). |
| **Unknown `/api/*` & `HEAD /health`** | `GET /api/nonexistent_route_xyz`, `HEAD /health` | Unknown `/api/*` → **`404 Not Found`** JSON `{"detail":"Not Found"}` ✅; `HEAD /health` → **`405 Method Not Allowed`** ❌. |
| **WebSocket `/ws` & MJPEG `/video_feed`** | `WS /ws`, `GET /video_feed` | `WS /ws` → `HTTP/1.1 101 Switching Protocols`, instant `init` JSON (`32,005 B`, `8` keys: `armed, ble_status, enrolled_count, events, status, usb_status, vision_mode, wifi_xray`) ✅; `/video_feed` → `200 OK` valid JPEG boundary frame ✅. |
| **Cross-Origin CSRF (Evil `Origin` Simple POST)** | `POST /api/disarm`, `POST /api/usb/baseline` (`Origin: https://example.invalid`, `Content-Type: text/plain`) | **`FAIL (P0 Cross-Origin State Mutation)`** — both returned **`HTTP 200 OK`** (`1.7–3.4 ms`) and **actually executed `disarm()` and `reset_baseline()`**. Same zero-body simple-POST CSRF surface exposes `/api/lockdown`, `/api/clear_faces`, `/api/arm`, `/api/enroll`, and `/api/test_voice/*`. |
| **CORS Preflight & Studio Loopback Origin** | `OPTIONS /api/settings` (`Origin: https://example.invalid` & `http://127.0.0.1:8103.example.invalid`); `GET /health` (`Origin: http://127.0.0.1:3000`) | **`FAIL (P1 Missing CORS Policy)`** — `OPTIONS` returns **`405 Method Not Allowed`** (`acao: null`, `vary: null`); legitimate Studio origin `http://127.0.0.1:3000` receives `acao: null`, blocking browser-side Studio fetches to `:8103`. |
| **DNS Rebinding (`Host` Header)** | `GET /health`, `GET /api/settings`, `POST /api/disarm` (`Host: evil.example:8103`) | **`FAIL (P0 DNS Rebinding)`** — all `3/3` returned **`HTTP 200 OK`** (`1.6–2.3 ms`); zero `TrustedHostMiddleware` or loopback `Host` allowlist. |
| **Path Traversal & Symlink Escape** | `GET /api/intruders/..%2Fsecret_canary.txt`, `../secret_canary.txt`, `..%2Fsettings.json`, `sym_escape.jpg` | `..%2F` / `../` normalized by Starlette to `404`; **`sym_escape.jpg` → `FAIL (P0 Arbitrary File Read)`** returning **`HTTP 200 OK`** (`19 B`, `CANARY_SECRET_DATA`) from outside `INTRUDERS_DIR` (`web/server.py:251-256`). |
| **Oversized `2 MiB` POST Body** | `POST /api/settings` (`2,097,172 B` `welcome_phrase`) | **`FAIL (P0 Zero Body Cap)`** — returned **`HTTP 200 OK`** (`55.2 ms`), wrote `2 MiB` to `settings.json`, echoed **`2,098,126 B`**, and triggered background `edge_tts` cloud synthesis; zero `MAX_BODY_BYTES` / `413`. |
| **Malformed / Non-Dict JSON** | `POST /api/settings` with `{bad json`, `["not","a","dict"]`, `null` | All `3/3` cleanly returned **`HTTP 422 Unprocessable Entity`** JSON via Pydantic ✅ (zero `500` crashes). |
| **Negative Interval & SSRF Webhook** | `POST /api/settings` with `{"wifi_scan_interval_sec": -5.0}` and `{"webhook_url": "http://169.254.169.254/latest/meta-data/"}` | **`FAIL (P0 Missing Bounds & SSRF Validation)`** — both returned **`HTTP 200 OK`**; negative `wifi_scan_interval_sec` crashes `time.sleep(-5.0)` in `wifi_xray.py:597`; arbitrary internal/metadata webhook URLs are persisted and dispatched via `httpx.post` (`sentinel.py:284-301`). |
| **HTML Dossier XSS Check** | `ForensicDossierGenerator.generate_html_report()` with `<img src=x onerror=alert(1)>` event message | **`FAIL (P0 Stored/Reflected XSS)`** — `dossier_html_xss_unescaped: true`; raw tag rendered verbatim inside `<td>` (`engine/forensic_dossier.py:121`). |
| **Documented `vision_mode` Mismatch** | `POST /api/vision_mode` (`{"mode":"optical"}` after setting `"thermal"`) | **`FAIL (P1 Silent Ignore)`** — returned `HTTP 200 OK` `{"success":true,"mode":"thermal"}` without changing mode or returning `400`/`422` (`sentinel.py:209` expects `"normal"`, contradicting `README.md:87`). |
| **Live CLI Subcommands vs `:8103`** | `/usr/local/bin/anderson-security-sentinel --status`, `xray`, `dossier`, `--json` | `--status` & `--json` pass ✅; **`xray` & `dossier` FAIL (P1 Key Mismatch)**: `xray` prints `scanning: null, disturbance_pct: null, estimated_room_m: null, vrti_tomography_active: false, building_perimeter: null` (despite `37` live nodes); `dossier` prints `system_posture: null, biometric_engine: null, hardware_perimeters: null`. |

### 2.3 Level 1 — CLI, TUI, Systemd, Chroot & MCP Surface Inventory

| Surface / Path | SHA-256 / Target | Observed State |
| :--- | :--- | :--- |
| `/usr/local/bin/anderson-security-sentinel`, `~/.local/bin/anderson-security-sentinel`, `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/anderson-security-sentinel` | `d34153ad…` (`7,415 B`, `v2.5.0`) | 3-way identical Python wrapper ✅, **but** hardcodes `REPO_DIR = os.path.expanduser('~/NullAITech/anderson-security-sentinel')` (broken on fresh ZothOS ISO installs where `/opt/anderson-security-sentinel` does not exist), and `xray`/`dossier` subcommands read wrong JSON keys (`lines 95-118`). |
| `/usr/local/bin/anderson-sentinel` & chroot `usr/local/bin/anderson-sentinel` | `-> /usr/local/bin/anderson-security-sentinel` | Symlink to Python wrapper (`:8103`). |
| `~/.local/bin/anderson-sentinel` | `-> ~/NullAITech/anderson-security-sentinel/control/sentinel` (`1735df01…`) | **P1 Symlink Divergence / PATH Shadowing**: shadows `/usr/local/bin/anderson-sentinel` with the bash control-panel client (`:8150` `anderson-control.service`), giving completely different flags (`on/off/gui/panel` vs `--json/--status/xray/dossier`). |
| `~/NullAITech/anderson-security-sentinel/bin/anderson-sentinel` | `a243bd4b…` (`5,049 B`) | **3rd distinct CLI implementation** (bash daemon launcher writing `~/.config/anderson_security/sentinel.pid` vs `control/panel.py`'s `daemon.pid`; `--json` emits invalid string `"pid": "null"` at `line 152`). |
| `/usr/local/bin/anderson-security-sentinel-tui`, `~/.local/bin/…-tui`, chroot `usr/local/bin/…-tui` vs repo `bin/anderson-security-sentinel-tui` | Host/chroot `868c98a0…` (`3,852 B`) vs repo `9da4284a…` (`3,749 B`) | **Drifted AND fake/template stub**: renders generic sine-wave metrics (`AST/Engine Latency (ms)`, `Throughput (ops/s)`, `canvasui-html-effects`, `-14.0 LUFS`) with **zero real Sentinel daemon, biometric, RF, or USB/BLE telemetry**. |
| `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/__pycache__/` | `anderson-security-sentinel*.pyc` | **P2 Chroot Hygiene**: stray Python `.pyc` bytecode files tracked inside ZothOS ISO `/usr/local/bin/__pycache__/`. |
| `service/anderson-sentinel.service` & `service/install_service.sh` | Repo tracked (`14` lines) | **P1 Broken Systemd Unit**: uses literal `~` in `WorkingDirectory=~/NullAITech/...` and `ExecStart=... ~/NullAITech/...` (systemd does NOT expand `~`), targets `run.py --port 7890` instead of `server.py --port 8103`, lacks hardening (`NoNewPrivileges`, `PrivateTmp`, `MemoryMax`, `KillMode=control-group`), and is **absent from host systemd and ZothOS chroot**. |
| `~/.config/systemd/user/anderson-control.service` & `anderson-therm-watch.service` | Host user units (`inactive (dead)`, `disabled`) | Hardcode literal user-home paths (`WorkingDirectory`, `ExecStart`, `Documentation`), absent from repo and ZothOS chroot. |
| `/opt/anderson-security-sentinel` & chroot `/opt/` | **Missing** | Neither host `/opt/anderson-security-sentinel` nor ZothOS chroot `/opt/` package exists; chroot desktop entry `anderson-security-sentinel.desktop` invokes `/usr/local/bin/anderson-security-sentinel desktop`, which fails without a packaged repo dir. |
| **MCP Server** | **None (`0` files)** | **Zero MCP server or JSON-RPC handler exists anywhere in `~/NullAITech/anderson-security-sentinel`**, contradicting `toolsDocumentation.js:932-949` (`mcpTool: 'sentinel_scan_rf'`). |

### 2.4 Level 4 — Screenshot, Brand Asset & CDP Visual Inspection Evidence (All 22 Visual Assets Inspected via `read_file`)

Full CDP DOM/egress/tap-target telemetry saved at `/tmp/whiteboard-audit-015/cdp_deep.json`:

| Surface & Mode | Captured Artifacts (All Inspected via `read_file`) | Observed Metrics & Visual Findings |
| :--- | :--- | :--- |
| **Daemon `:8103/` Default/Light** (`capture.mjs`) | `/tmp/whiteboard-audit-015/shots-8103-light/home_{mobile,tablet,desktop}.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 36`, `h1Count: 1`, `bgColor: rgb(5, 8, 10)`. **Zero Light Mode**: renders dark obsidian identical to dark mode. Top bar + footer **duplicate Coffee & Solana links** (`stripeLinks: 2, solanaLinks: 2`). Subtitle displays drifted **`v2.4`**. Mobile has **`44 / 50` (`88%`) `<44 px` tap-target failures** (`22–38 px`). Loads external Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`). Tablet shows red **`1 CAMS DETECTED`** badge from false-positive HP printer OUI. |
| **Daemon `:8103/` Dark** (`capture.mjs --dark`) | `/tmp/whiteboard-audit-015/shots-8103-dark/home_{mobile,tablet,desktop}.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`. Pixel-identical to Light capture; confirms absence of dual-theme CSS tokens. |
| **Daemon `:8103/public/index.html`** (`capture.mjs`) | `/tmp/whiteboard-audit-015/shots-8103-public/public_index_html_{mobile,desktop}.jpg` | `overflowPx: 0`, `errors: []`, `bgColor: rgba(0, 0, 0, 0)`, `textColor: rgb(0, 0, 0)`. **Broken unstyled Times New Roman page**: mounting `public/` at `/public` (`web/server.py:24`) breaks all `7` root-relative assets (`/css/style.css`, `/wave.css`, `/wave-states.css`, `/js/*.js`, `/sovereign_tutorial.js` → **`404 Not Found`**). **`24 / 24` (`100%`) `<44 px` tap targets** (`21–24 px`); `stripeLinks: 2, solanaLinks: 2`. |
| **Studio `:3000/tools/anderson-security-sentinel` Light** (`?theme=light`) | `/tmp/whiteboard-audit-015/shots-studio-light/tools_anderson-security-sentinel_{mobile,tablet,desktop}.jpg`, `godmode_deck_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `bgColor: rgb(250, 248, 243)` (Editorial Ivory). **Visually confirmed bugs**: (1) Hero badge says **`IN-BROWSER`** + **`✓ Runs 100% in your browser — no local install or backend required`** next to `• Local Daemon Reachable (:8103)`; (2) Clone command shows **wrong repo** `git clone https://github.com/NullAITech/zoth-studio-v2.git`; (3) Tablet clips CLI string `... --sta` behind `Copy CLI`; (4) Embedded `:8103` iframe shows recursive `Open Zoth Studio God-Mode ↗` button, duplicate Coffee/Solana bar, and **right-edge clipping** of `REFRESH` (`REF`) and telemetry log lines. Mobile Studio has `31 / 67` `<44 px` targets (`22 px` icon buttons, `38–43 px` links). |
| **Studio `:3000/tools/anderson-security-sentinel` Dark** (`?theme=dark --dark`) | `/tmp/whiteboard-audit-015/shots-studio-dark/tools_anderson-security-sentinel_{mobile,tablet,desktop}.jpg`, `godmode_deck_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `bgColor: rgb(8, 8, 11)` (Obsidian Dark). Same hero `IN-BROWSER` / wrong `git clone` / iframe right-edge clipping defects as Light mode. |
| **Studio God-Mode Deck (Offline `:8103` Probe)** | `/tmp/whiteboard-audit-015/shots-studio-light/godmode_attack_surface_desktop.jpg`, `/tmp/whiteboard-audit-015/shots-studio-dark/godmode_attack_surface_desktop.jpg` | **Light capture** confirms `AttackSurfaceSentinelGodModeTool` renders **"SHODAN INTERNETDB & ANDERSON THREAT SENTINEL — Attack Surface CPE/CVE Fingerprinter & UFW Hardening Synthesizer"** (unrelated Ross Anderson CVE/UFW parser, hardcoded dark card inside Light Mode, truncated radar node labels `127.0.0.1:11434 (O`, `tailscale0:41641 (`). **Dark capture** (captured milliseconds after Studio's daemon pool auto-spawned `:8103` against `/dev/video0`) visually exposed a **live camera HUD text collision**: `ANDERSON SENTINEL // ARMED // ACTIVE SECURITY` overlaps `DEFCON 5 // PERIMETER CLEAR` on the top row of the thermal video feed (`engine/detector.py:236-241`). |
| **Static Brand Assets** | `banner.png`, `public/assets/banner.png`, `icon.png`, `assets/hero-banner.svg` | **`banner.png` & `public/assets/banner.png`** (identical `1200×630` RGB PNG): **broken placeholder graphic** — zero title/copy, jagged dark-green/teal vertical split, raw black square around the shield icon on the left, 50% empty canvas on the right. **`icon.png`** (`512×512` RGBA PNG): shield inside harsh white circle inside black square. **`assets/hero-banner.svg`**: crisp `1200×320` gold/cyan vector banner, but footer says `ENGINEERED BY 1NC0GN30 • NULLAI` instead of `Neal Frazier Tech (@1nc0gn30) • NullAI Platform`. `public/og-banner.jpg` is a misnamed PNG (`1200×624`). |

---

## 3. 5-Level Deep Findings (`file:line`)

### Level 1 — System, Security, FastAPI/Static Hygiene, Systemd & ZothOS Packaging

1. **P0 — Cross-Origin CSRF on Hardware/Lockdown Routes & Missing `Host` Allowlist (DNS Rebinding) (`web/server.py:15,98-235`, `control/panel.py:455-478`)**:
   - `web/server.py` registers zero `Origin`/`Referer` enforcement, zero CORS middleware, zero `TrustedHostMiddleware`/loopback `Host` check, and zero security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
   - Proven live on `:8103`: simple cross-origin `POST /api/disarm` and `POST /api/usb/baseline` (`Origin: https://example.invalid`, `Content-Type: text/plain`) returned **`HTTP 200 OK`** and executed state changes. Any untrusted web tab can similarly invoke `POST /api/lockdown` (`loginctl lock-session`), `/api/clear_faces`, `/api/arm`, `/api/test_voice/*`, or `control/panel.py`'s `POST /api/deactivate` on `:8150`.
   - Proven live on `:8103`: `Host: evil.example:8103` returned **`200 OK`** on `/health`, `/api/settings`, and `POST /api/disarm` — allowing DNS-rebinding pages full read access to live webcam `/video_feed`, `/api/export_dossier`, and `/api/settings`. Conversely, legitimate Studio loopback origin `http://127.0.0.1:3000` receives zero `ACAO` (`OPTIONS` → `405`).
2. **P0 — Proven Symlink Path Traversal Arbitrary File Read (`web/server.py:251-256`)**:
   - `get_intruder_image(filename)` computes `filepath = INTRUDERS_DIR / filename` and serves `FileResponse(str(filepath))` without calling `filepath.resolve().is_relative_to(INTRUDERS_DIR.resolve())`, rejecting symlinks (`filepath.is_symlink()`), or restricting to `.jpg` regular files.
   - Proven live: `GET /api/intruders/sym_escape.jpg` returned **`HTTP 200 OK`** (`19 B`, `CANARY_SECRET_DATA`) reading a file outside `INTRUDERS_DIR`.
3. **P0 — Proven Stored/Reflected HTML Injection & DOM XSS (`engine/forensic_dossier.py:108-242`, `web/static/js/app.js:200-216,276-297,376,579-584`)**:
   - `generate_html_report()` interpolates `s['filename']`, `e['category']`, `e['message']`, `dossier['operator']`, and `rf['estimated_room_dimensions']` directly into raw HTML f-strings without `html.escape()` (proven: `dossier_html_xss_unescaped: true`).
   - `web/static/js/app.js` injects ambient Wi-Fi SSIDs (when OPSEC is off), OUI vendors, event messages, and snapshot URLs into `.innerHTML` with zero escaping (`lines 200, 276, 376, 579`). A nearby rogue AP broadcasting an XSS payload in its SSID achieves JavaScript execution in the Sentinel dashboard and exported forensic HTML report.
4. **P0 — Unbounded `2 MiB` Request Body, Negative Scan Interval Crash & Webhook SSRF (`web/server.py:129-156,231-235`, `engine/sentinel.py:275-305`)**:
   - Zero `MAX_BODY_BYTES` middleware: `POST /api/settings` accepted a **`2,097,172 B`** JSON payload (`HTTP 200 OK`), persisted it to `settings.json`, echoed `2,098,126 B`, and triggered cloud `edge_tts` synthesis.
   - `SettingsUpdate` defines zero numeric bounds (`ge`/`le`): `wifi_scan_interval_sec: -5.0` returned `200 OK` and crashes `time.sleep(-5.0)` in `engine/wifi_xray.py:597` (`ValueError: sleep length must be non-negative`).
   - `webhook_url` has zero scheme/host validation: `http://169.254.169.254/latest/meta-data/` returned `200 OK` and is dispatched via `httpx.post` (`engine/sentinel.py:284-301`), enabling SSRF against loopback/LAN/metadata services.
5. **P1 — Broken Systemd Unit, `package.json` Static Trap, `0.0.0.0` Saved Bind & Missing ZothOS Chroot Packaging (`service/anderson-sentinel.service:7-8`, `package.json:12-13`, `~/NullAITech/zoth-os/`)**:
   - `service/anderson-sentinel.service:7-8` writes `WorkingDirectory=~/NullAITech/anderson-security-sentinel` and `ExecStart=... ~/NullAITech/.../run.py --port 7890` — systemd rejects unexpanded `~` paths, targets the wrong port (`7890` vs `8103`), and omits hardening/resource limits (`KillMode=control-group`, `MemoryMax`, `NoNewPrivileges`, `PrivateTmp`).
   - `package.json:12-13` sets `"start"` and `"serve"` to `"python3 -m http.server 8103 --directory public"` (a static trap that kills all `/api/*`, `/ws`, and `/video_feed` endpoints).
   - Host `~/.config/anderson_security/settings.json` contains `"web_host": "0.0.0.0"`, which exposes the unauthenticated camera feed and `/api/lockdown` on all LAN interfaces if started via `run.py` without `--host 127.0.0.1`.
   - Zero `/opt/anderson-security-sentinel` installation or chroot systemd unit exists in `~/NullAITech/zoth-os/config/includes.chroot/`, while stray `__pycache__/*.pyc` files sit in `config/includes.chroot/usr/local/bin/__pycache__/`.
6. **P1 — Studio On-Demand Auto-Spawn Against Live Webcam (`~/NullAITech/zoth-studio-v2/server/studio-api.mjs:234,261`)**:
   - `studio-api.mjs:234` carries a stale alias `'anderson-security-sentinel': 'sentinel-security-engine'` (non-existent dir, falls through to `repo`). When `/tools/anderson-security-sentinel` is opened while `:8103` is idle, Studio's daemon pool automatically launches `server.py` against the real user `HOME`, silently activating `/dev/video0` webcam capture without explicit user opt-in!

### Level 2 — User/Operator & Ecosystem Integration Workflows

1. **P1 — Runtime `AttributeError` Crash on Armed RF Disturbance (`engine/sentinel.py:164` vs `engine/voice_synth.py`)**:
   - `sentinel.py:164` calls `self.synth.play_sfx("sonar_ping")`, but `VoiceSynthesizer` defines **no `play_sfx()` method** — raising an uncaught `AttributeError` inside `_on_wifi_xray_event()` whenever through-wall RF motion triggers while armed.
2. **P1 — Broken Optical-to-RF Sensor Fusion Key Mismatch (`engine/sentinel.py:329` vs `engine/detector.py:163`)**:
   - `detector.detect_and_recognize()` returns `"box": [x, y, bw, bh]`, while `sentinel._sentinel_loop()` reads `primary.get("bbox")`, causing `calibrate_optical_ground_truth()` to never execute.
3. **P1 — Broken CLI `xray` / `dossier` Subcommands & Fake Braille TUI (`/usr/local/bin/anderson-security-sentinel:95-118`, `bin/anderson-security-sentinel-tui`)**:
   - `xray` reads `scanning`, `disturbance_pct`, `estimated_room_m`, `vrti`, `building_perimeter.summary` instead of actual API keys (`active`, `disturbance_index`, `room_bounds`, `tomography_grid`, `building_perimeter.footprint_sqm`).
   - `dossier` reads `system_posture`, `biometric_engine`, `hardware_perimeters` instead of `system_state`, `chain_of_custody`, `hardware_security`, `cryptographic_seal`.
   - `anderson-security-sentinel-tui` prints synthetic sine-wave metrics (`AST/Engine Latency (ms)`, `canvasui-html-effects`, `-14.0 LUFS`) completely disconnected from `:8103`.
4. **P1 — Zoth Studio v2 Wrong Component, Wrong Repo URL & Wrong Execution Type (`RealToolWorkspacePage.jsx:232,440`, `ToolsPage.jsx:336`, `ArsenalPage.jsx:51`, `toolsData.js:570`)**:
   - `RealToolWorkspacePage.jsx:232` maps `'anderson-security-sentinel'` to `AttackSurfaceSentinelGodModeTool` (a static Ross Anderson CVE/UFW manifest parser with zero `:8103` API integration), while `WebGPUToolWorkstation.jsx:1905` (`AndersonSentinelWorkstation`) sits unreachable.
   - Three files (`RealToolWorkspacePage.jsx:440`, `ToolsPage.jsx:336`, `ArsenalPage.jsx:51`) override `tool.github` for `'anderson-security-sentinel'` to `https://github.com/NullAITech/zoth-studio-v2`, breaking `git clone` and `Get Tool Repository` links.
   - `toolsData.js:570` sets `executionType: 'browser'`, causing Studio to declare `"✓ Runs 100% in your browser — no local install or backend required"` for a local Python hardware daemon.
5. **P2 — Headless Camera Log Flood, False-Positive Printer Camera & Cloud `edge_tts` Import Side Effect (`engine/camera_stream.py:56-60`, `engine/surveillance_scanner.py:86`, `engine/voice_synth.py:17,22`)**:
   - `CameraStream._capture_loop()` has no exponential backoff when the camera is missing/unplugged, flooding `1,149` OpenCV error lines per minute.
   - `CAMERA_OUI_DATABASE` (`surveillance_scanner.py:86`) labels HP Wireless Direct printers (`4a:ea:62`) as `SURVEILLANCE CAMERA (OUI MATCH)`, producing false-positive red alerts (`1 CAMS DETECTED` on live host).
   - `web/server.py:13` instantiates `AndersonSentinel()` at import time, immediately spawning `VoiceSynthesizer.precache_standard_phrases()` outbound cloud calls to Microsoft `edge_tts` (and re-spawning them on every `POST /api/settings`, even when `tts_engine == "espeak"`!).

### Level 3 — Engineer, Code Quality, Tests & Repo Hygiene

1. **P1 — `45 MB` `public/` Bloat, Leftover `.bak`/Screenshots & Missing `NullAITech` Remote (`public/assets/`, `engine/wifi_xray.py.bak`, `shots/`, `shots-therm/`)**:
   - `public/assets/` consumes **`44 MB`** across `84` tracked files including **`59` `.glb` files** (`gpu-blender-v1.glb`–`v57.glb`, `gpu-artifact.glb`, `gpu-blender-totem.glb`), `gpu-showreel-30s.mp4`, `gpu-ad-15s.mp4`, `gpu-showreel-sfx.wav`, `gpu-showreel.webm`, and `gpu-hero-4k.png` — none referenced by `web/templates/index.html` or `public/index.html`!
   - Untracked/leftover `engine/wifi_xray.py.bak` (`17.7 KB`) and tracked `shots/` (`80 KB`) + `shots-therm/` (`264 KB`) pollute the repo root; `.git` has swelled to `62 MB`; only `origin` (`1nc0gn30`) is configured (no `NullAITech` remote).
2. **P1 — Hardcoded Personal Data, Profanity & Zero API/Security Tests (`engine/config.py:29,54`, `engine/bluetooth_scanner.py:4,18,60,116`, `tests/test_core.py`)**:
   - Hardcoded personal Bluetooth MAC address and personal phone model (`Pixel 10 Pro`) appear in tracked source and frontend UI (`web/templates/index.html:406`, `web/static/js/app.js:413,444`).
   - Default `intruder_phrase` embeds profanity (`config.py:29`, `sentinel.py:239,399`, `voice_synth.py:27`, `web/templates/index.html:427`).
   - Only `9` unit tests exist (`tests/test_core.py`); zero FastAPI `TestClient` tests cover routes, WebSockets, security headers, CORS/Host, path traversal, body limits, or dossier XSS escaping.
3. **P2 — Version Drift, Deprecated FastAPI/Pydantic APIs & Sync MJPEG Thread Exhaustion (`web/server.py:5-6,15,49,55,72-77,233`)**:
   - Three conflicting versions (`2.5.0`, `2.4.0`, `0.1.0`); duplicate `Response` import (`lines 5-6`); deprecated `@app.on_event("startup"/"shutdown")` (`lines 49, 55`) and `.dict()` (`line 233`); infinite sync `generate_mjpeg_stream()` using `time.sleep(0.033)` pins a Starlette threadpool worker per viewer.

### Level 4 — Operator UI, Visual Craft, Dual-Theme & Studio Surface

1. **P1 — Zero Dual-Theme Light Mode & Dark-Only Studio God-Mode Deck (`web/templates/index.html`, `web/static/css/style.css`, `control/ui.html`, `AttackSurfaceSentinelGodModeTool.jsx`)**:
   - `:8103/` has zero Editorial Ivory Light Mode or theme toggle (`rgb(5, 8, 10)` in both light and dark captures); `control/ui.html` is white-only with no dark mode; Studio's `AttackSurfaceSentinelGodModeTool` renders a dark-only panel inside Studio Light Mode with truncated canvas labels (`127.0.0.1:11434 (O`, `tailscale0:41641 (`).
2. **P1 — Severe Mobile `<44 px` Tap-Target Failures & Duplicate Support Bars (`web/templates/index.html:108-113,580`, `public/index.html:219-223,484-486`)**:
   - **`44 / 50` (`88%`)** interactive elements on `:8103/` mobile and **`24 / 24` (`100%`)** on `/public/index.html` mobile fall below the `44×44 px` minimum touch target (`21–38 px`).
   - Both `:8103/` and `/public/index.html` render **duplicate** Stripe Coffee and Solana Tip links (`stripeLinks: 2, solanaLinks: 2`), and `:8103/` embeds a recursive `Open Zoth Studio God-Mode ↗` link that renders inside Studio's own iframe.
3. **P1 — Broken `/public/index.html` Mount, Live Camera HUD Overlap & Studio Iframe Clipping (`web/server.py:23-24`, `engine/detector.py:236-241`, `web/static/css/style.css`)**:
   - Serving `public/` at `/public` breaks all `7` root-relative CSS/JS links (`404 Not Found`), leaving `/public/index.html` unstyled when accessed via `:8103`.
   - `detector.py:236-241` draws `ANDERSON SENTINEL // ARMED // ACTIVE SECURITY` at `(30, 40)` and `DEFCON 5 // PERIMETER CLEAR` at `(w - 280, 40)` (`x = 360` on `640px` frames), causing visible text overlap on the live camera feed.
   - Inside Studio's embedded `:8103` iframe, right-hand sidebar elements (`REFRESH` button and log text) clip at the right edge.
4. **P1 — Broken Brand Banners, Misnamed OG Image & Outbound CDN/Font Egress (`banner.png`, `public/assets/banner.png`, `public/og-banner.jpg`, `web/templates/index.html:7-9`, `public/index.html:24-26`, `control/ui.html:8-10`, `/docs`)**:
   - `banner.png` and `public/assets/banner.png` (`1200×630`) contain zero text, a jagged seam, a black icon square cutout, and 50% blank right half; `icon.png` has a white circular halo inside a black square; `public/og-banner.jpg` is a misnamed PNG (`1200×624`).
   - All HTML surfaces pull `fonts.googleapis.com` / `fonts.gstatic.com`, and FastAPI `/docs` pulls `cdn.jsdelivr.net` + `fastapi.tiangolo.com`, breaking offline/zero-egress guarantees (`public/index.html:79`).

### Level 5 — Readability, API Contract Fidelity, Docs & CLI Discoverability

1. **P1 — Fabricated MCP Tool & Broken Quickstart in Studio Docs (`~/NullAITech/zoth-studio-v2/src/data/toolsDocumentation.js:928-962`)**:
   - Documents non-existent MCP tool `sentinel_scan_rf`, broken `python3 engine/sentinel.py --port 7890 --accuracy high` (`engine/sentinel.py` has no `__main__` entrypoint), wrong `git clone https://github.com/NullAITech/zoth-studio-v2.git`, and unimplemented Tailscale auth on `:7890`.
2. **P1 — 3-Way Divergent CLI Surface & `README.md` / Contract Drift (`README.md:42,87`, `web/templates/index.html:13-63`, `public/index.html:503-505`)**:
   - Three divergent `anderson-sentinel` scripts exist across `~/.local/bin`, `/usr/local/bin`, and `bin/` with incompatible subcommands and PID files (`daemon.pid` vs `sentinel.pid`).
   - `README.md:42` references non-existent `engine/bluetooth_guard.py`; `README.md:87` documents `vision_mode: optical` (silently ignored by `sentinel.py:209`); `HEAD /health` returns `405`; `web/templates/index.html` lacks OpenGraph/Twitter meta tags and attributes JSON-LD creator to `"1nc0gn30"` instead of `"Neal Frazier"` / `"Neal Frazier Tech"`; `public/index.html:503-505` tutorial describes a port scanner instead of biometric/RF perimeter defense; `public/index.html:97-170` retains dead `.sales-funnel-banner` CSS.

---

## 4. Prioritized Remediation Blueprint (`v2` Backlog)

### P0 — Critical Security, Crash & Traversal Blockers
1. **Loopback Security Middleware (`web/server.py` & `control/panel.py`)**:
   - Add pure ASGI `LoopbackSecurityMiddleware` enforcing: (a) strict loopback `Host` allowlist (`127.0.0.1`, `localhost`, `[::1]` with optional numeric port → `403` JSON on `Host: evil.example:*`); (b) strict loopback `Origin` allowlist on `OPTIONS`, `GET`, `POST`, and `WS` (exact scheme + loopback host + numeric port, rejecting `https://example.invalid` and port-suffix spoofs like `http://127.0.0.1:8103.example.invalid` with `403`, emitting `Vary: Origin`, `allow_credentials=False`, while cleanly allowing `http://127.0.0.1:3000` for Studio); (c) CSRF protection requiring same-origin or allowed loopback `Origin`/`Referer` (or explicit `X-Sentinel-Action: 1` / opt-in `ANDERSON_API_TOKEN`) on all mutating `POST` routes (`/api/arm`, `/api/disarm`, `/api/lockdown`, `/api/clear_faces`, `/api/enroll`, `/api/usb/baseline`, `/api/settings`, `/api/test_voice/*`, and `control/panel.py` `POST /api/*`); (d) security response headers (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`); (e) streaming `MAX_BODY_BYTES` cap (`64 KiB` for settings/control JSON → `413 Payload Too Large`).
2. **Eliminate Path Traversal, XSS, SSRF & Negative-Interval Crashes**:
   - Harden `GET /api/intruders/{filename}`: reject `..`, path separators, non-`.jpg` names, symlinks (`is_symlink()`), and verify `filepath.resolve().is_relative_to(INTRUDERS_DIR.resolve())`.
   - Escape **all** interpolated fields in `engine/forensic_dossier.py:generate_html_report()` via `html.escape(..., quote=True)` and replace all dynamic `.innerHTML` sinks in `web/static/js/app.js` and `public/js/standalone_app.js` with `textContent` / DOM builders (or strict `escapeHtml()`).
   - Add strict Pydantic `Field(ge=..., le=...)` validation on `SettingsUpdate` (`wifi_scan_interval_sec >= 1.0`, `similarity_threshold` in `[0.1, 0.99]`, bounded phrase lengths `<= 240` chars, strict `https://` public-host `webhook_url` validator blocking loopback/RFC1918/link-local `169.254.0.0/16` SSRF).
   - Fix `engine/sentinel.py:164` (`VoiceSynthesizer.play_sfx()` implementation or safe helper) and `engine/sentinel.py:329` (`primary.get("box")`).

### P1 — Engine Reliability, Studio Integration, CLI/Systemd Parity & Repo Hygiene
3. **Engine & Headless Hygiene**:
   - Move `AndersonSentinel()` lifecycle into FastAPI `lifespan` (no import-time side effects or `edge_tts` cloud calls when `tts_engine == "espeak"` or offline); convert `generate_mjpeg_stream()` to `async def` with `await asyncio.sleep(0.033)`; add exponential backoff (`1s → 30s`) in `CameraStream._capture_loop()` when camera is absent; support `HEAD /health` (`200`, `0 B`); normalize `vision_mode` (`"optical"` alias for `"normal"`, reject invalid modes with `422`); remove HP printer OUI `4a:ea:62` from `CAMERA_OUI_DATABASE`; remove hardcoded personal MAC / phone model and profanity defaults from source (`trusted_bluetooth_macs: []`, professional default phrases).
4. **Unify CLI, Braille TUI, Systemd & ZothOS Packaging**:
   - Unify `anderson-security-sentinel` and `anderson-sentinel` across repo `bin/`, `~/.local/bin/`, `/usr/local/bin/`, and `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/` (4-way SHA-256 parity; remove `~/.local/bin/anderson-sentinel` shadowing divergence; fix `xray` and `dossier` JSON keys; fix `"pid": null` JSON type; resolve `/opt/anderson-security-sentinel` with fallback to `~/NullAITech/anderson-security-sentinel`).
   - Replace the fake sine-wave `anderson-security-sentinel-tui` with a live `:8103` Braille TUI reading real `/api/status`, `/api/wifi_xray`, `/api/usb_status`, `/api/bluetooth_status`, and `/api/export_dossier`.
   - Fix `service/anderson-sentinel.service` (`%h` / `/opt/anderson-security-sentinel`, `server.py --host 127.0.0.1 --port 8103`, hardening/limits) and package cleanly into `/opt/anderson-security-sentinel` + ZothOS chroot (deleting stray `usr/local/bin/__pycache__/*.pyc`).
   - Fix `package.json` `"start"`/`"serve"` to launch `python3 server.py --host 127.0.0.1 --port 8103`, unify version (`2.6.0`) across `package.json`, `pyproject.toml`, `FastAPI`, `forensic_dossier.py`, HTML, and CLI, add `NullAITech` git remote, purge `44 MB` unused `.glb`/video bloat from `public/assets/`, remove `engine/wifi_xray.py.bak`, `shots/`, and `shots-therm/`.
5. **Zoth Studio v2 Dedicated Integration**:
   - Build a dedicated `AndersonSentinelGodModeTool.jsx` wired to live `:8103` APIs (with offline preview fallback and opt-in daemon launch — never silently auto-activating `/dev/video0` on page visit!), replace `AttackSurfaceSentinelGodModeTool` at `RealToolWorkspacePage.jsx:232`, remove the hardcoded `zoth-studio-v2` repo override at `RealToolWorkspacePage.jsx:440`, `ToolsPage.jsx:336`, `ArsenalPage.jsx:51`, update `toolsData.js:570` (`executionType: 'hybrid'` or `'local-daemon'`), remove stale `'sentinel-security-engine'` alias in `studio-api.mjs:234`, and rewrite `toolsDocumentation.js:928-962` with accurate CLI/REST/WS specs (removing fabricated `sentinel_scan_rf` MCP claims unless a real MCP server is implemented).

### P2 — Dual-Theme Craft, Mobile Tap Targets, Brand Assets & Comprehensive `pytest` Suite
6. **Zero-Egress Dual-Theme UI & Mobile Craft**:
   - Ship Editorial Ivory Light (`#FAF7F0`) + Obsidian Dark (`#08080B`) toggle on `:8103/` (matching `light-mode-alchemist`), remove external Google Fonts and CDN Swagger (`/docs` offline explorer or `docs_url=None`), ensure **0 mobile `<44 px` tap-target failures**, deduplicate Coffee/Solana to a single clean bar/footer (`stripeLinks: 1, solanaLinks: 1`), hide the `Open Zoth Studio` link when embedded in an iframe (`window.self !== window.top`), fix right-edge iframe clipping, fix `detector.py:236-241` HUD text collision (`DEFCON` badge placement), fix `/public/index.html` relative asset paths + tutorial copy + dead `.sales-funnel-banner` CSS, and regenerate bespoke `banner.png`, `icon.png`, and `og-banner.jpg` (real JPEG).
   - Add OpenGraph/Twitter meta tags + `Neal Frazier` / `Neal Frazier Tech` JSON-LD creator/seller to `web/templates/index.html`, fix `README.md` (`bluetooth_scanner.py`, `normal`/`optical`), and expand `tests/` (`25+` offline `pytest` tests covering FastAPI security, traversal, XSS, bounds, SSRF, WS, dossier, USB/BLE, and CLI).


---

## 5. Post-Remediation (`v2.6.0`) Verification & Final Scorecard

### 5.1 Summary of Remediations Shipped (`v1` → `v2.6.0`)

- **L1 — Loopback ASGI Security, Path Traversal, XSS, SSRF & Packaging (`9.7 / 10`)**:
  - Shipped pure ASGI `LoopbackSecurityMiddleware` in `web/server.py` (and matching guard in `control/panel.py`): strict loopback `Host` allowlist (`localhost`, `127.0.0.1`, `[::1]`), strict parsed loopback `Origin` allowlist (`urllib.parse.urlparse`, rejecting `https://example.invalid` and port-suffix spoofs like `http://127.0.0.1:8103.example.invalid` with `403 JSON` on `OPTIONS`/`GET`/`POST`/`WS` with zero echoed `ACAO`, while allowing `http://127.0.0.1:3000` with exact `ACAO` + `Vary: Origin` and `allow_credentials=False`), CSRF defense on all mutating `POST` routes (blocking cross-site `text/plain` simple-POSTs & untrusted `Referer`, plus optional `ANDERSON_API_TOKEN` Bearer auth via `hmac.compare_digest`), streaming `128 KiB` `MAX_BODY_BYTES` (`413 Payload Too Large` JSON before reading full payloads into RAM), and security headers (`X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy: frame-ancestors 'self' http://127.0.0.1:3000 http://localhost:3000`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`).
  - Hardened `GET /api/intruders/{filename}` with strict `^[A-Za-z0-9._-]+\.jpg$` basename matching, symlink rejection (`is_symlink()`), and `resolve().is_relative_to(INTRUDERS_DIR.resolve())` (`sym_escape.jpg` → **`403 JSON`**, zero secret leak).
  - Escaped every interpolated field in `engine/forensic_dossier.py:generate_html_report()` via `html.escape(..., quote=True)` (`dossier_html_xss_unescaped: false`), and eliminated all dynamic `.innerHTML` sinks in `web/static/js/app.js` and `public/js/standalone_app.js` in favor of safe DOM builders (`createElement` + `textContent`).
  - Added strict Pydantic `Field(ge=..., le=...)` bounds, `max_length=240` phrase caps, and SSRF-blocking `https://` public-host `webhook_url` validation (blocking `169.254.169.254`, RFC1918, loopback, and non-HTTPS → **`422`**).
  - Supported `HEAD /health` (`200 OK`, `0 B`), replaced CDN `/docs`/`/redoc` with a zero-egress offline OpenAPI Explorer at `GET /docs`, fixed `package.json` `start`/`serve` to launch `server.py --host 127.0.0.1 --port 8103`, hardened `electron/main.cjs` (`sandbox: true`, clean child teardown), hardened `service/anderson-sentinel.service` (`/opt/anderson-security-sentinel`, `KillMode=control-group`, `NoNewPrivileges=yes`, `PrivateTmp=yes`, `ProtectSystem=strict`, `MemoryMax=768M`, `CPUQuota=150%`), synced `/opt/anderson-security-sentinel` + ZothOS chroot `/opt/` + chroot systemd unit, deleted stray chroot `usr/local/bin/__pycache__/`, and unified `anderson-security-sentinel` CLI & live `anderson-security-sentinel-tui` with **4-way identical SHA-256** (`934c7cb2…` CLI, `2cf4b4c8…` TUI) and clean relative symlinks (`anderson-sentinel`, `anderson`).
- **L2 — Runtime Engine, Live CLI/TUI, 4-Tool Stdio MCP & Studio Integration (`9.6 / 10`)**:
  - Implemented `VoiceSynthesizer.play_sfx()` (graceful no-op offline/headless, zero `AttributeError`), fixed Optical-to-RF fusion (`primary.get("box") or primary.get("bbox")`), moved `AndersonSentinel()` lifecycle into FastAPI `lifespan` (zero import-time `edge_tts` downloads), converted `generate_mjpeg_stream()` to `async def` with `await asyncio.sleep(0.033)`, added `1s → 30s` exponential backoff in `CameraStream._capture_loop()` (eliminating the `1,149` lines/min log flood), accepted `vision_mode: "optical"` as an alias for `"normal"` while rejecting invalid modes with `422`, and removed HP printer OUI `4a:ea:62` from `CAMERA_OUI_DATABASE` (`cameras_count: 0`).
  - Shipped real zero-dependency 4-tool JSON-RPC 2.0 stdio MCP server (`engine/mcp_server.py` / `anderson-security-sentinel mcp`) exposing `sentinel_status`, `sentinel_scan_rf`, `sentinel_perimeter`, and `sentinel_dossier`.
  - Fixed CLI `xray` & `dossier` JSON keys, replaced the fake sine-wave TUI with a live `:8103` Braille telemetry TUI, shipped dedicated dual-theme `AndersonSentinelGodModeTool.jsx` in Zoth Studio v2 wired directly to live `:8103` APIs, fixed Studio `studio-api.mjs` stale alias + hardware-camera opt-in safety (`probeOnly` / `optIn` guard so browsing Studio never silently activates `/dev/video0`), and removed hardcoded `zoth-studio-v2` repo overrides across `RealToolWorkspacePage.jsx`, `ToolsPage.jsx`, and `ArsenalPage.jsx`.
- **L3 — Code Quality, Repo Hygiene & `29 / 29` Offline `pytest` Suite (`9.6 / 10`)**:
  - Unified version to **`2.6.0`** across `package.json`, `pyproject.toml`, `web/server.py`, `engine/forensic_dossier.py`, HTML, CLI/TUI, MCP, and `zoth-studio-v2`.
  - Purged **`44 MB`** unused `public/assets/gpu-*` + `scenes_30s/` + `sovereign-upgrade.js` (`public/` reduced from `45 MB` to **`572 KB`**), removed `engine/wifi_xray.py.bak`, `shots/`, and `shots-therm/`, updated `.gitignore`, added `NullAITech` remote, removed hardcoded personal MAC/phone model (`trusted_bluetooth_macs: []`), replaced default profanity phrase, and expanded offline `pytest` coverage from `9` to **`29 passed in 1.56s` (`0` warnings)**.
- **L4 — Dual-Theme Craft, Zero-Egress UI, Mobile Tap Targets & Bespoke Brand Assets (`9.6 / 10`)**:
  - Shipped Editorial Ivory Light (`#FAF7F0` / `#FFFFFF` / `#181613` / `#8C6A2E`) + Obsidian Dark (`#08080B`) dual-theme toggle on `:8103/`, `/public/index.html`, `control/ui.html`, and `AndersonSentinelGodModeTool.jsx`; removed all external Google Fonts / CDN requests (`externalReqs: []` on `:8103/`, `:8103/docs`, and `:8103/public/index.html`).
  - Achieved **`0` mobile `<44 px` tap-target failures** on `:8103/` (`50/50` pass at `390×844`) and `/public/index.html` (`23/23` pass at `390×844`), deduplicated Coffee/Solana links (`stripeLinks: 1, solLinks: 1` standalone; `stripeLinks: 0, solLinks: 0, studioLinks: 0` in `?embed=1`), fixed live camera HUD text collision (`detector.py:234-243`), fixed Studio iframe rendering & right-edge layout, fixed `/public/index.html` relative asset links + Light Mode header contrast, and regenerated bespoke `1200×630` `banner.png`, real JPEG `public/og-banner.jpg`, transparent `512×512` `icon.png`, `favicon.ico`, and `assets/hero-banner.svg`.
- **L5 — Documentation, OpenAPI & Contract Fidelity (`9.6 / 10`)**:
  - Rewrote `README.md` and `zoth-studio-v2/src/data/toolsDocumentation.js` (`v2.6.0`, accurate `bluetooth_scanner.py`, `normal`/`optical`, real `:8103` REST/WS API, real 4-tool stdio MCP, unified CLI/TUI, correct `1nc0gn30/anderson-security-sentinel` repo URL, `executionType: 'local-daemon'`), updated OpenGraph/Twitter/JSON-LD (`Neal Frazier` / `Neal Frazier Tech`), and replaced wrong port-scanner tutorial copy in `public/index.html`.

### 5.2 Executed Verification Evidence (`v2.6.0`)

| Check | Result |
| :--- | :--- |
| **Offline `pytest` (`anderson-security-sentinel`)** | **`29 passed in 1.56s` (`0` warnings)** — covers Host/Origin/CORS/CSRF, Bearer token, `128 KiB` `413`, WS guards, symlink traversal `403`, HTML dossier XSS escaping, bounds & SSRF `422`, `vision_mode` alias/`422`, `HEAD /health`, offline `/docs`, `play_sfx`, `"box"` fusion, HP OUI fix, 4-tool MCP, and CLI/TUI |
| **Isolated `:8103` Live Probes** | `HEAD /health` `200 (0 B)`, `Host: evil.example:8103` → `403`, evil/port-suffix `Origin` → `403` (`ACAO: null`), Studio `http://127.0.0.1:3000` → `200`/`204` exact `ACAO` + `Vary: Origin`, `text/plain` CSRF → `403`, `2 MiB` body → `413`, `-5.0` interval & `169.254.169.254` webhook → `422`, `sym_escape.jpg` → `403 (leaked: false)`, `cameras_count: 0`, CLI `xray`/`dossier`/`mcp` & TUI live online |
| **Opt-In Camera Safety & Teardown** | Studio `probeOnly` & page visit left `:8103` idle (`optInRequired: true`, zero `/dev/video0` auto-activation); temp `:8103` cleanly terminated (**`PORT_8103_IDLE_CONFIRMED: true`**) |
| **CDP & Visual Screenshot Verification (`read_file`)** | Inspected all regenerated brand assets (`banner.png`, `icon.png`) + `19` live screenshots across mobile/tablet/desktop Light & Dark (`:8103/`, `:8103/docs`, `:8103/public/index.html`, Studio `/tools/anderson-security-sentinel` live iframe & `AndersonSentinelGodModeTool` deck): `consoleErrs: []`, `externalReqs: []` on all daemon routes, `overflowPx: 0`, **`0` mobile `<44 px` tap-target failures** |
| **Zoth Studio v2 & ZothOS Gates** | Studio: `npm run build` PASS, `npm test` (`39/39` routes hydrated, `0` errors) PASS, `scan-secrets.sh` **`0 leaks`**, synced to `/opt/zoth-studio/` & `:3000` healthy · ZothOS: `12 passed`, `scan-secrets.sh` **`0 leaks`** |

### 5.3 Final Post-Remediation 5-Level Scorecard (`v2.6.0`)

| Level | Dimension | `v1` Baseline | `v2.6.0` Final | Status |
| :---: | :--- | :---: | :---: | :---: |
| **L1** | **System, Security, ASGI/Static Hygiene, Systemd & ZothOS Packaging** | `2.9 / 10` | **`9.7 / 10`** | **`PASS`** |
| **L2** | **User/Operator, Live CLI/TUI, 4-Tool MCP & Studio Workflows** | `4.4 / 10` | **`9.6 / 10`** | **`PASS`** |
| **L3** | **Engineer, Code Quality, `29` Offline `pytest` Tests & Repo Hygiene** | `3.6 / 10` | **`9.6 / 10`** | **`PASS`** |
| **L4** | **Operator UI, Dual-Theme Craft, Zero-Egress, Mobile Tap Targets & Brand Assets** | `3.8 / 10` | **`9.6 / 10`** | **`PASS`** |
| **L5** | **Readability, API/OpenAPI Contract Fidelity, Docs & CLI Discoverability** | `3.9 / 10` | **`9.6 / 10`** | **`PASS`** |
| — | **Weighted Composite** | `3.72 / 10` | **`9.62 / 10`** | **`PASS`** |

## 7. Post-Marathon Enhancement (`v2.7.0` — Disturbance Episode Log, 2026-12-01)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon feature; no locked score, verdict, or evidence row was modified.

- **Feature**: RF disturbance episode log — every through-wall event opens a `LIVE`
  badge with ticking seconds and closes into a timestamped history row (peak
  description + duration), kept in sync across the standalone `public/` bundle and
  the daemon-served `web/static/` mirror.
- **Surfaces**: `engine/disturbance_episodes.py` (`extract_episodes`, pure stdlib) +
  `tests/test_disturbance_episodes.py` (`6` tests); edge tracking + history render in
  `wifi_radar.js` (mirrored) + log strips in both HTML shells. Verified live against
  the real daemon during a genuine through-wall track (human target, 99.4% conf).
- **Verification**: triple-viewport CDP screenshots inspected (desktop / tablet /
  mobile, zero console errors); Studio v2 `dist/` rebuilt; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).


## 8. Post-Marathon Enhancement (`v2.8.0` — Shareable HUD State Links, 2026-12-01)

Locked `v2.6.0 → v2.7.0` scorecard above is unchanged. This section records a
strictly additive post-marathon feature; no locked score, verdict, or evidence
row was modified.

- **Feature**: Shareable HUD State Links — a `COPY HUD LINK` control in the
  Netlify shell's optics header copies a `?optics=&radar=&tab=` URL; opening it
  replays the exact HUD state via a one-shot `applyHudFromURL()` (runs inside
  `setupEventHandlers()`, optics/radar/tab each checked against an allowlist,
  unknown values ignored). Copy confirmation uses the existing `showToast`
  with an `execCommand` fallback. All DOM writes use existing setters /
  `textContent` — zero new `innerHTML` sinks (file count stays at the 1
  pre-existing code comment; the daemon `web/` shell is untouched — parity is
  the queued next step, since its `setOpticsMode` POSTs to `/api/vision_mode`
  and must not fire on page load).
- **Fixes**: Unified four runtime version sources stuck at `2.6.0` while the
  release stood at `2.7.0` (`web/server.py`, `control/panel.py`,
  `engine/forensic_dossier.py`, `engine/mcp_server.py`, both `bin/` wrappers)
  plus the JS dossier export stamp, all advanced to `2.8.0` alongside
  `package.json` / `pyproject.toml` / `public/index.html` / `web/templates` /
  `README.md` (third-party `package-lock.json` pins untouched).
- **Tests**: `tests/test_hud_links.py` (`6` tests) pins the Share wiring, the
  once-guard + init hook, allowlist validation, every serialized key against a
  real control ID in both shells' HTML, the no-new-`innerHTML` rule, and the
  `2.8.0` pins (including both forensic-export stamps); `README.md` documents
  the URL contract.
- **Verification**: `41/41` pytest pass (the version asserts now check the real
  runtime `2.8.0`, closing the metadata/runtime drift); static staging (no live
  `:8103` exists) proved `?optics=thermal&radar=heatmap&tab=building` end to
  end (THERMAL FLIR + HEATMAP chips active, building panel visible, ironbow
  silhouette rendered); triple-viewport Playwright captures (`390×844`,
  `834×1112`, `1440×900`) inspected — `0` console errors, `0` external
  requests, `overflowPx: 0` on all three; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

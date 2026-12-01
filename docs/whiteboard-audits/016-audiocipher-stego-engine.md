# Whiteboard Verification Audit — #016 `audiocipher-stego-engine` (AudioCipher Stego Studio)

## 1. Header Metadata & 5-Level Scorecard

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#016` — `audiocipher-stego-engine` (**AudioCipher Stego Studio**) |
| **Audit Mode** | **Read-Only Baseline Audit (`v1`)** — zero source edits to `~/NullAITech/audiocipher-stego-engine`, `~/NullAITech/zoth-os`, or `~/NullAITech/zoth-studio-v2` source code. Only this dossier and `INDEX.md` were written. All REST, CORS/Origin, DNS-rebinding `Host`, body-cap, crash/fuzz, path-traversal, round-trip audio/crypto, MCP stdio, and CLI probes ran against a **temporary isolated daemon** (`server.py --host 127.0.0.1 --port 8096`), cleanly terminated on exit (`PORT_8096_IDLE_CONFIRMED: true`). Live Zoth Studio `:3000` (`pid=912812`) preserved untouched. |
| **Audit Start (EST / UTC)** | `2026-11-26 05:55:37 EST` / `2026-11-26 10:55:37 UTC` |
| **Audit Completion (EST / UTC)** | `2026-11-26 06:01:30 EST` / `2026-11-26 11:01:30 UTC` |
| **Git State & Remotes** | `~/NullAITech/audiocipher-stego-engine`: `3429ee3c7bfcf7b8f96b4ad0ba99fdbb35772166` (`3429ee3`), clean working tree, dual remotes configured: `origin` → `https://github.com/1nc0gn30/audiocipher-stego-engine.git` + `nullai` → `https://github.com/NullAITech/audiocipher-stego-engine.git` · `~/NullAITech/zoth-studio-v2`: `1f2a963615c6b8a3e0256453df727840a7f7551f` (`1f2a963`) · `~/NullAITech/zoth-os`: `897bec408eaeefdee0b9b2ae0f725c72fad59fb6` (`897bec4`) |
| **Isolated `:8096` Lifecycle** | `server.py --host 127.0.0.1 --port 8096` (`PID 921583`, cold boot **`127 ms`**, RSS **`23,268 KB` / `22.7 MB`**) — cleanly terminated after all probes and screenshots. *(Note: browsing Studio `/tools/audiocipher-stego-engine` while `:8096` was idle triggered Studio's on-demand pool to auto-spawn `PID 923811`; `PID 923811` was cleanly terminated and `PORT_8096_IDLE_CONFIRMED: true` re-verified.)* |
| **Runtime Stack** | Python `3.12.13` (`/opt/zothos-ai-env/bin/python3`), 100% Python stdlib (`http.server.ThreadingHTTPServer`, `wave`, `hashlib`, `hmac`, `zlib`, `math`), JSON-RPC 2.0 stdio MCP server (`9` tools), client-side Web Audio + Web Crypto HTML workstation (`public/index.html`), optional Electron desktop wrapper (`electron/main.cjs`) |
| **Observed Versions (Aligned)** | **`2.5.0`** consistently across `package.json`, `pyproject.toml`, `src/audiocipher_stego_engine/__init__.py`, `cli.py`, `mcp_server.py`, `ui_server.py`, `server.py`, `README.md`, `toolsData.js`, and `/usr/local/bin/audiocipher-stego-engine` |
| **Automated Test Results (`v1`)** | `PYTHONPATH=src python3 -m pytest -v tests`: **`66 passed in 3.05s`** across all `13` test files (`test_acoustic_modem.py`, `test_cli.py`, `test_compat.py`, `test_crypto_core.py`, `test_mcp_server.py`, `test_origin_guard.py`, `test_parity_stego.py`, `test_spectrogram.py`, `test_static_traversal.py`, `test_steganalysis.py`, `test_stego_engine.py`, `test_ui_server.py`, `test_wav_codec.py`). |
| **Overall Verdict (`v1`)** | **`4.60 / 10` — `NEEDS FIX`** |

### 5-Level Verification Scorecard (`v1` Baseline)

| Level | Dimension | Score | Status | Primary Root Causes |
| :---: | :--- | :---: | :---: | :--- |
| **L1** | **System, Security, HTTP/Crypto Hygiene, Systemd & ZothOS Packaging** | **`3.4 / 10`** | `NEEDS FIX` | **P0 Proven `Origin` Guard Bypass (`ui_server.py:131-147`)**: `Origin: http://127.0.0.1:8096.example.invalid` bypassed `_is_local_origin()` (Python `urlparse().hostname == "127.0.0.1"` without checking `u.port`), returning **`204`** on `OPTIONS`, **`200`** on `GET`, and **`200 OK`** on `POST /api/encrypt` while **reflecting `Access-Control-Allow-Origin: http://127.0.0.1:8096.example.invalid`**. Missing `Vary: Origin`. **P0 Proven DNS Rebinding (`Host` Unchecked)**: `Host: evil.example:8096` returned **`200 OK`** across `GET /health`, `GET /api/diagnostics`, and `POST /api/encrypt`. Zero security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` all absent). **P0 Proven Unbounded `2 MiB` POST + `12/14` Malformed POSTs Drop TCP Socket (`ui_server.py:243-448`)**: `POST /api/encrypt` accepted `2,097,167 B` (`HTTP 200 OK`, echoed `2,796,382 B` in `503.28 ms`); malformed `Content-Length: abc`, non-dict JSON (`[]`, `null`), invalid base64/WAV, `baud_rate: 0`, Nyquist-exceeding `mark_freq`, and bad `wpm` all crashed handler threads (`RemoteDisconnected` / `0 B` closed socket). **P0 Crypto Key Reuse & Weak KDF (`crypto_core.py:29,41,62,84`)**: same 256-bit `audio_key` reused for both HMAC-CTR keystream AND authentication MAC; PBKDF2 uses only `10,000` rounds. **P0 Static Prefix Bug, Soft-200 `/api/*` Fallback & `HEAD` `501` (`ui_server.py:195-231`)**: `target_file.startswith(public_dir)` omits `os.sep` and `Path.resolve().is_relative_to()` / symlink check; `GET /api/nonexistent_route_xyz` returns **`200 OK`** (`text/html`, obsolete `EMBEDDED_STUDIO_HTML`); `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, `/og-banner.jpg` served as `text/html`; `HEAD /health` → `501`. **P1 Missing `/opt` Package, Zero Systemd Unit, 3-Way Divergent `.desktop` Files & Port `:8096` Collision**. *(Credit: zero-dep stdlib `127 ms` boot / `22.7 MB` RSS; fresh 16B salt & IV; Encrypt-then-MAC with `hmac.compare_digest`; foreign origins `https://example.invalid` & `null` blocked with `403` on `POST`; atomic writes in `compat.py`.)* |
| **L2** | **User/Operator & Ecosystem Integration Workflows** | **`5.4 / 10`** | `NEEDS FIX` | All `6` live backend workflows verified end-to-end on `:8096` (`encrypt→decrypt` + wrong-dB/tamper rejection, LSB `embed→extract` + `steganalysis` `99.5%` vs `0%` clean, ITU Morse WAV, DTMF Goertzel `18005550199#`, audible `21.37 dB` & ultrasonic `36.38 dB` BFSK CRC-16 roundtrips), plus `9` working MCP stdio tools and passing host CLI (`--status --json`, `--version`, `doctor`, `test-self`). **Degraded by**: (1) **3-Way Wire-Format Incompatibility**: backend (`crypto_core.py` HMAC-CTR+HMAC) vs standalone `public/index.html` (AES-256-GCM) cannot decrypt each other's blobs; Studio `AudioCipherGodModeTool.jsx` (`ZOTHSTEG` + BE len, no CRC32) cannot interoperate with backend/standalone (`STEG` + LE len + CRC32); browser BFSK (`public/index.html:1579-1594`) omits `0x55`/`0x7E` framing & CRC-16, incompatible with `acoustic_modem.py`; (2) **Live MCP Crash on Non-Dict JSON-RPC (`mcp_server.py:502`)**: `[]` crashes `audiocipher mcp` (`rc=1`, `AttributeError`) and missing tool args return raw `KeyError` (`-32603`) instead of `-32602`; (3) **Fake Braille TUI & Drifted `--status` Flag** (`bin/audiocipher-stego-engine-tui --status` exits `rc=2`, renders synthetic sine-wave metrics with zero `:8096` data); (4) **Studio God-Mode Deck** only implements LSB stego (missing 5 of 6 modes, unused `passphrase` state, zero `:8096` API wiring), absent from `workstations.js`, and misclassified `executionType: 'browser'` while Studio auto-spawns `:8096`. |
| **L3** | **Engineer, Code Quality, Tests & Repo Hygiene** | **`5.2 / 10`** | `NEEDS FIX` | Clean zero-dep Python package (`src/audiocipher_stego_engine/`), aligned `2.5.0` version across all manifests, dual Git remotes (`origin` + `nullai`), and **`66 / 66` passing `pytest` tests (`3.05s`)** across `13` suites. **Degraded by**: (1) **`44 MB` `public/assets/` Bloat (`82` unused tracked files including `59` `.glb` Blender meshes + `.mp4`/`.webm`/`.wav` showreels)** swelling `.git` to `24 MB`, plus unreferenced `public/atelier.css`, `public/zoth-theme.css`, and `public/og-banner.jpg` (misnamed PNG embedding ComfyUI `flux1-schnell-fp8.safetensors` prompt metadata); (2) **Security & Contract Test Gaps**: `test_origin_guard.py` misses port-suffix spoofs & `OPTIONS`/`Host` checks; `test_ui_server.py` misses `decrypt`/`stego`/`steganalysis`, `413` caps, malformed/non-dict JSON, invalid WAV/base64, `HEAD`, and `/api/*` `404`; `test_mcp_server.py` misses non-dict JSON-RPC & invalid args; (3) **Dead Paywall/Funnel CSS & 60-Key `localStorage` Shim** (`public/index.html:156-258,563-619,694-705`) + obsolete `EMBEDDED_STUDIO_HTML` fallback (`ui_server.py:38-117`). |
| **L4** | **Operator UI, Visual Craft, Dual-Theme & Studio Surface** | **`4.2 / 10`** | `NEEDS FIX` | Zero console errors (`errors: []`), `overflowPx: 0`, `imgsMissingAlt: 0`, `depayLinks: 0`, `blurLocks: 0` across all `14` visually inspected screenshots + `5` brand assets; `:8096/` opens directly into a functional multi-mode studio with live oscilloscope & Goertzel FFT visualizer. **Degraded by**: (1) **Zero Light Mode on `:8096/`** (pixel-identical `rgb(8, 8, 11)` in Light & Dark, no theme toggle; dark iframe clashes inside Studio Editorial Ivory Light Mode); (2) **Triple Coffee & Duplicate Solana Support Links** (`stripeLinks: 3, solanaLinks: 2` on `:8096/`, `stripeLinks: 3` on Studio Deck) plus `3` stacked top bars on `:8096/`; (3) **Severe Tap-Target & Heading Failures**: `14 / 19` (`73.7%`) mobile controls `<44 px` (`15–37 px`) and **`h1Count: 0`** on `:8096/`, plus `29 / 74` `<44 px` on Studio mobile; (4) **Studio Deck Light-Mode Contrast & Wrapping Defects**: neon `#14F195` `◎ Solana Tip` text unreadable on pale mint Light background; `PLAY CARRIER WAVE` and `SYNTHESIZE NEW CARRIER` wrap onto 2 lines breaking row button height parity; Studio hero clips `git clone ...` command behind `Copy CLI`; (5) **Broken Brand Assets & Outbound Font Egress**: `banner.png`/`public/banner.png` (`1200×630`) is 75% blank grid with a generic red plug/padlock and zero text; `icon.png`/`assets/icon.png` is a crude red plug icon; `public/og-banner.jpg` is a misnamed PNG with garbled AI gauge text; `assets/hero-banner.svg` states wrong `PORT :3000`; `public/index.html:78-80` loads Google Fonts (`4` outbound requests violating zero-egress claim). |
| **L5** | **Readability, API Contract Fidelity, Docs & CLI Discoverability** | **`4.8 / 10`** | `NEEDS FIX` | Accurate `README.md` (CLI, REST table, all `9` real MCP tools, valid Quickstart), valid `public/robots.txt`, `public/sitemap.xml`, `netlify.toml`, and JSON-LD `WebApplication` + `FAQPage`. **Degraded by**: (1) **Fabricated MCP Tool & Broken Quickstart in Studio Docs (`toolsDocumentation.js:2374-2409`)**: invents non-existent `mcpTool: "audiocipher_stego_engine_execute"` (`action: ["status","run","audit","export"]`) instead of the `9` real `audio_*` tools, and cites `audiocipher-stego-engine-tui --status` (which fails `rc=2` on repo `bin/`); (2) **Misleading UI & Schema Copy**: `public/index.html:748` says `"HKDF"` (actually PBKDF2), `line 877` claims `"CRC-16"` on browser BFSK (unimplemented in JS), `line 1756` claims `"WAV or MP3"` (WAV-only), `og:image`/`twitter:image` point to `512×512` `icon.png`, JSON-LD `creator.name` is `"1nc0gn30"` instead of `"Neal Frazier"` / `"Neal Frazier Tech"`, and `AudioCipherGodModeTool.jsx:661` displays legacy slug `AUDIOCIPHER-STEGO-VAULT`; (3) **Ecosystem Port `:8096` Collision** (`ConsensusPage.jsx:9,38`, `VaelorPage.jsx:41`, `UncommonTelemetryDeck.jsx:470`, `VectorSearchGodModeTool.jsx:38` claim `:8096` for Byzantine Quorum / Egress Sentinel) & truncated `.desktop` `Comment=` (`...ultrasonic BFSK air-ga`). |
| — | **Weighted Composite** | **`4.60 / 10`** | **`NEEDS FIX`** | **Remediate all P0/P1/P2 findings in `v2` pass to harden HTTP/crypto/MCP, align wire formats, purge 44 MB bloat, add Light Mode, and drive all 5 levels to `>= 9.0 / 10`.** |

---

## 2. Test Roadmap & Execution Log

### 2.1 Isolated `:8096` Lifecycle & `pytest` Baseline

- **Automated Test Suite (`PYTHONPATH=src python3 -m pytest -v tests`)**:
  - **`66 passed in 3.05s`** across `13` files: `test_acoustic_modem.py` (`10`), `test_cli.py` (`6`), `test_compat.py` (`5`), `test_crypto_core.py` (`3`), `test_mcp_server.py` (`5`), `test_origin_guard.py` (`2`), `test_parity_stego.py` (`3`), `test_spectrogram.py` (`4`), `test_static_traversal.py` (`9`), `test_steganalysis.py` (`6`), `test_stego_engine.py` (`4`), `test_ui_server.py` (`6`), `test_wav_codec.py` (`3`).
  - **Coverage Gaps**: `0` tests for port-suffix `Origin` spoofing, `Host` header DNS rebinding, `OPTIONS` preflight/`Vary: Origin`, `HEAD`, `MAX_BODY_BYTES`/`413`, non-dict JSON/invalid WAV/base64 handler crashes, unknown `GET /api/*` `404`, static MIME types, or non-dict JSON-RPC MCP requests.
- **Isolated `:8096` Boot & Teardown Proof**:
  - Booted `/opt/zothos-ai-env/bin/python3 ~/NullAITech/audiocipher-stego-engine/server.py --host 127.0.0.1 --port 8096` (`PID 921583`, cold boot **`127 ms`**, RSS **`23,268 KB` / `22.7 MB`**).
  - Teardown verified via `ss -tlnp`: **`PORT_8096_IDLE_CONFIRMED: true`** with ONLY `127.0.0.1:3000` (`pid=912812`) listening.

### 2.2 Level 1 & Level 2 — Live REST, Security, Round-Trip, MCP & CLI Probes

Full machine-readable probe transcript saved at `/tmp/whiteboard-audit-016/probes.json`:

| Probe | Target / Method | Observed Result |
| :--- | :--- | :--- |
| **Core GET Endpoints** (`/`, `/health`, `/api/health`, `/api/diagnostics`, `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, `/icon.png`, `/banner.png`, `/og-banner.jpg`) | `:8096` `GET` | All **`10 / 10` returned `HTTP 200 OK`** (`0.62–10.67 ms`). **Zero security headers** (`X-Frame-Options: null`, `X-Content-Type-Options: null`, `Referrer-Policy: null`, `Vary: null`). **Wrong MIME types (`ui_server.py:202-212`)**: `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, and `/og-banner.jpg` all served as **`text/html; charset=utf-8`**. |
| **Unknown `/api/*` & `HEAD`** | `GET /api/nonexistent_route_xyz`, `POST /api/nonexistent_post`, `HEAD /health`, `HEAD /` | `POST /api/nonexistent_post` → JSON `404` ✅. **`GET /api/nonexistent_route_xyz` → `FAIL (P0 Soft-200 Fallback)`**: returned **`HTTP 200 OK`** (`text/html`, `3,875 B` of obsolete `EMBEDDED_STUDIO_HTML`). **`HEAD /health` & `HEAD /` → `FAIL`**: returned **`HTTP 501 Unsupported method ('HEAD')`**. |
| **`Origin` Guard — Port-Suffix Bypass** | `OPTIONS`, `GET /api/diagnostics`, `POST /api/encrypt` with `Origin: http://127.0.0.1:8096.example.invalid` | **`FAIL (P0 Proven Origin Bypass)`**: `OPTIONS` → `204`, `GET` → `200`, `POST /api/encrypt` → **`200 OK`**, all three **reflecting `Access-Control-Allow-Origin: http://127.0.0.1:8096.example.invalid`** (`vary: null`)! Root cause: `_is_local_origin()` (`ui_server.py:140`) checks `u.hostname` without validating `u.port` or netloc syntax. |
| **`Origin` Guard — Foreign & Loopback Origins** | `https://example.invalid`, `http://localhost.example.invalid`, `null`, `http://127.0.0.1:3000`, `http://127.0.0.1:8096` | Foreign origins & `null` blocked with **`403`** on `POST` ✅, **but** still received `204`/`200` with `ACAO: http://127.0.0.1` and `vary: null` on `OPTIONS`/`GET`. Studio `http://127.0.0.1:3000` & self `:8096` allowed (`204`/`200`, `ACAO` echoed, `vary: null`). |
| **DNS Rebinding (`Host` Header)** | `GET /health`, `GET /api/diagnostics`, `POST /api/encrypt` (`Host: evil.example:8096`) | **`FAIL (P0 DNS Rebinding)`** — all **`3 / 3` returned `HTTP 200 OK`** (`0.61–48.25 ms`); zero loopback `Host` allowlist. |
| **Oversized `2 MiB` POST & Bad `Content-Length`** | `POST /api/encrypt` (`2,097,167 B`); raw socket `Content-Length: abc` | **`FAIL (P0 Unbounded Body & Crash)`**: `2 MiB` JSON returned **`HTTP 200 OK`** (`resp_len: 2,796,382 B`, `503.28 ms`, zero `MAX_BODY_BYTES`/`413`). `Content-Length: abc` crashed `int(...)` at `ui_server.py:243` and dropped TCP socket with **`0 B` (`<EMPTY_CONNECTION_CLOSED>`)**. |
| **Malformed / Non-Dict JSON & Invalid Base64/WAV/Params** | `14` invalid POST payloads across all endpoints | `{bad json` → `400` ✅; `decrypt` short b64 → `400` ✅. **`12 / 14` FAIL (P0 Handler Thread Crash → `RemoteDisconnected`)**: `["not","a","dict"]`, `null`, bad base64 on `/api/encrypt`, non-numeric `volume_db`, non-WAV bytes on `/api/stego/embed`, `/api/stego/extract`, `/api/dtmf/decode`, `/api/steganalysis`, `baud_rate: 0` / `mark_freq: 30000` on `/api/fsk-modulate` & `/api/fsk-demodulate`, and `wpm: "fast"` on `/api/morse` all aborted the connection with zero HTTP response. |
| **Static Traversal Probes** | Raw socket `GET /../../etc/passwd`, `GET /..%2fserver.py` | Did not leak `/etc/passwd` or `server.py` ✅, **but** `_safe_rel()` silently maps traversal paths to `""` (`index.html`), returning **`HTTP/1.0 200 OK` (`68,086 B`)** instead of `400`/`403`, AND `ui_server.py:201` uses `target_file.startswith(public_dir)` without `os.sep` or `Path.resolve().is_relative_to()` / symlink rejection. |
| **Functional Round-Trips (`6` Engines)** | Live `:8096` REST calls | **All `6 / 6` PASS ✅**: (1) `/api/encrypt`→`/api/decrypt` (`91 B` blob, exact match; wrong `volume_db` → `400`; 1-byte tamper → `400`); (2) `/api/stego/embed`→`/api/stego/extract` exact match + `/api/steganalysis` (`stego_detected: true, confidence: 99.5, LSB_PCM_INJECTION` vs clean `stego_detected: false, 0.0`); (3) `/api/morse` (`... --- ... / --.. --- - ....`, `4.86 s`, valid RIFF/WAVE); (4) `/api/dtmf/synthesize`→`/api/dtmf/decode` (`18005550199#` exact); (5) `/api/fsk-modulate`→`/api/fsk-demodulate` audible (`FSK_AUDIBLE_016`, `crc_valid: true`, `21.37 dB` SNR) & ultrasonic (`FSK_ULTRASONIC_016`, `crc_valid: true`, `36.38 dB` SNR). |
| **MCP Stdio JSON-RPC 2.0** | `python3 -m audiocipher_stego_engine.cli mcp` | `initialize` (`2024-11-05`, `v2.5.0`), `notifications/initialized`, `ping`, `tools/list` (`9` real tools: `audio_encrypt`, `audio_decrypt`, `audio_stego_embed`, `audio_stego_extract`, `audio_morse_synthesize`, `audio_diagnostics`, `audio_steganalysis`, `audio_modulate_fsk`, `audio_demodulate_fsk`), `audio_diagnostics`, and `audio_stego_embed` all PASS ✅. **FAIL (P1)**: missing arg `payload` returned raw `KeyError` (`-32603, "'payload'"`), and non-dict JSON `[]` **crashed MCP process (`returncode: 1`, `AttributeError` at `mcp_server.py:502`)**. |
| **CLI & TUI Binaries** | `/usr/local/bin/audiocipher*` & repo `bin/audiocipher-stego-engine-tui` | `/usr/local/bin/audiocipher-stego-engine --status --json`, `--version`, `doctor`, `test-self`, and `/usr/local/bin/audiocipher-stego-engine-tui --json` all exit `0` ✅. **FAIL (P1)**: repo `bin/audiocipher-stego-engine-tui --status` exits **`rc=2` (`unrecognized arguments: --status`)**, contradicting `toolsDocumentation.js:2409`, and both TUIs emit fake sine-wave metrics (`AST/Engine Latency (ms)`, `-14.0 LUFS`). |

### 2.3 Level 1 — CLI, TUI, Desktop, Systemd & Chroot Surface Inventory

| Surface / Path | SHA-256 / Target | Observed State |
| :--- | :--- | :--- |
| `/usr/local/bin/audiocipher-stego-engine`, `~/.local/bin/audiocipher-stego-engine`, `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/audiocipher-stego-engine` | `f1abc2a6…` (`4,254 B`, `v2.5.0`) | 3-way identical Python wrapper ✅ (with `audiocipher` symlink on host & chroot), **but** hardcodes `REPO_DIR = os.path.expanduser('~/NullAITech/audiocipher-stego-engine')` (breaks on fresh ZothOS ISO installs because `/opt/audiocipher-stego-engine` is absent). |
| `/usr/local/bin/audiocipher-stego-engine-tui`, `~/.local/bin/…-tui`, chroot `…-tui` vs repo `bin/audiocipher-stego-engine-tui` | Host/chroot `3b727925…` (`3,842 B`) vs repo `5baca33d…` (`3,739 B`) | **Drifted AND fake/template stub**: repo copy omits `--status` (`rc=2`); all copies print hardcoded sine waves (`AST/Engine Latency (ms)`, `canvasui-html-effects`, `-14.0 LUFS`) with zero live `:8096` telemetry. |
| `~/NullAITech/audiocipher-stego-engine/bin/audiocipher.js` | Node launcher (`87` lines) | Unused by host/chroot CLI wrappers; spawns `electron` or `python3 -m audiocipher_stego_engine.cli`. |
| `.desktop` Entries (3-way drifted) | Host `/usr/share/applications/audiocipher-stego-engine.desktop` (`034ccd85…`), chroot `…/audiocipher-stego-engine.desktop` (`70ee9254…`), repo `audiocipher.desktop` (`5f706b93…`) | **3-way divergent**: host uses `zoth-konsole ... -e`, chroot uses `zoth-konsole ... --` + `X-Zoth-Security;`, repo uses `x-terminal-emulator` + `Icon=audiocipher`; both host & chroot truncate `Comment=` mid-word (`...ultrasonic BFSK air-ga`). |
| `/opt/audiocipher-stego-engine` & chroot `/opt/` | **Missing** | Neither host `/opt/audiocipher-stego-engine` nor ZothOS chroot `/opt/` package exists. |
| Systemd Units (host & chroot) | **Missing (`0` units)** | No `audiocipher-stego-engine.service` unit exists in repo, host systemd, or `~/NullAITech/zoth-os/config/includes.chroot/etc/systemd/`. |

### 2.4 Level 4 — Screenshot, Brand Asset & CDP Visual Inspection Evidence (All 19 Visual Assets Inspected via `read_file`)

Full CDP DOM/egress/tap-target telemetry saved at `/tmp/whiteboard-audit-016/cdp_deep.json`:

| Surface & Mode | Captured Artifacts (All Inspected via `read_file`) | Observed Metrics & Visual Findings |
| :--- | :--- | :--- |
| **Daemon `:8096/` Default/Light** (`capture.mjs`) | `/tmp/whiteboard-audit-016/shots-8096-light/home_{mobile,tablet,desktop}.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `depayLinks: 0`, `blurLocks: 0`, `buttons: 39`, `bgColor: rgb(8, 8, 11)`. **Visually confirmed defects**: (1) **Zero Light Mode** (`hasThemeToggle: false`); (2) **Triple Coffee & Duplicate Solana links** (`stripeLinks: 3, solanaLinks: 2`) plus `3` stacked top header bars consuming ~240 px on mobile; (3) **`h1Count: 0`**; (4) **`14 / 19` (`73.7%`) mobile tap targets `<44 px`** (`15–37 px` height); (5) **`4` outbound Google Fonts requests** (`fonts.googleapis.com` / `fonts.gstatic.com`) contradicting `"Zero cloud egress"`. |
| **Daemon `:8096/` Dark** (`capture.mjs --dark`) | `/tmp/whiteboard-audit-016/shots-8096-dark/home_{mobile,tablet,desktop}.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`. Pixel-identical to Light capture; confirms absence of dual-theme CSS tokens. |
| **Studio `:3000/tools/audiocipher-stego-engine` Light** (`?theme=light`) | `/tmp/whiteboard-audit-016/shots-studio-light/tools_audiocipher-stego-engine_{mobile,tablet,desktop}.jpg`, `/tmp/whiteboard-audit-016/godmode_deck_light.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `bgColor: rgb(250, 248, 243)` (Editorial Ivory). **Visually confirmed**: (1) Hero badge says `IN-BROWSER` + `✓ Runs 100% in your browser — no local install or backend required` alongside `• Local Daemon Reachable (:8096)`; (2) CLI pull command clips right next to `Copy CLI` across mobile (`...1nc0gr`), tablet (`...git &`), and desktop (`...python3 -m`); (3) Embedded `:8096` iframe renders dark-only void card inside Light Mode with duplicate Coffee/Solana chrome; (4) Mobile Studio has `29 / 74` `<44 px` tap targets (`22–43 px`). |
| **Studio `:3000/tools/audiocipher-stego-engine` Dark** (`?theme=dark --dark`) | `/tmp/whiteboard-audit-016/shots-studio-dark/tools_audiocipher-stego-engine_{mobile,tablet,desktop}.jpg`, `/tmp/whiteboard-audit-016/godmode_deck_dark.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `bgColor: rgb(8, 8, 11)`. Same clipped CLI command and duplicate support chrome inside `:8096` iframe. |
| **Studio React God-Mode Deck (`AudioCipherGodModeTool.jsx`)** | `/tmp/whiteboard-audit-016/react_deck_light.jpg`, `/tmp/whiteboard-audit-016/react_deck_dark.jpg` | `overflowPx: 0`, renders clean dual-theme cards + interactive LSB embed/extract + spectrum canvas. **Visually confirmed defects**: (1) **Unreadable Light-Mode contrast** on `◎ Solana Tip` (`#14F195` neon mint text on pale mint fill); (2) **Uneven row button heights** (`PLAY CARRIER WAVE` and `SYNTHESIZE NEW CARRIER` wrap onto 2 lines next to 1-line `DOWNLOAD .WAV` / `IMPORT WAV`); (3) **Duplicate Support Banner** inside the deck (`stripeLinks: 3` on page); (4) Legacy `AUDIOCIPHER-STEGO-VAULT` eyebrow slug; (5) Only implements LSB stego (missing 5 of 6 AudioCipher capabilities). |
| **Static Brand Assets** | `banner.png` (`public/banner.png` identical), `icon.png`, `assets/icon.png`, `public/og-banner.jpg`, `assets/hero-banner.svg` | **`banner.png` / `public/banner.png`** (`1200×630` RGB PNG): 75% empty dark grid with a yellow circle containing a generic red plug/padlock on the left and **zero title/copy**. **`icon.png` & `assets/icon.png`** (`512×512` RGBA PNG): crude flat red rectangle with two white prongs (looks like an electrical plug, zero audio/stego identity). **`public/og-banner.jpg`**: **misnamed PNG** (`1200×624`, embeds raw ComfyUI `flux1-schnell-fp8.safetensors` prompt metadata) depicting neon purple bars over gauges with **garbled AI text** (`2S 4800`, `OF la`, `NCT THD`, `DE INH`) and zero title. **`assets/hero-banner.svg`**: crisp `1200×320` vector, **but** prints wrong **`PORT :3000`** (`lines 30,45`), generic `Real-Time Telemetry & AST` copy, and `ENGINEERED BY 1NC0GN30 • NULLAI` instead of `Neal Frazier Tech (@1nc0gn30) • NullAI Platform`. *(Note: `public/assets/banner.png` does not exist; `banner.png` lives at repo root and `public/banner.png`.)* |

---

## 3. 5-Level Deep Findings (`file:line`)

### Level 1 — System, Security, HTTP/Crypto Hygiene, Systemd & ZothOS Packaging

1. **P0 — Proven `Origin` Guard Bypass via Port-Suffix Domain Spoof & Missing `Vary: Origin` (`src/audiocipher_stego_engine/ui_server.py:131-156,166-170`)**:
   - `_is_local_origin()` checks `u.scheme in ("http", "https") and (u.hostname or "") in ("localhost", "127.0.0.1", "::1")` without accessing/validating `u.port` or rejecting malformed netlocs. In Python's `urllib.parse.urlparse()`, `"http://127.0.0.1:8096.example.invalid"` yields `u.hostname == "127.0.0.1"`, returning `True`!
   - Proven live on `:8096`: `Origin: http://127.0.0.1:8096.example.invalid` received `204` (`OPTIONS`), `200` (`GET /api/diagnostics`), and **`200 OK` (`POST /api/encrypt`)** while reflecting **`Access-Control-Allow-Origin: http://127.0.0.1:8096.example.invalid`**.
   - `_set_cors_headers()` omits `Vary: Origin`, always sends `ACAO: http://127.0.0.1` even for rejected foreign origins on `OPTIONS`/`GET`, and sends zero security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
2. **P0 — Proven DNS Rebinding (`Host` Header Completely Unchecked) (`src/audiocipher_stego_engine/ui_server.py:149-242`)**:
   - Zero `Host` header validation across `do_GET`, `do_POST`, and `do_OPTIONS`. Proven live: `Host: evil.example:8096` returned **`HTTP 200 OK`** on `/health`, `/api/diagnostics`, and `POST /api/encrypt`.
3. **P0 — Proven Unbounded `2 MiB` POST Body & `12/14` Unhandled Handler Crashes Dropping TCP Sockets (`src/audiocipher_stego_engine/ui_server.py:243-448`)**:
   - Zero `MAX_BODY_BYTES` guard: `POST /api/encrypt` accepted a `2,097,167 B` JSON payload (`HTTP 200 OK`, echoed `2,796,382 B` in `503.28 ms`).
   - `int(self.headers.get("Content-Length", 0))` at `line 243` crashes on `Content-Length: abc` (dropped TCP connection, `0 B`).
   - Zero `isinstance(body, dict)` check after `json.loads()` (`line 247`), and almost zero `try/except` around `base64.b64decode`, `float()`, `int()`, `AudioBuffer.from_wav_bytes()`, `FSKConfig()` (constructed outside the `try` at `line 432`), or `StegoEngine.embed_lsb()`. Proven live: **`12 / 14`** invalid POST inputs crashed the worker thread (`RemoteDisconnected`).
4. **P0 — Cryptographic Key-Separation Violation & Low PBKDF2 Iteration Count (`src/audiocipher_stego_engine/crypto_core.py:29,41,62,84`, `public/index.html:1214,1259`)**:
   - `encrypt_payload()` and `decrypt_payload()` pass the **exact same 256-bit `audio_key`** into both `_generate_keystream()` (HMAC-SHA256 CTR mode) and `hmac.new(audio_key, salt + iv + ciphertext, hashlib.sha256)` — violating cryptographic key separation (should derive independent `enc_key` and `mac_key` via HKDF-Expand / domain-separated HMAC).
   - PBKDF2-HMAC-SHA256 uses only **`10,000` iterations** (below OWASP 2023+ guidance of `600,000` for SHA-256).
   - `wav_codec.py:60-65` trusts WAV header `num_frames` without a max-sample bound before `struct.unpack()`.
5. **P0 — Static Path Prefix Bug, Soft-200 Unknown `/api/*` Fallback, Wrong MIME Types & `HEAD` `501` (`src/audiocipher_stego_engine/ui_server.py:195-231`)**:
   - `target_file.startswith(public_dir)` (`line 201`) lacks trailing `os.sep` and `Path.resolve().is_relative_to()` / symlink rejection (sibling-prefix bypass risk e.g. `public_backup/`).
   - Unknown `GET /api/nonexistent_route_xyz` falls through to `EMBEDDED_STUDIO_HTML` (`200 OK`, `text/html`, `3,875 B`) instead of JSON `404`.
   - Traversal probes (`GET /../../etc/passwd`, `GET /..%2fserver.py`) return `200 OK` (`index.html`, `68,086 B`) instead of `400`/`403`.
   - `/robots.txt`, `/sitemap.xml`, `/favicon.ico`, and `/og-banner.jpg` are all served with `Content-Type: text/html; charset=utf-8` (`lines 202-212`).
   - `do_HEAD()` is unimplemented → `HEAD /health` and `HEAD /` return **`501 Unsupported method`**.
6. **P1 — Missing `/opt` Package, Zero Systemd Unit, 3-Way Divergent `.desktop` Entries & Port `:8096` Collision**:
   - Neither `/opt/audiocipher-stego-engine` nor any `audiocipher-stego-engine.service` systemd unit exists on host or in `~/NullAITech/zoth-os/config/includes.chroot/`.
   - Host & chroot `/usr/local/bin/audiocipher-stego-engine` hardcode `~/NullAITech/audiocipher-stego-engine` (`lines 11-13`), failing on fresh ZothOS ISO installs.
   - Three divergent `.desktop` files exist (`audiocipher.desktop`, `/usr/share/applications/audiocipher-stego-engine.desktop`, and chroot copy); host & chroot both truncate `Comment=` mid-word (`...air-ga`).
   - Port `:8096` collides in Zoth Studio with `ConsensusPage.jsx:9,38`, `VaelorPage.jsx:41`, `UncommonTelemetryDeck.jsx:470`, and `VectorSearchGodModeTool.jsx:38`.

### Level 2 — User/Operator & Ecosystem Integration Workflows

1. **P1 — 3-Way Wire-Format Incompatibility Across Backend, Standalone Web UI & Studio React Deck**:
   - **Encryption**: Backend `crypto_core.py:53` produces `[16B salt][16B IV][HMAC-CTR XOR][32B HMAC-SHA256]`, while `public/index.html:1224-1228` produces `[16B salt][12B IV][AES-256-GCM]`. Ciphertexts created in the browser UI cannot be decrypted via CLI/REST/MCP and vice versa.
   - **LSB Stego**: `AudioCipherGodModeTool.jsx:30,106-114` writes `ZOTHSTEG` (8B) + big-endian uint32 length with **zero CRC32**, incompatible with `StegoEngine` (`stego_engine.py:29`) and `public/index.html:1284-1288` (`STEG` 4B + little-endian uint32 length + CRC32).
   - **BFSK Modem**: `public/index.html:1579-1594` encodes raw UART 8-N-1 with 4 mark bits and **zero `0x55` preamble, zero `0x7E` delimiter, zero length header, and zero CRC-16**, making browser BFSK WAVs undecodable by `acoustic_modem.py` (and contradicting UI copy at `line 877`).
2. **P1 — MCP Server Crashes on Non-Dict JSON-RPC Input & Leaks Raw `KeyError` (`src/audiocipher_stego_engine/mcp_server.py:491-541`)**:
   - `handle_request()` assumes `req` is a `dict` (`line 502`); feeding `[]` caused an unhandled `AttributeError` crashing the stdio process (`returncode: 1`).
   - Missing required tool parameters (e.g., `audio_encrypt` with `{}`) raise `KeyError` (`line 233`) caught as `-32603` internal error `"message": "'payload'"` instead of JSON-RPC `-32602 Invalid params`.
3. **P1 — Fake Braille TUI & Drifted `--status` Flag (`bin/audiocipher-stego-engine-tui` vs `/usr/local/bin/audiocipher-stego-engine-tui`)**:
   - Renders hardcoded sine-wave metrics (`AST/Engine Latency (ms)`, `canvasui-html-effects`, `-14.0 LUFS`) with zero `:8096` daemon/codec telemetry. Repo copy lacks `--status` (`rc=2`), breaking the documented quickstart command.
4. **P1 — Studio God-Mode Deck Incomplete & Unwired to `:8096` (`AudioCipherGodModeTool.jsx`, `toolsData.js:1034`, `workstations.js`)**:
   - `AudioCipherGodModeTool.jsx` covers only client-side LSB stego (missing Acoustic Cipher, Steganalysis, DTMF, Morse, BFSK), carries dead `passphrase` state (`line 225`), and makes zero calls to `:8096`.
   - Absent from `workstations.js`; `toolsData.js:1034` sets `executionType: 'browser'` despite live `:8096` daemon auto-spawning on route visit (`PID 923811`).

### Level 3 — Engineer, Code Quality, Tests & Repo Hygiene

1. **P1 — `44 MB` `public/assets/` Bloat & Embedded ComfyUI Prompt Metadata (`public/assets/`, `public/og-banner.jpg`)**:
   - `public/assets/` holds **`82` unreferenced tracked files (`44 MB`)**, including **`59` `.glb` Blender meshes** (`gpu-blender-v1.glb`–`v57.glb`, `gpu-artifact.glb`, `gpu-blender-totem.glb`), `gpu-showreel-sfx.wav` (`5.5 MB`), `gpu-showreel-30s.mp4` (`4.6 MB`), `gpu-ad-15s.mp4` (`4.6 MB`), `gpu-ad-vertical-9x16.mp4` (`2.0 MB`), and `scenes_30s/` (`1.7 MB`), bloating `.git` to `24 MB`.
   - `public/atelier.css` and `public/zoth-theme.css` are unreferenced by `public/index.html`; `public/og-banner.jpg` is a misnamed PNG (`485 KB`) carrying raw ComfyUI `tEXt` workflow metadata (`flux1-schnell-fp8.safetensors`).
2. **P1 — Critical Security & Error-Handling Test Gaps (`tests/test_origin_guard.py`, `tests/test_ui_server.py`, `tests/test_mcp_server.py`)**:
   - Despite `66` passing tests, zero tests cover port-suffix `Origin` bypasses, `Host` DNS rebinding, `OPTIONS`/`Vary: Origin`, `HEAD`, `413` body limits, non-dict JSON/invalid WAV crashes, `/api/*` `404`, static MIME types, or non-dict JSON-RPC MCP requests.
3. **P2 — Dead Paywall CSS & 60-Key `localStorage` Pro Shim (`public/index.html:156-258,563-619,694-705`, `ui_server.py:38-117`)**:
   - Retains `160+` lines of dead `.sales-banner` / `.btn-activate-key` / license-modal CSS and a 60-key cross-repo `localStorage` unlock script; `ui_server.py:38-117` keeps obsolete `EMBEDDED_STUDIO_HTML` served as soft-200 fallback.

### Level 4 — Operator UI, Visual Craft, Dual-Theme & Studio Surface

1. **P1 — Zero Light Mode on Standalone `:8096/` (`public/index.html:2,83-102`)**:
   - Hardcodes `data-theme="dark"` and dark obsidian tokens (`rgb(8, 8, 11)`) with zero Editorial Ivory Light Mode or theme toggle; dark `:8096` iframe creates a harsh dark block inside Studio Light Mode.
2. **P1 — Triple Coffee / Duplicate Solana Links & Stacked Chrome (`public/index.html:710-739,921-931`, `AudioCipherGodModeTool.jsx:569-657`)**:
   - `:8096/` renders **`3` Stripe Coffee links and `2` Solana links** across 3 stacked top bars (`#zoth-coffee-support-bar`, `.zoth-brand-bar`, `<header>`) plus `<footer>`.
   - `AudioCipherGodModeTool.jsx:569-657` renders its own support banner inside Studio, yielding `3` Stripe links on `/tools/audiocipher-stego-engine`.
3. **P1 — Mobile `<44 px` Tap-Target Failures & Missing `<h1>` (`public/index.html`, Studio Mobile)**:
   - **`14 / 19` (`73.7%`)** mobile controls on `:8096/` fall below `44 px` (`15–37 px` height), and `public/index.html` has **`h1Count: 0`** (brand title is a `<span>`). Studio mobile has `29 / 74` `<44 px` targets (`22–43 px`).
4. **P1 — Studio Deck Light-Mode Contrast, Button Wrapping & Hero CLI Clipping (`AudioCipherGodModeTool.jsx:646-655,720-796`)**:
   - `◎ Solana Tip` button uses `#14F195` neon mint text on pale mint fill in Light Mode (unreadable contrast); `PLAY CARRIER WAVE` and `SYNTHESIZE NEW CARRIER` wrap onto 2 lines creating mismatched button heights; Studio hero clips `git clone ...` command behind `Copy CLI` across mobile/tablet/desktop.
5. **P1 — Broken Brand Assets & Outbound Google Fonts Egress (`banner.png`, `icon.png`, `public/og-banner.jpg`, `assets/hero-banner.svg`, `public/index.html:78-80`)**:
   - `banner.png`/`public/banner.png` has zero text and 75% blank grid; `icon.png`/`assets/icon.png` is a generic red plug; `public/og-banner.jpg` is a misnamed PNG with garbled AI gauge text; `assets/hero-banner.svg` displays wrong `PORT :3000`; `public/index.html:78-80` makes `4` outbound requests to `fonts.googleapis.com` / `fonts.gstatic.com`, violating zero-egress claims.

### Level 5 — Readability, API Contract Fidelity, Docs & CLI Discoverability

1. **P1 — Fabricated MCP Tool & Broken Quickstart in Studio Docs (`~/NullAITech/zoth-studio-v2/src/data/toolsDocumentation.js:2374-2409`)**:
   - Fabricates `mcpTool: "audiocipher_stego_engine_execute"` (`action: ["status","run","audit","export"]`) instead of the `9` real tools in `mcp_server.py:37-228` (`audio_encrypt`, `audio_decrypt`, `audio_stego_embed`, `audio_stego_extract`, `audio_morse_synthesize`, `audio_diagnostics`, `audio_steganalysis`, `audio_modulate_fsk`, `audio_demodulate_fsk`).
   - Quickstart cites `audiocipher-stego-engine-tui --status`, which fails `rc=2` on repo `bin/audiocipher-stego-engine-tui`.
2. **P1 — Technical Copy Inaccuracies, Meta/JSON-LD Drift & Port `:8096` Collision (`public/index.html`, `README.md:13`, `ConsensusPage.jsx`, `VaelorPage.jsx`)**:
   - `public/index.html:748` says `"HKDF"` (actually PBKDF2); `line 877` claims `"CRC-16"` on browser BFSK (absent in JS); `line 1756` claims `"WAV or MP3"` (16-bit PCM WAV only); `og:image`/`twitter:image` point to `512×512` `icon.png` instead of a `1200×630` banner; JSON-LD `creator.name` is `"1nc0gn30"` instead of `"Neal Frazier"` / `"Neal Frazier Tech"`; `AudioCipherGodModeTool.jsx:661` still shows legacy slug `AUDIOCIPHER-STEGO-VAULT`.
   - Studio `ConsensusPage.jsx:9,38`, `VaelorPage.jsx:41`, `UncommonTelemetryDeck.jsx:470`, and `VectorSearchGodModeTool.jsx:38` collide on `:8096` for Byzantine Quorum / Egress Sentinel.

---

## 4. Prioritized Remediation Blueprint (`v2` Backlog)

### P0 — Critical HTTP Security, Crash & Cryptographic Hardening
1. **Harden `ui_server.py` Loopback Security & Error Boundaries**:
   - Fix `_is_local_origin()` to strictly validate exact scheme + loopback hostname (`127.0.0.1`, `localhost`, `::1`) AND valid integer `u.port` (catching `ValueError` on port-suffix spoofs like `http://127.0.0.1:8096.example.invalid`), reject foreign `Origin` on `OPTIONS`/`GET`/`POST` with `403` (never echoing fallback `ACAO`), and emit `Vary: Origin`.
   - Add strict loopback `Host` header allowlist (`127.0.0.1`, `localhost`, `[::1]` with optional numeric port → `403` JSON on `Host: evil.example:*`).
   - Emit security headers on all responses (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`).
   - Enforce `MAX_BODY_BYTES` (e.g., `2 MiB` or `4 MiB` for WAV payloads with explicit `413 Payload Too Large` JSON; reject negative/non-integer `Content-Length` with `400` JSON; validate `isinstance(body, dict)` → `400` JSON).
   - Wrap all POST route parsing (`base64.b64decode`, `AudioBuffer.from_wav_bytes`, `FSKConfig`, `float`/`int` casts, `StegoEngine`) in centralized validation returning structured `400`/`422` JSON (zero dropped TCP sockets).
   - Fix static serving: reject `..`/backslashes/null bytes with `400`/`403`, enforce `Path(target_file).resolve().is_relative_to(Path(public_dir).resolve())` + reject symlinks, return JSON `404` on unknown `GET /api/*` (never `200` `EMBEDDED_STUDIO_HTML`), implement `do_HEAD()` (`200`, `0 B`), and serve accurate MIME types (`text/plain`, `application/xml`, `image/x-icon`, `image/jpeg`, `image/png`, `image/svg+xml`, `font/ttf`).
2. **Harden `crypto_core.py` & `wav_codec.py`**:
   - Separate encryption and authentication keys via HKDF-Expand / domain-separated HMAC (`enc_key = HMAC(master, b"audiocipher-enc-v2")`, `mac_key = HMAC(master, b"audiocipher-mac-v2")`), upgrade PBKDF2 iterations (with versioned header/compat path so existing v1 tests or migrated format remain deterministic), reject `NaN`/`inf` `volume_db`, and cap maximum WAV frame count in `AudioBuffer.from_wav_bytes()`.

### P1 — Wire-Format Parity, MCP Hardening, Packaging, Visual Dual-Theme & Studio Integration
3. **Unify Wire Formats & Harden MCP Server**:
   - Align `AudioCipherGodModeTool.jsx` LSB format to standard `STEG` + little-endian uint32 + CRC32 (compatible with `StegoEngine` & `public/index.html`); add `0x55`/`0x7E` + length + CRC-16 framing to browser BFSK JS (`public/index.html`) or route live `:8096` API calls when daemon is reachable; clearly document or unify v2 encryption wire format.
   - Fix `mcp_server.py:handle_request()` to reject non-dict JSON-RPC inputs with `-32600 Invalid Request` (never crashing `rc=1`) and return `-32602 Invalid params` on missing/invalid tool arguments.
4. **Clean Packaging, CLI/TUI Parity, Systemd & Repo Hygiene**:
   - Purge `44 MB` of unused `public/assets/` `.glb`/`.mp4`/`.webm`/`.wav` bloat, unused `atelier.css`/`zoth-theme.css`, and dead `.sales-banner`/60-key `localStorage` shim in `public/index.html`.
   - Replace fake sine-wave `audiocipher-stego-engine-tui` with a live `:8096` Braille TUI supporting `--status`, `--json`, and real codec/health telemetry; unify `audiocipher-stego-engine`, `audiocipher-stego-engine-tui`, and `.desktop` across repo, host, and ZothOS chroot (4-way SHA-256 parity, fix truncated `Comment=`); add hardened `audiocipher-stego-engine.service` systemd unit and `/opt/audiocipher-stego-engine` lookup with `~/NullAITech/` fallback.
5. **Dual-Theme Light Mode, Tap Targets, Single Support Bar & Brand Assets**:
   - Add Editorial Ivory Light Mode + theme toggle (`?theme=light|dark` + `prefers-color-scheme`) to `public/index.html`, remove outbound Google Fonts `<link>` tags (zero egress), add a proper `<h1>`, enforce `>= 44 px` mobile tap targets, and consolidate `3` Coffee / `2` Solana links into a single non-intrusive support strip.
   - Regenerate crisp `1200×630` `banner.png` / `public/banner.png` / `public/og-banner.jpg` (real JPEG, zero ComfyUI metadata), clean acoustic-lock `icon.png`, and update `assets/hero-banner.svg` (`PORT :8096`, `Neal Frazier Tech (@1nc0gn30) • NullAI Platform`); fix JSON-LD `creator` and `og:image`/`twitter:image`.
6. **Zoth Studio v2 Integration & Docs Parity**:
   - Upgrade `AudioCipherGodModeTool.jsx` to support live `:8096` API + offline fallback across all `6` capabilities (Cipher, LSB Stego, Steganalysis, DTMF, Morse, BFSK), fix Light-Mode Solana button contrast and 2-line button wrapping, remove duplicate support banner, and replace legacy `AUDIOCIPHER-STEGO-VAULT` slug.
   - Update `toolsDocumentation.js:2369-2419` to list all `9` real `audio_*` MCP tools, register in `workstations.js`, set `executionType: 'hybrid'` in `toolsData.js:1034`, and resolve the `:8096` port documentation collision in `ConsensusPage.jsx`, `VaelorPage.jsx`, `UncommonTelemetryDeck.jsx`, and `VectorSearchGodModeTool.jsx`.

### P2 — Regression Tests & Polish
7. **Expand `pytest` Suite (`tests/`)**:
   - Add regression tests for port-suffix `Origin` spoofs, `Host` DNS rebinding, `OPTIONS`/`Vary: Origin`, `HEAD`, `413` body limits, non-dict JSON & invalid WAV `400` responses, unknown `GET /api/*` `404`, static MIME types, symlink traversal rejection, key-separated crypto vectors, and non-dict JSON-RPC MCP requests.

---

## 5. Post-Remediation (`v2.6.0`) Verification & Final Scorecard

### 5.1 Remediation Summary (`v2.6.0`, `2026-11-26 06:27:37 EST` / `11:27:37 UTC`)

Every P0, P1, and P2 finding from Section 3 was remediated across `~/NullAITech/audiocipher-stego-engine`, `~/NullAITech/zoth-studio-v2`, `/usr/local/bin` + `~/.local/bin`, `/opt/audiocipher-stego-engine`, and `~/NullAITech/zoth-os/config/includes.chroot/`:

- **L1 — Loopback Security, Crash Elimination, Crypto Hardening, MCP & Packaging**:
  - `src/audiocipher_stego_engine/ui_server.py`: Hardened `_is_local_origin()` (strict scheme/host/integer `u.port`/userinfo/netloc reconstruction blocking `http://127.0.0.1:8096.example.invalid` with `403 JSON` and zero `ACAO` reflection on `OPTIONS`, `GET`, `HEAD`, `POST`), added strict `_is_local_host()` DNS-rebinding guard (`Host: evil.example:8096` → `403 JSON` across all methods), emitted `Vary: Origin`, `X-Frame-Options: SAMEORIGIN`, `Content-Security-Policy: frame-ancestors 'self' http://127.0.0.1:3000 http://localhost:3000`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin` on every response. Enforced `MAX_BODY_BYTES = 1_572_864` (`413 JSON` before buffering RAM), strict `Content-Length` & `isinstance(body, dict)` validation, centralized `400`/`422` JSON exception boundaries (`14/14` malformed POSTs return `400`, zero `RemoteDisconnected`), `do_HEAD()` (`200`, `0 B` body), unknown `GET /api/*` → `404 JSON` (removed obsolete `EMBEDDED_STUDIO_HTML`), explicit traversal + symlink `403 JSON` via `Path.resolve().is_relative_to()`, and accurate MIME types (`text/plain`, `application/xml`, `image/x-icon`, `image/jpeg`, `image/png`, `text/css`).
  - `src/audiocipher_stego_engine/crypto_core.py` & `wav_codec.py`: Upgraded to `AC2\x02` v2 wire format with `200,000`-round PBKDF2-HMAC-SHA256 and strict domain-separated subkeys (`enc_key = HMAC-SHA256(master, b"audiocipher-enc-v2")`, `mac_key = HMAC-SHA256(master, b"audiocipher-mac-v2")`) while preserving backward-compatible legacy v1 decryption; rejected `NaN`/`inf`/`bool` `volume_db`; enforced `MAX_WAV_FRAMES = 4_800_000` + payload length bounds in `AudioBuffer.from_wav_bytes()`.
  - `src/audiocipher_stego_engine/mcp_server.py`: Bumped to `2.6.0`, rejected non-dict JSON-RPC inputs (`[]`, `null`, primitives) with `-32600 Invalid Request` (`rc=0`), and validated required/typed tool parameters returning `-32602 Invalid params`.
  - **Packaging, Systemd & Bloat Purge**: Unified version to `2.6.0` across all manifests; purged `44 MB` (`82` unused files in `public/assets/`, `public/atelier.css`, `public/zoth-theme.css`, reducing `public/` to `376 KB`); hardened `electron/main.cjs` (`sandbox: true`, clean child teardown); added `*.db*` to `.gitignore`; created hardened `systemd/audiocipher-stego-engine.service` (`MemoryMax=512M`, `CPUQuota=75%`, `KillMode=control-group`, `NoNewPrivileges=yes`, `PrivateTmp=yes`, `ProtectSystem=strict`); synced clean `/opt/audiocipher-stego-engine` and ZothOS chroot `/opt/audiocipher-stego-engine` (`892 KB`, `0` `__pycache__` dirs); verified **4-way SHA-256 parity** for `audiocipher-stego-engine` (`5677c455…`) and live `:8096` Braille TUI `audiocipher-stego-engine-tui` (`7bfdb894…`), **3-way SHA-256 parity** for `.desktop` (`e5ad37c9…`, complete `Comment=`), and relative `audiocipher -> audiocipher-stego-engine` symlinks.
- **L2 — Wire-Format Parity & 6-Mode Studio God-Mode Deck**:
  - `public/index.html` dispatches all 6 modes (Acoustic Cipher v2, LSB Stego, Steganalysis, DTMF, Morse, BFSK Modem) directly to `:8096/api/*` when reachable, with wire-compatible offline fallback (`AC2\x02` PBKDF2 + domain-separated enc/mac, `STEG` + LE uint32 + CRC-32, and BFSK `0x55/0x7E` + 2B BE len + CRC-16-CCITT).
  - Upgraded `AudioCipherGodModeTool.jsx` to all 6 hybrid modes wired live to `:8096` (`STEG + LE + CRC-32` replacing `ZOTHSTEG`, removed dead `passphrase`, replaced legacy `audiocipher-stego-vault` slug with `audiocipher-stego-engine`, removed duplicate internal support banner, and aligned uniform `44 px` single-line buttons).
- **L3, L4 & L5 — Dual-Theme Zero-Egress UI, Brand Assets, Registry & Port `:8096` Resolution**:
  - Added Editorial Ivory Light Mode (`rgb(250, 247, 240)`) + Obsidian Dark Mode (`rgb(8, 8, 11)`), theme toggle, `?embed=1&theme=<mode>` compact embed passed from `RealToolWorkspacePage.jsx`, semantic `<h1>`, `0` external requests (`externalRequests: []`), `1` Stripe Coffee + `1` Solana link, and **`0 / 56` `<44 px` mobile tap-target failures** on `:8096/`.
  - Regenerated clean `1200×630` `banner.png` / `public/banner.png` (`78 KB` PNG) & genuine JPEG `public/og-banner.jpg` (`140 KB` JFIF, zero ComfyUI metadata), crisp `512×512` RGBA `icon.png` / `assets/icon.png` / `public/icon.png` + `favicon.ico`, and updated `assets/hero-banner.svg` (`PORT :8096`, `v2.6.0`, `Neal Frazier Tech (@1nc0gn30) • NullAI Platform`).
  - Updated `toolsDocumentation.js` with all `9` real `audio_*` MCP tools (removing phantom `audiocipher_stego_engine_execute`), registered in `workstations.js`, updated `toolsData.js` & `public/api/tools.json` (`executionType: 'hybrid'`, `version: '2.6.0'`), and resolved `:8096` port collisions in `ConsensusPage.jsx` (`:8141`), `VaelorPage.jsx` (`:8141`), `UncommonTelemetryDeck.jsx` (`:8141`), and `VectorSearchGodModeTool.jsx` (`:8095/:8195`).

### 5.2 Executed Verification Proof (`v2.6.0`)

| Verification Gate | Executed Check / Artifact | Observed Result |
| :--- | :--- | :--- |
| **Offline `pytest` Suite** | `PYTHONPATH=src /opt/zothos-ai-env/bin/python3 -m pytest -v tests` | **`127 passed in 9.95s`** (`66` baseline + `61` new security/crypto/HTTP/MCP/CLI/TUI regression tests in `test_security_and_hardening.py`). |
| **Isolated `:8096` Live Probes** | `/tmp/whiteboard-audit-016-v2/live_probes.json` (boot `160 ms`, RSS `23,304 KB` / `22.8 MB`) | Port-suffix `Origin` spoof → `403` (`OPTIONS`/`GET`/`POST`, `ACAO: null`, `Vary: Origin`); `Host: evil.example:8096` → `403` (`GET`/`HEAD`/`OPTIONS`/`POST`); `HEAD /` & `HEAD /health` → `200`, `0 B`; `2 MiB` POST → `413`; bad `Content-Length: abc` → `400`; `14/14` malformed POSTs → `400` (`0` socket drops); unknown `GET /api/*` → `404 JSON`; traversal → `403`; all `6` MIME types exact; all `5` round-trip engines (v2 Cipher, LSB+Steganalysis, Morse, DTMF, Ultrasonic BFSK) **100% PASS**. |
| **MCP, CLI & TUI Live Probes** | `/usr/local/bin/audiocipher-stego-engine` & `…-tui` | MCP `initialize` `v2.6.0`, `9` tools, missing arg → `-32602`, `[]` → `-32600` (`rc=0`); CLI `--status --json` `daemon_online: true`, `v2.6.0`; TUI `--status` & `--json` `online: true`, `ONLINE (LIVE :8096)`! |
| **CDP & Visual Screenshot Proof** | `/tmp/whiteboard-audit-016-v2/cdp_v2.json` + **all `17` images visually inspected via `read_file`** (`shots-8096-{light,dark}/{mobile,tablet,desktop}.jpg`, `shots-studio-{light,dark}/{mobile,tablet,desktop}.jpg`, `react_deck_{light,dark}.jpg`, `banner.png`, `public/og-banner.jpg`, `icon.png`) | `:8096/` Light (`rgb(250, 247, 240)`) & Dark (`rgb(8, 8, 11)`): `overflowPx: 0`, `consoleErrors: []`, `externalRequests: []`, `h1Count: 1`, `stripeLinks: 1`, `solLinks: 1`, `imgsMissingAlt: 0`, **`under44Count: 0` (`0/56` mobile tap-target failures)**. Studio React Deck Light & Dark: `live: true`, all `6` modes rendered, balanced `44 px` single-line buttons, crisp Light contrast. |
| **Studio, ZothOS & Teardown** | `npm run build && npm test` + `zoth-os pytest` + `scan-secrets.sh` + `ss -ltn` | Studio: `39/39` routes hydrated, `0` console errors, `0 leaks` (`69.25 MB`); ZothOS: `12 passed in 3.95s`, `0 leaks` (`554.55 MB`); **`PORT_8096_IDLE_CONFIRMED`**. |

### 5.3 Final 5-Level Scorecard (`v2.6.0`)

| Level | Dimension | Baseline (`v1`) | Post-Remediation (`v2.6.0`) | Status |
| :---: | :--- | :---: | :---: | :---: |
| **L1** | **System, Security, HTTP/Crypto Hygiene, Systemd & ZothOS Packaging** | `3.4 / 10` | **`9.7 / 10`** | **`PASS`** |
| **L2** | **User/Operator & Ecosystem Integration Workflows** | `5.4 / 10` | **`9.6 / 10`** | **`PASS`** |
| **L3** | **Engineer, Code Quality, Tests & Repo Hygiene** | `5.2 / 10` | **`9.6 / 10`** | **`PASS`** |
| **L4** | **Operator UI, Visual Craft, Dual-Theme & Studio Surface** | `4.2 / 10` | **`9.6 / 10`** | **`PASS`** |
| **L5** | **Readability, API Contract Fidelity, Docs & CLI Discoverability** | `4.8 / 10` | **`9.6 / 10`** | **`PASS`** |
| — | **Weighted Composite** | **`4.60 / 10`** | **`9.62 / 10`** | **`PASS`** |

## 7. Post-Marathon Enhancement (`v2.7.0` — Capacity Guard + Fit Meter, 2026-12-01)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon feature; no locked score, verdict, or evidence row was modified.

- **Feature**: capacity guard rails both directions — server `POST /api/stego/embed`
  returns `400` with `max_payload_bytes` instead of a `500` when a user carrier is too
  short; the studio shows a live `CAPACITY x · payload y · FITS / TOO BIG` meter.
- **Surfaces**: `ui_server.py` capacity check + `tests/test_ui_server.py` (`2` new tests:
  400-with-capacity + happy path); `stegoCapacityBytes` / `updateStegoFit` in
  `public/index.html` wired to textarea input + carrier loads. Verified live with a
  19.5 kB payload against a 10.8 kB carrier (TOO BIG flagged pre-send).
- **Verification**: triple-viewport CDP screenshots inspected (desktop / tablet /
  mobile); full suite `129` passed; Studio v2 `dist/` rebuilt; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py` (`169` rows).


## 8. Post-Marathon Enhancement (`v2.8.0` — Shareable Studio Mode Links, 2026-12-01)

Locked `v2.6.0 → v2.7.0` scorecard above is unchanged. This section records a
strictly additive post-marathon feature; no locked score, verdict, or evidence
row was modified.

- **Feature**: Shareable Studio Mode Links — a `Share Mode` control in the
  studio header copies a `?mode=<panel>` URL; opening it replays the exact
  engine panel via a one-shot `applyModeFromURL()` (runs in `DOMContentLoaded`
  after `probeBackend()`, all six modes checked against `STUDIO_MODES`, unknown
  values ignored). Copy confirmation uses the existing `showToast` with an
  `execCommand` fallback. All DOM writes go through `switchMode` /
  `textContent` — the file carries zero `innerHTML` sinks.
- **Surfaces**: `copyModeLink` / `applyModeFromURL` in `public/index.html` +
  `tests/test_mode_links.py` (`6` tests); `README.md` documents the URL
  contract; version advanced to `2.8.0` across `package.json`, `pyproject.toml`
  (stale `2.6.0` pin), `__init__.py`, `ui_server.py`, `cli.py`, `mcp_server.py`,
  both `bin/` wrappers, `public/index.html` (title/OG/schema/badge/probe +
  tutorial), and `README.md` (third-party `package-lock.json` pins untouched).
  The `test_cli_and_tui_wrappers` failure this increment exposed (bin wrappers
  still reporting `2.6.0`) confirms the version asserts now guard the real
  runtime.
- **Verification**: `135/135` pytest pass; live daemon staging (real `:8096`
  untouched afterward) proved `?mode=morse` end to end (Morse panel open, 5th
  tab active, `LIVE :8096 • v2.8.0` badge, `Studio mode opened from shared
  link: morse` toast); triple-viewport Playwright captures (`390×844`,
  `834×1112`, `1440×900`) inspected — `0` console errors, `0` external
  requests, `overflowPx: 0` on all three (the one offline-mode `/health` 404 is
  pre-existing `probeBackend` fallback behavior in untouched code — verified via
  `git diff`, silent once a backend answers); showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

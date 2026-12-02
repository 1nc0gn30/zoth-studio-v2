# Whiteboard Verification Audit — #068 `pixel-cast` (PixelCast — Sovereign Google Pixel Mesh Bridge `:8148`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#068` — `pixel-cast` (**PixelCast `v1.0`**, FastAPI + Uvicorn ADB/scrcpy bridge + WebSocket live relay + file upload/phone-push in `~/NullAITech/pixel-cast`, Studio route `/tools/pixel-cast`, `pixel-cast` CLI + TUI) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18098`, repo code + real `public/`), live read-only Studio checks, and the Studio route suite. Zero kills/restarts of standing services. Zero git pushes executed by this report step (coordinator dual-push). |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 10:47:00 EST` / `2026-11-28T15:47:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `5.60 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 6.5`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`L1: 9.6`, `L2: 9.8`, `L3: 9.7`, `L4: 9.6`, `L5: 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8148` by design. Ephemeral `:18098` proof server (repo code) started detached, probed, screenshotted, killed by socket-table-verified PID, port confirmed closed. Studio route suite's on-demand backend handling untouched. Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **22 passed** (`16` + 6 guard tests, `exit 0`); Studio `npm run test:routes` → **94/94, 0 console errors** (incl. new `/tools/pixel-cast` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18098` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: live device/mesh link panel, hardware keyevent HUD, type-to-phone, monitor viewport, correct Stripe + Solana links. Mobile stacks with big tap targets, no sideways overflow. Console: INFO app logs only, zero errors under final CSP (dedicated logging run). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | `allow_origins=["*"] + allow_credentials=True` on a phone-control bridge → replaced with loopback/Tailscale (`100.64.0.0/10`, covering the `:8148` mobile companion) Host guard → `403`, trusted-origin CORS echo (no wildcard, no credentials flag), per-method Origin enforcement on mutating routes, `/ws` handshake Origin check (`1008` on foreign), trusted `Vary`; `Server: PixelCast` banner via uvicorn `server_header=False`; `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards — pre-learned from #065's gate catch); upload path fixed: `basename` confinement + `50 MiB` cap (`413`; raw-octet floods `422`). Traversal already safe (`_safe_rel`+`normpath`+prefix, `test_static_traversal` pre-existing) — re-proven live. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real ADB/pair/stream/key/text/clipboard/QR/screenshot/upload APIs all present and probed; CLI + TUI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + PixelCast markers — no #062-style stub); route coverage added (was zero) → 94/94. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `6.5` | **`9.7 / 10`** | **`PASS`** | Suite `16` → **`22 passed`** (evil-Host, trusted-echo, evil-Origin, headers+banner, traversal-sanitize, `413` cap; TestClient re-based to `127.0.0.1` so the real guard is exercised). Zero new deps; 3-file diff (`server.py`, root `server.py` banner, tests). |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-068-v2/068-{desktop,tablet,mobile}.jpg`): live mesh/telemetry HUD, keyevent deck, monitor viewport, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. No dual theme ships (single dark studio by design). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, Neal Frazier Tech attribution). Health payload and `index.html` already carry both support links; `v1.0` consistent across page/CLI/Studio entry. |
| — | **Weighted Composite** | `5.40` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (22 pytest + 94 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

### 2.1 Ephemeral `:18098` Security & HTTP Probes (Uvicorn + Repo Code)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :--- |
| Health | `GET /api/health` | `200`, `Server: PixelCast` (no uvicorn/Python leak) | **PASS** |
| DNS-rebinding `Host` guard | `GET /api/health` + `POST /api/target` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Cross-origin `Origin` guard | `POST /api/target` (`Origin: https://evil.example.invalid`) | `403` (middleware, all mutating routes) | **PASS** |
| Trusted CORS echo | `OPTIONS /api/target` (`Origin: http://127.0.0.1:3000`) | `204`, exact echo + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist | **PASS** |
| Upload traversal | `filename=../../evil-pwn.txt` | Sanitized to `evil-pwn.txt`, confined to `uploads/` (artifact deleted post-proof) | **PASS** |
| Upload flood | 52 MiB raw body | Rejected (`422` non-multipart / `413` multipart) — nothing written | **PASS** |
| Traversal | raw `/../../../etc/hostname` | Not served (SPA `index.html`, zero leakage) | **PASS** |
| Console under final CSP | headless logging run | Zero errors; fonts/inline covered by audited first-party `unsafe-inline` | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18098` closed (PID verified via socket table, never `pgrep` self-match) | **PASS** |

### 2.2 Headless Chrome Captures (`/tmp/whiteboard-audit-068-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `068-desktop.jpg` (`81 KB`) | `1440×900` | Mesh link + battery/thermal telemetry, keyevent HUD, type-to-phone, monitor, correct support links |
| `068-tablet.jpg` (`53 KB`) | `768×1024` | (captured; same deck, stacked) |
| `068-mobile.jpg` (`39 KB`) | `390×844` | Stacked HUD, `≥44px` targets, no sideways overflow |

### 2.3 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/pixel-cast` | `200`, PixelCast markers — correct tool | **PASS** |
| `npm run test:routes` | **94/94, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-068-01 | **P0** | Wildcard CORS **with credentials** on a phone-control bridge (key injection, screen-record, file push, port scan) | Loopback/Tailscale-only `Host` guard + trusted-origin echo, credentials flag dropped, per-method `Origin` enforcement, `/ws` handshake check (`1008`) | `src/pixel_cast/server.py` |
| F-068-02 | **P1** | `/api/upload` path traversal (`UPLOADS_DIR / filename`) + unbounded body | `basename` confinement + `50 MiB` cap (`413`) | `src/pixel_cast/server.py` |
| F-068-03 | **P1** | No security headers; `Server: uvicorn` leak | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: PixelCast` via uvicorn `server_header=False` | `src/pixel_cast/server.py`, root `server.py` |
| F-068-04 | **P2** | No guard regression tests; TestClient bypassed the guard (`Host: testserver`) | 6 guard tests; TestClient re-based to `127.0.0.1` so the real guard is exercised | `tests/test_pixel_cast.py` |
| F-068-05 | **P2** | Zero route-suite coverage | Added `/tools/pixel-cast` → 94/94 | Studio `test-routes.mjs` |
| F-068-06 | **P2** | First-cut CSP broke the page's own fonts/inline (caught by console check, same lesson as #065–#067) | Audited first-party `unsafe-inline` + font allowlists; zero-error console re-verified | `src/pixel_cast/server.py` |

Deliberately unchanged: `MAX_UPLOAD_BYTES=50 MiB` (video/dossier uploads need headroom); ADB `is_hex` shellcode path (analyst-facing decoder, loopback-only); no `/opt` or chroot copies (none exist); single dark theme (shipped design); Tailscale `100.64.0.0/10` deliberately reachable (the mobile companion's whole point) — Host+Origin guards still apply there.

---

## Post-Marathon Enhancement (`v1.1.0` — Shareable Mirror-Preset Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?res=&br=&fps=&audio=&screenoff=&record=&device=` deep-links
  the Stream Configuration prefs — a `⧉ Copy Preset Link` button in the
  card header (own `btnCopyPreset` id, `addEventListener` wiring, Clipboard
  API with `execCommand` textarea fallback) builds the URL from live
  controls; one-shot `applyPresetFromURL()` (consume-guarded via
  `window.__presetConsumed`) applies only allowlisted values (`res` ∈
  720/1080/1440, `br` ∈ 2M/4M/8M/16M, `fps` ∈ 30/60, booleans strictly
  `0`/`1`, `device` strict IPv4 dotted-quad) then sets selects/checkboxes
  silently. Prefill only — never launches a stream, never POSTs to the
  daemon. Pure `public/preset_share.js` UMD module (no DOM at import);
  `server.py` app + `/api/health` version pins `1.0.0` → `1.1.0`.
- **Tests**: new `tests/test_preset_share.mjs` (5 cases, `node --test`)
  pins the IPv4 validator, the allowlisted parser (full/partial/hostile),
  the build→parse round-trip, and silent dropping of invalid values. Full
  Python suite `22/22` green (`PYTHONPATH=src python3 -m pytest -q`).
- **Verification**: `5/5` new tests pass; full suite `22/22` green;
  ephemeral staging on `:18157` (live `:8148` up and untouched; one early
  bind attempt hit an unrelated Nov-30 holder on `:8157` and shut down
  cleanly — that PID left running, port re-picked; torn down by exact PID
  after) with HTTP 200 on `/index.html` and a prefilled preset URL showing
  `1440/16M/30 + audio-off/screenoff/record-on` applied with the Copy
  control visible; one transient first-load 404 did not reproduce on
  re-probe; settled captures at 1440×900 / 834×1112 / 390×844 show zero
  overflow, zero console errors; Google Fonts requests are pre-existing
  page assets, untouched; all screenshots visually inspected; committed as
  `7ea4ecd` and pushed to `origin/main`; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

## 4. Standing-Service Safety Log

- Ephemeral `:18098` (verified repo-code uvicorn): probed, screenshotted, killed by socket-table-verified PID; port confirmed closed. (One early run bound `:8148` because root `server.py` reads `HOST`/`PORT` from env, not argv — killed immediately, nothing listened there by design.)
- Studio-spawned children: none touched (no `:8148` backend was spawned during this audit).
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

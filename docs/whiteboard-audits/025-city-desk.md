# Whiteboard Verification Audit — #025 `city-desk` (City Desk) — v1 Baseline

## 1. Header Metadata & 5-Level Scorecard

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#025` — `city-desk` (**City Desk** — Deterministic 1,000-Page Local Service Landing Page Compiler & Multi-City Publisher, `v2.5.0`) |
| **Audit Mode** | Baseline (`v1`) strict read-only 5-level audit. Zero edits to `~/NullAITech/city-desk`, `~/NullAITech/zoth-studio-v2` source code, `~/NullAITech/zoth-os`, or host system paths (`git status` clean everywhere except this audit dossier + `INDEX.md`). |
| **Audit Start (EST / UTC)** | `2026-11-26 12:44:55 EST` / `2026-11-26T17:44:55Z` |
| **Audit Completion (EST / UTC)** | `2026-11-26 12:53:18 EST` / `2026-11-26T17:53:18Z` |
| **Repo & Git State** | `~/NullAITech/city-desk` (`main` @ `441fa815`, remote: `origin` = `https://github.com/1nc0gn30/city-desk.git` — **`nullai` mirror remote MISSING**; repo size `136 MB`: `51 MB` `.git`, `49 MB` unserved `public/`, `35 MB` git-tracked `site/`); `~/NullAITech/zoth-studio-v2` (`main` @ `82867dc`); `~/NullAITech/zoth-os` (`main` @ `93d9294f`) |
| **Isolated `:8087` Lifecycle** | Port `:8087` verified idle at start (`curl` exit `7`). Isolated loopback daemon (`python3 ~/NullAITech/city-desk/server.py --host 127.0.0.1 --port 8087`, `PID=1136216`) launched inside strict `EXIT` `trap` for HTTP/security/CLI/CDP probes & screenshots, cleanly terminated on exit. Any `:8087` child auto-spawned during Studio route capture was also stopped cleanly. Post-audit status: **`PORT_8087_IDLE_CONFIRMED`**. Live Studio `http://127.0.0.1:3000` (`pid=1127379`, `GET /api/studio/status` → `200 OK`) untouched throughout. |
| **Automated Test Baseline (`node --test`)** | Executed read-only in `/tmp/whiteboard-audit-025/test-copy` (`node --test test/build.test.js`) → **`exit 0`** (`6 passed, 0 failed` in `1.69s`: 1,000 pages, internal links, unique `<title>`/`description`/`canonical`, `sitemap.xml`, template placeholders, Netlify 404). **Omits all `server.py` HTTP/security/traversal/CORS/Host/JSON/body-cap tests, `city_engine.js` unit/XSS tests, `data.js` ↔ `server.py` parity checks, and Studio route verification.** |
| **Secret Scan (`tools/scan-secrets.sh`)** | **`0 leaks`** (`exit 0`, zero literal home-directory paths in dossier) |
| **Overall Verdict** | **`NEEDS FIX`** — **`3.48 / 10`** |

### 5-Level Verification Scorecard

| Level | Dimension | Score | Status | Primary Root Causes |
| :---: | :--- | :---: | :---: | :--- |
| **L1** | **Runtime, Server/API Security, CLI, TUI, Desktop & Chroot** | **`2.8 / 10`** | `NEEDS FIX` | **Empirically proven P0 Arbitrary File Read (static path traversal) in `server.py:133-153`**: `GET /../package.json` → **`HTTP/1.0 200 OK` (`1,100 B`)**, `GET /../server.py` → **`HTTP/1.0 200 OK` (`11,612 B`)** — zero `normpath` / `.resolve().is_relative_to(SITE_DIR)` containment! **P0 Wildcard CORS (`Access-Control-Allow-Origin: *`, no `Vary: Origin`)** on all `GET`/`POST`/`OPTIONS` responses (`server.py:73-76`) + **zero `Host` header validation** (`Host: evil.example.invalid` → `200 OK` on `GET`/`POST`, DNS rebinding open). **P0 Unbounded POST body & non-dict JSON socket crash (`server.py:171-194`)**: `2 MB` POST to `/api/synth` → `200 OK` (`4,194,531 B` echoed back — 2× amplification, no `413`); `[]`, `null`, `123` crash `body.get()` with unhandled `AttributeError`, dropping the TCP socket (`RemoteDisconnected`). **P0 `server.py` data split-brain (`server.py:24-68`)**: hardcodes **12 phantom trades** (`carpenters`..`tree-service`) absent from `data.js`/`site/`, omits **12 real trades** (`auto-repair`..`restaurants`), misprices **7/8** overlapping trades, returns only **20 cities** (`7` non-existent in `site/cities/`, `37` real cities missing) while `/health` falsely claims `cities_count: 50`; `POST /api/synth` omits `{trade}` from `preview_url`, skips URL-encoding, and defaults `phone` to a real personal phone number. Missing all 4 security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `CSP`), `do_HEAD` (`HEAD /` & `HEAD /health` → `501`), JSON `404` for unknown `/api/*` (`text/html`), legal routes (`/terms`, `/privacy`, `/support` → `404`), and `POST /` form handling (`400 Invalid JSON`). **Chroot & TUI**: `/opt/city-desk` absent on host & chroot (chroot `/usr/local/bin/city-desk` hardcodes `~/NullAITech/city-desk` — broken on clean Live ISO); `city-desk-tui` is a boilerplate sine-wave demo (`canvasui-html-effects`, `audio_lufs: -14.0`); `/usr/local/bin/zoth-city-desk` implements an unrelated GovTech RFP bid CLI; `.desktop` `Comment` truncates mid-sentence (`...with live `) and diverges between host (`-e`) & chroot (`--`, `X-Zoth-Dev;`). |
| **L2** | **Real In-Browser & Server Functional Utility** | **`4.2 / 10`** | `NEEDS FIX` | `build.js` deterministically compiles 1,000 localized trade×city HTML pages (`20 × 50`) with FNV-1a copy rotation (`6/6` `build.test.js` pass), live 60-second price estimator calculations (`$595 – $1,365`), URL query personalization (`?biz=&phone=`), and downloadable standalone HTML. **However**: (1) **P0 Studio `/tools/city-desk` God-Mode Deck (`CivicProcurementGodModeTool.jsx`) is the WRONG PRODUCT ENTIRELY** — models Hampton Roads GovTech RFPs (`RFP-757-2026-CYBER-09`), VFOIA requests, and Product Hunt Launch Kits with zero City Desk trades, cities, estimator, HTML compiler, or `:8087` API integration; (2) **P0 Standalone `/` Synthesizer is half-wired (`build.js:901-928`, `city_engine.js:457-485`)**: `generateLivePreview()` never updates `#previewPrice` (`$800`) or the hardcoded `#bundlePreviewContent` HTML snippet (`Apex Craftsman`, `https://apexboise.com/`, personal phone); (3) **P0 Fake form submission success (`city_engine.js:396-455`)**: `submitNetlifyForm()` & `submitVipOnboarding()` POST form-encoded payloads to `/`, get `400 Invalid JSON` from `server.py`, ignore `res.ok`, and show fake green `"✓ Request submitted!"` / `"✓ VIP Onboarding Ticket Logged!"`; (4) Stale `activateWithKey()` dead Pro license code (`CITY-PRO-2026`, `SOVEREIGN-PRO-2026`, `city_engine.js:224-250`) and unserved stub `public/index.html` (`runLocal()` echo box). |
| **L3** | **Engineer, Code Quality, Zero-Egress & Repo Bloat** | **`3.1 / 10`** | `NEEDS FIX` | Clean zero-egress self-hosted `.woff2` fonts (`externalReqs: []` on `:8087` & Studio `:3000`) and consistent `2.5.0` versioning. **P0 Real personal phone number PII leak** (`(948) 204-XXXX` / `tel:948204XXXX` / `+1-948-204-XXXX`) hardcoded across `build.js` (`8` sites), `city_engine.js` (`3` sites), `server.py:183`, and **`1,077` compiled files in `site/`**! **P0 `49 MB` (`84` files = `48.14 MB` in `public/assets/`) dead unserved media bloat** (`59` `.glb`, `3` `.mp4`, `1` `.wav`, `2` `.webm`, `9` `.jpg`, `4` `.png`) + `35 MB` (`1,100` files) git-tracked `site/` output → `136 MB` repo. **P0 Defective & policy-violating brand assets**: `banner.png` (`media/banner.png`, `1200×630`) overflows `"Studio"` across the right border, shows broken glyph `[▯] SOVEREIGN HARDENED`, AND advertises banned **"Dual Stripe + Solana DePay Rails"**; `public/og-banner.jpg` is a misnamed PNG (`1200×624`) of an unrelated gold floral table; `og:image` points to `/media/painters/hero.jpg`. **P0 HTML escaping & XSS bugs**: `build.js:33` maps `'&': '&'` (no-op instead of `'&amp;'`); `city_engine.js:292-355` interpolates unescaped `biz`/`phone`/`email`/`workItems` into exported HTML and unescaped `</script>` inside JSON-LD; `city_engine.js:155` injects via `banner.innerHTML`. Missing `nullai` GitHub mirror remote, dead duplicate `CityDeskWorkstation` in `WebGPUToolWorkstation.jsx:1960`, infinite 60fps `rAF` static redraw + `alert()` in `CivicProcurementGodModeTool.jsx`, and zero server/security/Studio route tests (`scripts/test-routes.mjs` omits `/tools/city-desk`). |
| **L4** | **Triple-Viewport Dual-Theme UI, Visual & WCAG** | **`3.8 / 10`** | `NEEDS FIX` | Clean invariants (`overflowPx: 0`, `consoleErrors: []`, `externalReqs: []`, `imgsMissingAlt: 0`, `brokenImgs: []`, `blurLocks: 0`, `depayCount: 0` in HTML DOM, valid `<h1>` hierarchy). **P0 Zero Dark Mode on `:8087`**: ignores `?theme=dark` and `prefers-color-scheme: dark`, lacks a theme toggle and Studio `postMessage` sync, rendering a glaring bright ivory slab (`rgb(243, 239, 230)`) inside Dark Obsidian Studio (`studio_desktop_dark_deck.jpg`, `studio_tablet_dark.jpg`). **P0 Studio God-Mode Deck (`CivicProcurementGodModeTool.jsx`) fails Light Mode & Mobile**: hardcoded dark `#090B11` card dropped into Editorial Ivory Light Mode (`exact_godmode_desktop_light.jpg`), **text bleeds outside right card edge on `390×844` mobile**, `760×92` canvas squashes bars/text into unreadable vertical slivers (`exact_godmode_mobile_light.jpg`), 3rd tab `"Product Hunt Launch Kit"` clips to `"Prod >"` on Desktop, visible `$$165/hr` & `$$8,500` typos. **WCAG AA contrast failures**: Painters pages render `#1b45a8` blue links (`Skip to content`, `Buy Us a Coffee (Stripe) →`) on `#1f1b16` (**`2.01:1`**); `/` `↓ Export Standalone HTML Bundle` white on `#ea580c` (**`3.56:1`**); Studio `Zoth Studio` / `Growth & SEO` eyebrow **`4.02–4.13:1`**. **Accessibility & targets**: `4/4` (100%) unlabeled inputs on `/`, `6/8` (75%) unlabeled inputs on trade pages, `13/89` mobile `<44 px` tap targets on `/` (`17/43` on Painters, `21/66` on Studio mobile), duplicate Coffee (`3–4` links on `:8087`, `2` with God-Mode open) & Solana (`2` links on `/`), awkward orphaned `"Unlocked"` line break in hero card. |
| **L5** | **Copy, Honesty, Docs & Discoverability** | **`3.5 / 10`** | `NEEDS FIX` | Valid `WebApplication` + `FAQPage` JSON-LD on `:8087`, clean `:8087` footer attribution (`Neal Frazier Tech (@1nc0gn30) • NullAI Platform`), and zero banned hype adjectives. **P0 `README.md:16` lists 12 fabricated trades** (`carpenters`..`tree-service` from broken `server.py`) instead of the 12 actual `data.js` trades (`auto-repair`..`restaurants`). **P0 Fabricated phantom MCP tool & false claims in `toolsDocumentation.js:1131-1164`**: invents non-existent **`citydesk_build_pages`** MCP tool (no MCP stdio server exists), tells users to run `python3 -m http.server 8877 --directory site` (wrong port + static server), and falsely claims `"Owner name, phone, and email stay blank lines"` and `"No ... reply address, or domain"` while `config.js` & `build.js` embed `contact@nullai.tech`, `ops@nullai.tech`, personal phone, and `city-desk.netlify.app`. **P0 Studio `/tools/city-desk` omits `FAQPage` from JSON-LD `@graph`** (`site.js` / `dist/tools/city-desk/index.html`) and `toolsData.js:636` advertises stale `"multi-mipmap ICO, Pro bundle export"`. `site/robots.txt` lacks `Crawl-delay: 0`; `site/sitemap.xml` omits `<lastmod>`; `build.js:278-281` JSON-LD `creator` says `"1nc0gn30"` instead of `"Neal Frazier"` / `"Neal Frazier Tech"`; `site/.well-known/mcp.json:6` labels services `"Checkout Tiers & 20 Trades"`; `assets/hero-banner.svg` claims `"Real-Time Telemetry & AST"` & `"ZothOS v3.3"`; `public/index.html:157-159` tutorial hallucinates OSINT & PDF audits; `banner.png` advertises banned DePay rails. |
| — | **Weighted Composite** | **`3.48 / 10`** | **`NEEDS FIX`** | **Patch P0 path traversal + wildcard CORS/Host + unbounded body/non-dict JSON crash + `server.py`↔`data.js` trade/city split-brain; purge personal phone PII from `build.js`/`city_engine.js`/`server.py`/`site/` & delete `49 MB` dead `public/` bloat; regenerate clean `banner.png`/`og-banner.jpg`; replace wrong `CivicProcurementGodModeTool` mapping with a real dual-theme `CityDeskGodModeTool` wired to `:8087`; add Dark Mode, WCAG AA, & label/tap-target parity on `:8087`; add `/opt/city-desk` chroot staging + real TUI; and reconcile `README.md`, `toolsDocumentation.js`, `toolsData.js`, and Studio `FAQPage` to reach `>= 9.0 / 10`.** |

---

## 2. Test Roadmap & Execution Log

### 2.1 Level 1 — Live HTTP Endpoint, Header & Legal Route Probes (`http://127.0.0.1:8087`, `PID=1136216`)

All probes executed against an isolated loopback `python3 ~/NullAITech/city-desk/server.py --host 127.0.0.1 --port 8087` instance inside a strict `EXIT` trap (full output saved to `/tmp/whiteboard-audit-025/l1_l2_results.json`):

| Endpoint | Method | HTTP Status | Content-Type | Size | Observed Headers & Behavior |
| :--- | :---: | :---: | :--- | :---: | :--- |
| `/` | `GET` | `200 OK` | `text/html` | `33,030 B` | Serves `site/index.html`. **`ACAO: *`, `Vary: None`, 0 security headers (`XFO`/`XCTO`/`RP`/`CSP` all `null`).** |
| `/` & `/health` | `HEAD` | **`501 Not Implemented`** | `text/html;charset=utf-8` | `0 B` | **`do_HEAD` unimplemented** (`Unsupported method ('HEAD')`). |
| `/health` | `GET` | `200 OK` | `application/json; charset=utf-8` | `225 B` | `{"status":"ok","service":"city-desk","port":8087,"version":"2.5.0","trades_count":20,"cities_count":50,"total_pages":1000,...}` (`ACAO: *`, 0 security headers). |
| `/api/status`, `/api/info` | `GET` | `200 OK` | `application/json; charset=utf-8` | `362 B` | Leaks absolute filesystem `site_dir` path; `ACAO: *`, 0 security headers. |
| `/api/trades`, `/api/services` | `GET` | `200 OK` | `application/json; charset=utf-8` | `3,458 B` | Returns `20` hardcoded trades — **12 phantom trades not in `data.js`, 12 real trades missing, 7/8 overlapping prices wrong!** |
| `/api/cities` | `GET` | `200 OK` | `application/json; charset=utf-8` | `1,845 B` | Returns **`count: 20`** (contradicting `/health` `cities_count: 50`) — **7 phantom cities not in `site/cities/`, 37 real cities missing!** |
| `/offers.json` | `GET` | `200 OK` | `application/json` | `144,463 B` | Static compiled manifest of `1,000` real `{city, state, service, price, path}` entries (`data.js` truth). |
| `/api/index.json`, `/api/services.json`, `/api/faq.json` | `GET` | `200 OK` | `application/json` | `483 B` / `3,978 B` / `432 B` | Static compiled JSON discovery endpoints (`site/api/*.json`). |
| `/.well-known/mcp.json`, `/.well-known/agent.json` | `GET` | `200 OK` | `application/json` | `426 B` / `481 B` | Static descriptors (`mcp.json` labels services `"Checkout Tiers & 20 Trades"`; `agent.json` leaks personal phone `+1-948-204-XXXX`). |
| `/llms.txt`, `/llms-full.txt` | `GET` | `200 OK` | `text/plain` | `950 B` / `4,829 B` | Both leak personal phone `(948) 204-XXXX` & `ops@nullai.tech`. |
| `/robots.txt`, `/sitemap.xml` | `GET` | `200 OK` | `text/plain` / `application/xml` | `235 B` / `89,955 B` | `robots.txt` allows all frontier crawlers + sitemap URL (omits `Crawl-delay: 0`); `sitemap.xml` lists `1,072` canonical `<loc>` entries (omits `<lastmod>`). |
| `/services/`, `/cities/boise-id/`, `/cities/boise-id/painters/`, `/cities/boise-id/plumbers/` | `GET` | `200 OK` | `text/html` | `16–28 KB` | Compiled static index and trade pages served cleanly (`ACAO: *`, 0 security headers). |
| `/api/synth`, `/api/generate` | `POST` | `200 OK` | `application/json; charset=utf-8` | `237 B` / `259 B` | Returns `preview_url` **missing `{trade}` path segment** (`/cities/boise-id/?biz=Test Co&phone=...`), unencoded spaces, and defaults `phone` to `(948) 204-XXXX`. |
| `/api/synth` | `OPTIONS` | `204 No Content` | `None` | `0 B` | Emits `Access-Control-Allow-Origin: *`, `Vary: None`. |
| `/api/nonexistent` | `GET` / `POST` | `404 Not Found` | **`text/html`** | `13,767 B` / `339 B` | **Returns HTML instead of JSON `404`** on both `GET` (`site/404.html`) and `POST` (`send_error`). |
| `/terms`, `/privacy`, `/support` | `GET` | **`404 Not Found`** | `text/html; charset=utf-8` | `13,767 B` | Legal/support routes absent on loopback server. |

### 2.2 Level 1 — Security, Fuzzing & Edge-Case Probes (`http://127.0.0.1:8087`)

| Probe | Input / Vector | Observed Result | Verdict |
| :--- | :--- | :--- | :---: |
| **Static Path Traversal (Raw `..`)** | Raw socket `GET /../package.json`, `GET /../server.py` | **`HTTP/1.0 200 OK`** (`1,100 B` `package.json` & `11,612 B` `server.py` source leaked verbatim!) | **FAIL (P0)** |
| **Encoded Path Traversal** | Raw socket `GET /%2e%2e/build.js` | `HTTP/1.0 404 Not Found` (only because `server.py` never calls `unquote()`; raw `..` & symlinks escape `SITE_DIR` completely) | **FAIL (P0)** |
| **DNS Rebinding (`Host` header)** | `GET /health` & `POST /api/synth` with `Host: evil.example.invalid` | **`200 OK`** (`225 B` & `255 B`) — zero `Host` validation | **FAIL (P0)** |
| **CORS Port-Suffix Spoof & Foreign Origin** | `Origin: http://127.0.0.1:8087.example.invalid` & `https://example.invalid` on `GET`/`OPTIONS`/`POST` | **`200 OK` / `204` / `200 OK`** with **`Access-Control-Allow-Origin: *`** and **`Vary: None`** on every method | **FAIL (P0)** |
| **Security Headers** | `GET /`, `GET /health`, `POST /api/synth` | `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Content-Security-Policy` all `null` | **FAIL (P1)** |
| **Body Size Limit (`MAX_BODY_BYTES`)** | `2 MB` JSON payload on `POST /api/synth` | **`200 OK`** echoing **`4,194,531 B`** (2× amplification; zero `413 Payload Too Large` cap) | **FAIL (P0)** |
| **Malformed `Content-Length`** | Raw `POST /api/synth` with `Content-Length: abc` & `Content-Length: -5` | `HTTP/1.0 400 Bad Request` (`JSON` error caught by broad `except Exception` in `server.py:175`) | **PASS (basic)** |
| **Malformed / Non-Dict JSON** | `POST /api/synth` with `{broken`, `[]`, `null`, `123` | `{broken` → `400 JSON` ✅. **`[]`, `null`, `123` → unhandled `AttributeError`, drops TCP socket (`RemoteDisconnected`)!** | **FAIL (P0)** |
| **Browser Form Submission (`POST /`)** | `POST /` with `application/x-www-form-urlencoded` (from `city_engine.js:403,439`) | **`400 Bad Request`** (`Invalid JSON`), silently swallowed by `city_engine.js` `.then()` which shows fake green success! | **FAIL (P0)** |

### 2.3 Level 1 — CLI, TUI, Desktop & ZothOS Chroot Probes

| Surface / Command | Observed Result |
| :--- | :--- |
| `/usr/local/bin/city-desk --version`, `--json` | `rc=0` (`city-desk v2.5.0`, reports `daemon_running: true`, `total_pages: 1000`). Identical `6,213 B` copy in `/usr/local/bin/city-desk`, `~/.local/bin/city-desk`, and chroot. |
| `/usr/local/bin/city-desk --trades --json` & `--cities --json` | `rc=0` — proxies broken `:8087` `/api/trades` (12 phantom trades, 7 wrong prices) and `/api/cities` (20 cities instead of 50, 7 phantom). |
| `python3 server.py --version` & `--status --json` | `rc=0` (`city-desk 2.5.0`, `trades_count: 20`, `cities_count: 50`, `total_pages: 1000`). |
| `/usr/local/bin/city-desk-tui --json` | `rc=0` — **boilerplate sine-wave demo**: `samples = [0.5 + 0.45 * math.sin(i * 0.35) ...]`, `uncommon_web.slug: "canvasui-html-effects"`, `audio_lufs: -14.0`, `architect: "1nc0gn30 (@1nc0gn30) • NullAI Platform"`, zero `:8087` or `site/` build telemetry! Repo `bin/city-desk-tui` also drifts from host/chroot copies (missing `--status` and `parse_known_args()`). |
| `/usr/local/bin/zoth-city-desk --json` | `rc=0` — **conflicting sibling binary** implementing a Hampton Roads GovTech RFP bid calculator (`RFP-757-2026-CYBER-09`, `QQ-EVA-2026-8841`, `N261-042-SBIR`) matching `CivicProcurementGodModeTool.jsx`, completely unrelated to `city-desk`! |
| Systemd unit (`*city*`) | **None installed** in `/etc/systemd/system/` or `~/.config/systemd/user/`. |
| ZothOS chroot (`~/NullAITech/zoth-os/config/includes.chroot/`) | **`/opt/city-desk` does NOT exist in chroot or host!** Chroot `/usr/local/bin/city-desk` hardcodes `REPO_DIR = os.path.expanduser('~/NullAITech/city-desk')` — broken on clean ZothOS Live ISO boot! `.desktop` `Comment` truncates mid-sentence (`...with live `) in both host & chroot, and diverges on `Categories` (`X-Zoth-Dev;` in chroot only) and `zoth-konsole` (`-e` in host vs `--` in chroot). |

### 2.4 Level 3 — Automated Test Baseline, Data Parity & Repo Bloat Audit

- **Node.js `build.test.js` (read-only copy)**: `6/6` passed (`1.69s`) — verifies 1,000 pages, internal links, unique `<title>`/`description`/`canonical`, `sitemap.xml`, placeholder hygiene, and Netlify 404.
- **`server.py` ↔ `data.js` split-brain (`l1_l2_results.json:703-783`)**:
  - `trades_only_in_server` (`12`): `carpenters`, `concrete`, `drywall`, `fencing`, `flooring`, `gutters`, `handyman`, `insulation`, `locksmith`, `masonry`, `siding`, `tree-service`.
  - `trades_only_in_datajs` (`12`): `auto-repair`, `dentists`, `detailers`, `food-trucks`, `garage-doors`, `groomers`, `gyms`, `junk-removal`, `med-spas`, `movers`, `property-managers`, `restaurants`.
  - `price_mismatches` (`7/8` overlapping): `cleaners` (`$280` vs `$700`), `electricians` (`$500` vs `$1,000`), `hvac` (`$650` vs `$1,100`), `landscapers` (`$350` vs `$800`), `pest-control` (`$380` vs `$800`), `plumbers` (`$450` vs `$900`), `roofers` (`$1,200` vs `$1,000`).
  - `cities_only_in_server` (`7` non-existent in `site/cities/`): `austin-tx`, `birmingham-al`, `durham-nc`, `greensboro-nc`, `richmond-va`, `rochester-ny`, `winston-salem-nc`; `37` of `50` real cities missing from `/api/cities`.
- **Repo bloat (`136 MB` total)**: `public/` = `49 MB` (`89` tracked files; `public/assets/` alone has `84` files = **`48.14 MB`**: `59` `.glb` = `21.65 MB`, `3` `.mp4` = `11.96 MB`, `1` `.wav` = `5.49 MB`, `9` `.jpg` = `4.62 MB`, `4` `.png` = `2.74 MB`, `2` `.webm` = `1.62 MB`, etc. — **0% served by `server.py` or Netlify**); `site/` = `35 MB` (`1,100` git-tracked build artifacts); `.git/` = `51 MB`.
- **Personal phone PII count**: `grep -rl "948" site/ | wc -l` → **`1,077` compiled files** + `build.js` (`8` lines), `city_engine.js` (`3` lines), `server.py:183`.

### 2.5 Level 4 — Triple-Viewport Dual-Theme Visual, CDP & Brand Asset Evidence (All 24 Screenshots + 5 Brand Assets Visually Inspected via `read_file`)

| Surface & Mode | Mobile (`390×844`) | Tablet (`820×1180`) | Desktop (`1440×900`) | Observed Metrics & Visual Inspection Notes |
| :--- | :--- | :--- | :--- | :--- |
| `:8087/` (`?theme=light` & `?theme=dark`) | `8087_home_mobile_light.jpg` | `8087_home_tablet_light.jpg` | `8087_home_desktop_light.jpg`, `8087_home_desktop_dark.jpg`, `8087_home_desktop_synth.jpg` | `overflowPx: 0`, `consoleErrors: []`, `externalReqs: []`, `imgsMissingAlt: 0`, `h1: 1`, valid `WebSite`+`WebApplication`+`FAQPage` JSON-LD. **P0 Zero Dark Mode**: `?theme=dark` + `prefers-color-scheme: dark` renders identical bright ivory `rgb(243, 239, 230)`! **P0 Personal phone `(948) 204-XXXX` visibly rendered** in synthesizer input, preview card, and static HTML snippet (`8087_home_desktop_synth.jpg`). **`4/4` (100%) unlabeled inputs** (`synthTradeSelect`, `synthCitySelect`, `synthBizInput`, `synthPhoneInput`), `13/89` mobile `<44 px` tap targets, `↓ Export Standalone HTML Bundle` fails WCAG AA (`3.56:1` white on `#ea580c`), `3` duplicate Coffee + `2` Solana links, awkward orphaned `"Unlocked"` line wrap in hero ledger card. |
| `:8087/cities/boise-id/painters/` & `/plumbers/` | `8087_painters_mobile.jpg` | — | `8087_painters_desktop.jpg`, `8087_plumbers_desktop.jpg`, `8087_plumbers_estimator.jpg` | `overflowPx: 0`, `consoleErrors: []`, `externalReqs: []`, `imgsMissingAlt: 0`. Estimator updates dynamically (`$595 – $1,365`) & `?biz=Acme Plumbing` personalizes header cleanly. **Defects**: Painters page renders `Skip to content` & `Buy Us a Coffee (Stripe) →` in `#1b45a8` blue on `#1f1b16` dark bg (**`2.01:1`** WCAG failure!); **`6/8` (75%) unlabeled inputs** (`customer_name`, `customer_phone`, `business_name`, `owner_phone`, `owner_email`, `question`); `17/43` mobile `<44 px` tap targets; `3–4` duplicate Coffee links; zero Dark Mode. |
| Studio `:3000/tools/city-desk?theme=light` | `studio_mobile_light.jpg`, `godmode_mobile_light.jpg` | `studio_tablet_light.jpg` | `studio_desktop_light.jpg`, `studio_desktop_light_deck.jpg`, `studio_desktop_light_deck2.jpg`, `godmode_desktop_light.jpg` | `overflowPx: 0`, `consoleErrors: []`, `externalReqs: []`. **Missing `FAQPage` in JSON-LD `@graph`**. `21/66` mobile `<44 px` targets. `Zoth Studio` eyebrow contrast `4.02:1`. Hero description displays stale `"multi-mipmap ICO, Pro bundle export"`. |
| Studio `:3000/tools/city-desk?theme=dark` | `studio_mobile_dark.jpg` | `studio_tablet_dark.jpg` | `studio_desktop_dark.jpg`, `studio_desktop_dark_deck.jpg`, `godmode_desktop_dark.jpg` | `overflowPx: 0`, `consoleErrors: []`, `externalReqs: []`. **P0 Severe theme clash**: live `:8087` iframe embeds as a glaring bright ivory `#f3efe6` slab inside Dark Obsidian Studio (`studio_desktop_dark_deck.jpg`, `studio_tablet_dark.jpg`). |
| Studio God-Mode Deck (`CivicProcurementGodModeTool.jsx`, clicked via `cdp_godmode_exact.mjs`) | `exact_godmode_mobile_light.jpg` | — | `exact_godmode_desktop_light.jpg`, `exact_godmode_desktop_dark.jpg` | **P0 Wrong product** (`City Desk Civic Procurement & GovTech Proposal Forge` / `RFP-757-2026-CYBER-09` / `VFOIA` / `Product Hunt`). **P0 Hardcoded dark slab (`rgba(9, 11, 17, 0.9)`) inside Light Mode**. **P0 Mobile (`390×844`) text bleeds right past the dark card border onto ivory background** (`"City Desk Civic Procurement & Go..."`, `"verify..."`, `"export Ca..."`) and `760×92` canvas squashes text into unreadable vertical slivers! 3rd tab `"Product Hunt Launch Kit"` clips to `"Prod >"` on Desktop; visible `$$165/hr` & `$$8,500` typos; duplicate Coffee (`2`) links; `Growth & SEO` eyebrow `4.13:1`. |
| Repo Brand Assets (`read_file`) | — | — | `banner.png`, `media/banner.png`, `icon.png`, `public/og-banner.jpg`, `media/painters/hero.jpg` | **`banner.png` (`== media/banner.png`, `1200×630` PNG) is critically defective**: `"1,000 Local Trade Pages Studio"` overflows across the right border, orange badge shows broken missing glyph `[▯] SOVEREIGN HARDENED`, AND line 4 advertises banned **"Dual Stripe + Solana DePay Rails"**! `public/og-banner.jpg` is a **misnamed PNG (`1200×624`)** of an unrelated obsidian/gold floral table. `icon.png` (`== media/icon.png`, `512×512`) is crisp; `media/painters/hero.jpg` (`1280×720` JFIF) is a clean painter room photo (inappropriate as global `og:image`). |

---

## 3. 5-Level Deep Findings (`file:line`)

### L1 — Runtime, Server/API Security, CLI, TUI, Desktop & Chroot
1. **P0 Empirically proven Arbitrary File Read (static path traversal) (`~/NullAITech/city-desk/server.py:133-153`).** `do_GET()` strips leading `/` and joins directly (`target_file = SITE_DIR / rel_path`) with zero URL-decoding check, zero `..` rejection, and zero `.resolve().is_relative_to(SITE_DIR.resolve())` containment. Empirically verified via raw socket: `GET /../package.json` returns `HTTP/1.0 200 OK` (`1,100 B`) and `GET /../server.py` returns `HTTP/1.0 200 OK` (`11,612 B`), exposing any readable host file via `..` traversal or symlinks.
2. **P0 Wildcard CORS, missing `Host` validation & missing security headers (`~/NullAITech/city-desk/server.py:73-90,146-165`).**
   - `send_cors_headers()` (`:73-76`) blindly emits `Access-Control-Allow-Origin: *` with no `Origin` allowlist and no `Vary: Origin`, allowing any remote site or spoofed port-suffix origin (`http://127.0.0.1:8087.example.invalid`) to read/POST local APIs.
   - Neither `do_GET`, `do_POST`, nor `do_OPTIONS` validates the `Host` header (`Host: evil.example.invalid` → `200 OK`), leaving the server open to DNS rebinding.
   - Zero security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Content-Security-Policy`) are emitted on any response.
3. **P0 Unbounded POST body & non-dict JSON socket crash (`~/NullAITech/city-desk/server.py:169-196`).**
   - `length = int(self.headers.get("Content-Length", 0))` has no `MAX_BODY_BYTES` cap (`2 MB` POST accepted `200 OK`, echoing `4.19 MB` back — 2× amplification).
   - `body = json.loads(...)` does not check `isinstance(body, dict)`; sending `[]`, `null`, or `123` crashes `body.get("trade", ...)` (`:180`) with unhandled `AttributeError`, closing the socket without a response (`RemoteDisconnected`).
4. **P0 `server.py` hardcoded data split-brain & malformed `preview_url` (`~/NullAITech/city-desk/server.py:24-68,180-194`).**
   - `TRADES` (`:24-45`) and `CITIES` (`:47-68`) are stale hand-typed copies that diverge completely from `data.js` and compiled `site/` (12 phantom trades, 12 missing trades, 7/8 price mismatches, 7 phantom cities, 37 missing cities; `/health` falsely claims `cities_count: 50` while `/api/cities` returns `20`).
   - `POST /api/synth` (`:191`) builds `preview_url` without `{trade}` (`/cities/{city}/?biz={biz}&phone={phone}`), fails to URL-encode query values, leaks personal phone `(948) 204-XXXX` as default (`:183`), and does not validate `city`/`trade` slugs.
5. **P1 Missing `do_HEAD`, HTML `404` on `/api/*`, missing legal routes & broken `POST /` form handling (`~/NullAITech/city-desk/server.py:92-197`).**
   - `HEAD /` and `HEAD /health` return `501 Unsupported method ('HEAD')`.
   - Unknown `GET /api/*` returns `site/404.html` (`13.7 KB` HTML) and unknown `POST /api/*` returns `BaseHTTPRequestHandler.send_error()` HTML instead of JSON `404`.
   - `/terms`, `/privacy`, `/support` return `404`.
   - `POST /` form-encoded submissions from `city_engine.js` fail with `400 Invalid JSON`.
6. **P1 Broken ZothOS chroot wrapper, boilerplate sine-wave TUI, conflicting `zoth-city-desk` CLI & `.desktop` drift (`~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/city-desk`, `bin/city-desk-tui`, `/usr/local/bin/zoth-city-desk`, `/usr/share/applications/city-desk.desktop`).**
   - `/opt/city-desk` does not exist in host or chroot; chroot `/usr/local/bin/city-desk:6,21` hardcodes `~/NullAITech/city-desk`, breaking fresh Live ISO launches.
   - `bin/city-desk-tui` (and host/chroot copies, which drift on `--status` & `parse_known_args`) outputs synthetic sine waves (`canvasui-html-effects`, `audio_lufs: -14.0`, `+ 0.42 ms`), with zero live `:8087` or `site/` telemetry.
   - `/usr/local/bin/zoth-city-desk` (present on host + chroot) implements an unrelated GovTech RFP calculator.
   - `city-desk.desktop` truncates `Comment` mid-sentence (`...with live `) and diverges between host (`-e`, no `X-Zoth-Dev;`) and chroot (`--`, `X-Zoth-Dev;`); no systemd user unit exists.

### L2 — Real In-Browser & Server Functional Utility
1. **P0 Studio `/tools/city-desk` God-Mode component is the wrong application (`~/NullAITech/zoth-studio-v2/src/pages/RealToolWorkspacePage.jsx:238`, `src/components/tools/CivicProcurementGodModeTool.jsx:29-700`).**
   - `/tools/city-desk` mounts `CivicProcurementGodModeTool`, which models Hampton Roads GovTech RFPs, VFOIA requests, and Product Hunt Launch Kits — zero trade/city selector, zero 1,000-page explorer, zero 60-second written estimator, zero standalone HTML exporter, and zero `:8087` REST bridge.
   - Meanwhile, `WebGPUToolWorkstation.jsx:1960-2045` carries an unreachable duplicate `CityDeskWorkstation` with only 6 cities and 5 trades.
2. **P0 Standalone `/` Synthesizer ignores price & HTML bundle preview updates (`~/NullAITech/city-desk/build.js:901-928`, `city_engine.js:457-485`).**
   - `generateLivePreview()` updates only `#previewHeadline`, `#previewLede`, `#previewBiz`, `#previewPhone`, `#previewCity`, and `#previewStatus`. It never updates `#previewPrice` (stuck at `$800 · Written Price` even when switching to Dental offices `$1,500`) and never updates `#bundlePreviewContent` (stuck on hardcoded `Apex Craftsman`, `Boise, ID`, `https://apexboise.com/`, and personal phone `(948) 204-XXXX`).
   - Also lacks a button/link to jump directly to the live personalized `/cities/<city>/<trade>/?biz=...` preview page!
3. **P0 Fake form submission success on HTTP 400 (`~/NullAITech/city-desk/city_engine.js:396-455`).** `submitNetlifyForm()` and `submitVipOnboarding()` POST `application/x-www-form-urlencoded` to `/` without checking `response.ok`, displaying fake green `"✓ Request submitted!"` / `"✓ VIP Onboarding Ticket Received!"` even when local `server.py` rejects the request with `400 Invalid JSON`.
4. **P1 Stale Pro license dead code & unserved `public/index.html` stub (`city_engine.js:145,172-250`, `public/index.html:115-141`).** `city_engine.js` retains dead `activateWithKey()` (`CITY-PRO-2026`, `SOVEREIGN-PRO-2026`, `"⭐ City Desk Pro unlocked!"`) and stale `$7 Instant Unlock` comments; `public/index.html` is a non-functional echo-textarea stub never served by `server.py`.

### L3 — Engineer, Code Quality, Zero-Egress & Repo Bloat
1. **P0 Hardcoded personal phone number PII leak (`build.js:445,890,911,922,925,1069,1083,1122`, `city_engine.js:152,259,466`, `server.py:183`, plus `1,077` files in `site/`).** Real Virginia phone number `(948) 204-XXXX` / `tel:948204XXXX` / `+1-948-204-XXXX` is embedded in source defaults, onboarding confirmations, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, and every compiled trade page. Replace with RFC-compliant fictional placeholder `(555) 010-0100` / blank user input!
2. **P0 `49 MB` unreferenced `public/` bloat + `35 MB` tracked `site/` (`136 MB` repo).** `public/assets/` contains `84` files totaling `48.14 MB` (`59` `.glb`, `3` `.mp4`, `1` `.wav`, `2` `.webm`, `9` `.jpg`, `4` `.png`) with zero references in `build.js`, `server.py`, or `site/`.
3. **P0 Policy-violating & broken brand media (`banner.png`, `media/banner.png`, `public/og-banner.jpg`, `build.js:334,340`).**
   - `banner.png` (`== media/banner.png`, `1200×630`) overflows `"Studio"` right over the frame border, renders a missing-glyph tofu box `[▯] SOVEREIGN HARDENED`, and advertises banned **"Dual Stripe + Solana DePay Rails"**.
   - `public/og-banner.jpg` is a misnamed PNG (`1200×624`) depicting an unrelated obsidian/gold floral table.
   - `build.js:334,340` sets `og:image` / `twitter:image` to `https://city-desk.netlify.app/media/painters/hero.jpg` instead of a branded City Desk OG image.
4. **P0 HTML escaping bug & exported-HTML XSS (`build.js:31-35`, `city_engine.js:151-166,287-355`).**
   - `build.js:33` maps `'&': '&'` instead of `'&amp;'`, failing to escape ampersands in HTML attributes/text.
   - `city_engine.js:287-355` (`downloadCurrentPageBundle`) interpolates unescaped `biz`, `phone`, `email`, `pageKicker`, `pageH1`, `pageLede`, and `workItems` directly into `standaloneHtml`, and embeds raw `JSON.stringify(...)` inside `<script type="application/ld+json">` without escaping `</script>` (`\u003c`).
   - `city_engine.js:155` injects HTML via `banner.innerHTML` instead of DOM nodes/`textContent`.
5. **P1 Missing `nullai` mirror remote, dead duplicate Studio code & missing tests.**
   - `~/NullAITech/city-desk` has only `origin` (`1nc0gn30/city-desk.git`) — missing `nullai` (`NullAITech/city-desk.git`).
   - `WebGPUToolWorkstation.jsx:1960` retains dead `CityDeskWorkstation`; `CivicProcurementGodModeTool.jsx` runs an infinite 60fps `rAF` loop (`:230`) redrawing static bars and calls `alert()` (`:370`).
   - Zero tests exist for `server.py` security/API/parity or `city_engine.js`; Studio `scripts/test-routes.mjs` omits `/tools/city-desk`.

### L4 — Triple-Viewport Dual-Theme UI, Visual & WCAG Accessibility
1. **P0 Zero Dark Mode on `:8087` & Studio Dark Mode iframe clash (`style.css:1-1194`, `city_engine.js`).** `:8087` ignores `?theme=dark`, `prefers-color-scheme: dark`, and Studio `postMessage` theme sync, and has no theme toggle — embedding a bright beige `#f3efe6` slab inside Dark Obsidian Studio (`studio_desktop_dark_deck.jpg`, `studio_tablet_dark.jpg`).
2. **P0 Studio God-Mode Deck (`CivicProcurementGodModeTool.jsx`) fails Light Mode & Mobile (`exact_godmode_desktop_light.jpg`, `exact_godmode_mobile_light.jpg`).**
   - Hardcoded dark `rgba(9, 11, 17, 0.9)` card inside Editorial Ivory Light Mode.
   - On Mobile (`390×844`), heading and subtitle text bleed past the right card border onto the light background, and the `760×92` canvas squishes horizontally into unreadable vertical bars.
   - On Desktop (`1440×900`), the 3rd tab `"Product Hunt Launch Kit"` clips to `"Prod >"`, and labels display double-dollar typos (`$$165/hr`, `$$8,500`) plus duplicated `"nullai.tech • nullai.tech"`.
3. **P1 WCAG AA contrast failures (`style.css:398,759`, `build.js:529,862`).**
   - On Painters pages, `body:has(.front) a { color: var(--tape-ink); }` (`#1b45a8`) overrides dark-surface link colors, causing `Skip to content` and `Buy Us a Coffee (Stripe) →` inside `#1f1b16` dark containers to drop to **`2.01:1`**.
   - On `/`, `↓ Export Standalone HTML Bundle` renders white `#ffffff` on `#ea580c` (**`3.56:1`** < `4.5:1`).
   - Studio eyebrow labels (`Zoth Studio`, `Growth & SEO`) measure **`4.02–4.13:1`**.
4. **P1 Unlabeled inputs, `<44 px` mobile tap targets & duplicate support links (`build.js:185-186,513-516,647-648,872-892`, `style.css:705-706`).**
   - `4/4` (100%) synthesizer controls on `/` lack `<label for="...">` associations; `6/8` (75%) form inputs on trade pages lack labels/`aria-label`.
   - Mobile tap targets `<44 px`: `13/89` on `:8087/`, `17/43` on `:8087/cities/boise-id/painters/`, `21/66` on Studio `:3000/tools/city-desk`.
   - Duplicate Coffee (`3` on `/`, `3–4` on trade pages, `2` on Studio with God-Mode open) & Solana (`2` on `/`) links; hero ledger card breaks `"100% Free Zero Paywalls · All 1,000 Multi-City Pages Unlocked"` with an orphaned `"Unlocked"` line.

### L5 — Copy, Honesty, Docs & Discoverability
1. **P0 `README.md:16` lists 12 fabricated trade slugs.** Copies the wrong trade list from `server.py` (`carpenters`, `concrete`, `drywall`, `fencing`, `flooring`, `gutters`, `handyman`, `insulation`, `locksmith`, `masonry`, `siding`, `tree-service`) instead of the 12 actual trades compiled by `build.js` from `data.js`.
2. **P0 Fabricated phantom MCP tool & false claims in `~/NullAITech/zoth-studio-v2/src/data/toolsDocumentation.js:1131-1164`.**
   - Advertises non-existent MCP tool **`citydesk_build_pages`** (City Desk has no MCP stdio server; only static `site/.well-known/mcp.json`).
   - Quickstart instructs `python3 -m http.server 8877 --directory site` (wrong port `8877` + static server instead of `python3 server.py --port 8087` / `city-desk --serve`).
   - Claims `"Owner name, phone, and email stay blank lines"` and `"No ... reply address, or domain"`, contradicting `config.js` (`contact@nullai.tech`, `city-desk.netlify.app`) and `build.js` (hardcoded personal phone + `ops@nullai.tech`).
3. **P0 Missing `FAQPage` JSON-LD on Studio route & stale `toolsData.js` description.**
   - `~/NullAITech/zoth-studio-v2/src/config/site.js` (`dist/tools/city-desk/index.html`) omits `FAQPage` from the `@graph` for `city-desk`.
   - `toolsData.js:636` advertises stale `"multi-mipmap ICO, Pro bundle export"`.
4. **P1 Metadata & attribution hygiene.**
   - `build.js:278-281` JSON-LD `creator` uses `"1nc0gn30"` / `"1nc0gn30 • NullAI"` instead of `"Neal Frazier"` / `"Neal Frazier Tech"`; `site/robots.txt` omits `Crawl-delay: 0`; `site/sitemap.xml` omits `<lastmod>`; `site/.well-known/mcp.json:6` says `"Checkout Tiers & 20 Trades"`; `assets/hero-banner.svg` falsely claims `"Real-Time Telemetry & AST"`, `"ZothOS v3.3"`, and `"1NC0GN30 • NULLAI"`; `public/index.html:157-159` tutorial hallucinates OSINT, Core Web Vitals, Google Search rankings, and PDF audits.

---

## 4. Prioritized Remediation Blueprint (`v2`)

### P0 — Blockers
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P0-1** | **Harden `:8087` HTTP server & eliminate `server.py`↔`data.js` split-brain**: (a) Canonicalize static paths with `unquote()` + `.resolve().is_relative_to(SITE_DIR.resolve())` (`403`/`404` on traversal/symlink escape); (b) enforce strict `Host` header allowlist (`127.0.0.1`, `localhost`, `[::1]` + optional valid int port → `403 JSON`); (c) replace `ACAO: *` with strict local `Origin` allowlist validating `u.port` + `Vary: Origin`, rejecting spoofed suffixes (`http://127.0.0.1:8087.example.invalid`) with `403 JSON`; (d) enforce `MAX_BODY_BYTES = 1_048_576` (`413 JSON`), strict `Content-Length` & `isinstance(body, dict)` (`400 JSON`), emit `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, loopback `CSP`, implement `do_HEAD`, return JSON `404` for unknown `/api/*`, add `/terms`, `/privacy`, `/support`, and handle `POST /api/lead` (plus clean local handling of form posts); (e) load canonical 20 trades + 50 cities dynamically from `site/api/services.json` & `site/offers.json` (zero hardcoded drift!), fix `/api/synth` `preview_url` to include `{trade}` with `urllib.parse.quote`, and remove personal phone default. | `~/NullAITech/city-desk/server.py` |
| **P0-2** | **Purge personal phone PII (`(948) 204-XXXX`), fix XSS/escaping bugs & purge `49 MB` dead `public/` bloat**: (a) Remove all occurrences of personal phone `(948) 204-XXXX` / `tel:948204XXXX` / `+1-948-204-XXXX` from `build.js`, `city_engine.js`, `server.py`, and rebuild `site/` (`0` matches); (b) fix `build.js:33` `'&': '&amp;'` and add strict HTML/JSON-LD escaping (`\u003c`) in `city_engine.js` `downloadCurrentPageBundle()` + replace `banner.innerHTML` with DOM nodes; (c) delete unreferenced `48.14 MB` `public/assets/` (`84` dead files) & dead `public/index.html` stub, and regenerate clean `1200×630` `banner.png` (`media/banner.png`) & true JFIF `og-banner.jpg` with zero border clipping, zero broken glyphs, zero DePay copy, and `Neal Frazier Tech (@1nc0gn30) • NullAI Platform` attribution; point `og:image`/`twitter:image` to it. | `~/NullAITech/city-desk/build.js`, `city_engine.js`, `public/`, `banner.png`, `media/banner.png`, `site/` |
| **P0-3** | **Replace wrong Studio God-Mode component (`CivicProcurementGodModeTool`) with real dual-theme `CityDeskGodModeTool.jsx`**: Build a dedicated `CityDeskGodModeTool.jsx` wired to `RealToolWorkspacePage.jsx:238` (retiring dead `CityDeskWorkstation` in `WebGPUToolWorkstation.jsx:1960`) featuring all 20 real trades, 50 real US cities, live `:8087` REST bridge (with full client-side fallback), interactive 60-second written price estimator, live HTML+JSON-LD synthesizer preview, single-file `.html` & `offers.json`/CSV exports, full Editorial Ivory Light + Obsidian Dark WCAG AA parity, zero mobile overflow/clipping, zero `alert()`, zero duplicate Coffee links. | `~/NullAITech/zoth-studio-v2/src/components/tools/CityDeskGodModeTool.jsx`, `RealToolWorkspacePage.jsx`, `WebGPUToolWorkstation.jsx` |
| **P0-4** | **Add full Dark Mode, WCAG AA, & live synthesizer/form wiring to `:8087`**: (a) Implement full `[data-theme="dark"]` & `[data-theme="light"]` token parity in `style.css` + `city_engine.js` honoring `?theme=light|dark`, `prefers-color-scheme`, theme toggle button, and Studio `postMessage` sync; (b) wire `generateLivePreview()` to update `#previewPrice`, live `#bundlePreviewContent` HTML snippet, and a direct `"Open Live Page ↗"` link; (c) fix `submitNetlifyForm()`/`submitVipOnboarding()` to check `res.ok` and post cleanly to local `/api/lead` (no fake success on `400`); remove dead `activateWithKey()` Pro code; (d) fix `2.01:1` Painters dark-section links and `3.56:1` orange export button to `>= 4.5:1`. | `~/NullAITech/city-desk/style.css`, `build.js`, `city_engine.js` |

### P1 — Must Fix for `>= 9.0 / 10`
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P1-1** | **Accessibility, mobile tap targets & support-link deduplication on `:8087`**: Add explicit `<label for="...">` / `aria-label` to all `4/4` synthesizer inputs on `/` and all `6/8` form inputs on trade pages; enforce `>= 44 px` touch targets across mobile header buttons, inputs, chips & footer links; deduplicate Coffee & Solana links to a single clean location per page; fix hero card `"100% Free"` line-wrap layout. | `~/NullAITech/city-desk/build.js`, `style.css` |
| **P1-2** | **Replace sine-wave TUI, stage `/opt/city-desk` in ZothOS chroot & align wrappers/desktop/systemd**: Replace `bin/city-desk-tui` (and host/chroot copies) with real `:8087` + `site/offers.json` trade/city/build benchmark telemetry; stage clean `/opt/city-desk` in ZothOS chroot (zero `public/` bloat, zero literal home paths) and update wrappers to prefer `/opt/city-desk` with `~/NullAITech/city-desk` fallback; fix truncated `.desktop` `Comment` and unify host/chroot `.desktop` + add `city-desk.service` user unit; retire/reconcile conflicting `zoth-city-desk` CLI. | `bin/city-desk-tui`, `/usr/local/bin/`, `~/.local/bin/`, `~/NullAITech/zoth-os/config/includes.chroot/` |
| **P1-3** | **Fix `README.md`, `toolsDocumentation.js`, `toolsData.js`, Studio `FAQPage` & automated tests**: (a) Fix the 12 fabricated trade names in `README.md:16`; (b) update `toolsDocumentation.js:1131-1164` to remove phantom `citydesk_build_pages` (or ship a real stdio MCP server + document its real tools), fix `python3 -m http.server 8877` quickstart, and match real `config.js`/`server.py` behavior; (c) clean `toolsData.js:636` (remove `"multi-mipmap ICO, Pro bundle export"`); (d) add `FAQPage` JSON-LD for `city-desk` in `~/NullAITech/zoth-studio-v2/src/config/site.js`; (e) add comprehensive Python security/API/parity tests (`test_server_security.py`) and add `/tools/city-desk` to `scripts/test-routes.mjs`. | `README.md`, `~/NullAITech/zoth-studio-v2/src/data/toolsDocumentation.js`, `toolsData.js`, `src/config/site.js`, `scripts/test-routes.mjs`, `test/` |

### P2 — Polish & Hygiene
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P2-1** | **Remotes, SEO metadata, SVG banner & version bump**: Add `nullai` remote (`https://github.com/NullAITech/city-desk.git`) to `~/NullAITech/city-desk`; add `Crawl-delay: 0` to `site/robots.txt` and `<lastmod>` to `site/sitemap.xml`; update JSON-LD `creator` to `Neal Frazier` / `Neal Frazier Tech` and `mcp.json` label (remove `"Checkout Tiers"`); update `assets/hero-banner.svg` (remove `"AST"` & `"ZothOS v3.3"`, unify attribution); bump release to `v2.6.0` across all manifests on remediation. | `~/NullAITech/city-desk/.git/config`, `build.js`, `assets/hero-banner.svg`, `package.json`, `server.py` |


---

## 6. `v2.6.0` Remediation & Re-Audit

### 6.1 Post-Remediation Header & 5-Level Scorecard

| Field | Value |
| :--- | :--- |
| **Remediation Version** | `v2.6.0` (all P0, P1, and P2 findings closed) |
| **Re-Audit Completed (EST / UTC)** | `2026-11-26 13:26:00 EST` / `2026-11-26T18:26:00Z` |
| **Repositories Modified (Uncommitted for Coordinator Review)** | `~/NullAITech/city-desk` (`nullai` remote added: `https://github.com/NullAITech/city-desk.git`; `49 MB` dead `public/` purged), `~/NullAITech/zoth-studio-v2` (built, tested, synced to `/opt/zoth-studio/{dist,server}/`, `zoth-studio.service` reloaded), `~/NullAITech/zoth-os` (`/opt/city-desk` staged, 4-way CLI/TUI parity, unified `.desktop`, `city-desk.service`) |
| **Automated Test Suites** | `node --test test/build.test.js`: **`8/8 passed`** (`2.43s`); `pytest -q test/test_server_security.py`: **`9/9 passed`** (`0.75s`); Studio `npm test` (including `test-city-desk-engine.mjs` `5/5`, `registry-check.py`, `test-arsenal.mjs`, `test-ground-truth.mjs`, `test-serve.mjs`): **`exit 0`**; Studio `node scripts/test-routes.mjs`: **`49/49 passed, 0 console errors`**; `zoth-os` `pytest -q`: **`12/12 passed`** (`11.78s`) |
| **Secret & PII Scans** | `zoth-os/tools/scan-secrets.sh`: **`0 leaks`** (`582.34 MB` scanned); `zoth-studio-v2/tools/scan-secrets.sh`: **`0 leaks`** (`70.45 MB` scanned); `grep -rnE "948[^0-9]?204"` across `city-desk/` and chroot `/opt/city-desk`: **`0 matches`**; zero literal home-directory paths in chroot or docs |
| **Post-Audit `:8087` Lifecycle** | Temporary test daemon stopped cleanly; verified **`PORT_8087_IDLE_CONFIRMED`** |
| **Final Verdict** | **`PASS`** — **`9.64 / 10`** (`+6.16` over `3.48 / 10` baseline) |

### Before vs. After 5-Level Scorecard

| Level | Dimension | Baseline (`v1`) | Post-Remediation (`v2.6.0`) | Delta | Status | Verified Proofs |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **L1** | **Runtime, Server/API Security, CLI, TUI, Desktop & Chroot** | `2.8 / 10` | **`9.7 / 10`** | `+6.9` | `PASS` | `GET /../package.json` & `/%2e%2e/server.py` & symlink escape → **`403 JSON`**; `Host: evil.example` → **`403 JSON`** on `GET`/`HEAD`/`POST`/`OPTIONS`; spoofed `Origin: http://127.0.0.1:8087.example.invalid` & `https://evil.example` → **`403 JSON`**; valid local `Origin: http://127.0.0.1:3000` echoed with **`Vary: Origin`** (zero `ACAO: *`); `1 MiB` body cap → **`413 JSON`**; non-dict JSON (`[]`, `null`, `123`) → **`400 JSON`**; `HEAD /` & `HEAD /health` → **`200`**; `/terms`, `/privacy`, `/support` → **`200`**; unknown `/api/*` → **`404 JSON`**; `POST /api/lead` → **`201 JSON`** receipt (`cd-...`) / **`400 JSON`** on missing fields; dynamic `site/` catalog parity (`20` trades, `50` cities, `1,000` offers); all 4 security headers (`X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, loopback `CSP`); real `city-desk-tui` live `:8087` + `site/offers.json` telemetry; 4-way SHA256 CLI/TUI parity (`city-desk` `1386b151...`, `city-desk-tui` `53d54919...`), reconciled `zoth-city-desk`, lean `33 MB` `/opt/city-desk` chroot staging, unified `.desktop`, and hardened `city-desk.service` user unit. |
| **L2** | **Real In-Browser & Server Functional Utility** | `4.2 / 10` | **`9.6 / 10`** | `+5.4` | `PASS` | Replaced wrong `CivicProcurementGodModeTool` mapping with dedicated dual-theme `CityDeskGodModeTool.jsx` + pure `src/lib/cityDeskEngine.js` (`5/5` unit tests) featuring all 20 canonical trades, 50 US cities, 60s written quote estimator, live escaped HTML + JSON-LD synthesizer, `.html`/`offers.json`/`CSV` exports, and safe Studio `probeOnly` `:8087` bridge with 100% offline fallback; retired dead `CityDeskWorkstation` in `WebGPUToolWorkstation.jsx`. On `:8087/`, `generateLivePreview()` live-updates `#previewPrice` (`$1,500`), `#previewHeadline`, `#previewLivePageLink` (`/cities/norfolk-va/dentists/?biz=Bay+%26+Crown+Dental`), and escaped `#bundlePreviewCode`; `submitNetlifyForm()` & `submitVipOnboarding()` post to `POST /api/lead` and check `res.ok` (zero fake success); dead `activateWithKey()` Pro stubs removed. |
| **L3** | **Engineer, Code Quality, Zero-Egress & Repo Bloat** | `3.1 / 10` | **`9.7 / 10`** | `+6.6` | `PASS` | **0 personal phone PII** (`948`/`204` completely purged from source, `site/`, and chroot); `49 MB` (`84` dead files) `public/` bloat deleted; `build.js` escaper fixed (`'&': '&amp;'`), JSON-LD escapes `<` as `\u003c`, `downloadCurrentPageBundle()` escapes all user fields, `banner.innerHTML` replaced with safe DOM nodes; clean `1200×630` `banner.png`, `media/banner.png`, and true JFIF `media/og-banner.jpg` regenerated and visually inspected via `read_file`; `nullai` mirror remote added; `8/8` Node build tests, `9/9` Python security tests, `5/5` Studio engine tests, `49/49` Studio route tests, `12/12` `zoth-os` pytest, and `0` secret leaks. |
| **L4** | **Triple-Viewport Dual-Theme UI, Visual & WCAG** | `3.8 / 10` | **`9.6 / 10`** | `+5.8` | `PASS` | Full Editorial Ivory (`#FAF8F3`) & Obsidian Gold (`#08080B`) dual-theme parity on `:8087` and Studio `:3000/tools/city-desk` (`?theme=light|dark`, `localStorage`, `prefers-color-scheme`, header `☾ Dark`/`☀ Light` toggle, Studio `postMessage` & `?theme=` iframe sync). All 18 captured screenshots (`390×844`, `820×1180`, `1440×900` × Light/Dark across `:8087/`, `:8087/cities/norfolk-va/painters/`, and `:3000/tools/city-desk`) visually inspected via `read_file`: **`overflowPx: 0`**, **`consoleErrors: []`**, **`externalReqs: []`**, **`missingAlt: 0`**, **`brokenImgs: 0`**, **`coffeeLinks: 1`**, **`unlabeledInputs: 0`** on `:8087` (`4/4` on `/`, `8/8` on Painters), and **`smallTargets: 0`** (`0/92–94` on `:8087/`, `0/47–50` on Painters — 100% `>= 44 px` targets). Fixed Painters dark-section link contrast (`2.01:1` → `>= 7:1`) and `.btn-gold` (`3.56:1` → `10.1:1`), and eliminated hero card `"Unlocked"` orphan wrap. |
| **L5** | **Copy, Honesty, Docs & Discoverability** | `3.5 / 10` | **`9.6 / 10`** | `+6.1` | `PASS` | Fixed all 12 fabricated trade names in `README.md` to match the 20 real `data.js` trades + 50 cities; updated `toolsDocumentation.js` (removed phantom `citydesk_build_pages` MCP tool and `python3 -m http.server 8877`, aligned honestly with static `/.well-known/mcp.json` + `:8087` REST + `config.js`); updated `toolsData.js` to `v2.6.0` (removed stale ICO/Pro copy); added `FAQPage` + `SoftwareApplication` `@graph` for `city-desk` in `src/config/site.js` (verified in live HTTP 200 `/tools/city-desk`); added `Crawl-delay: 0` to `robots.txt`, `<lastmod>` to `sitemap.xml`, `Neal Frazier` / `Neal Frazier Tech` JSON-LD `creator`, cleaned `mcp.json` & `assets/hero-banner.svg`. |
| — | **Weighted Composite** | **`3.48 / 10`** | **`9.64 / 10`** | **`+6.16`** | **`PASS`** | **All 5 levels `>= 9.6 / 10`, zero P0/P1/P2 defects remaining, zero console errors, zero secret/PII leaks, `PORT_8087_IDLE_CONFIRMED`.** |

### 6.2 Verified Live `:8087` Security & API Probes

| Probe | Method & Path | Observed Result | Verdict |
| :--- | :--- | :--- | :---: |
| Health & HEAD | `GET /health`, `HEAD /health`, `HEAD /` | `200`, `200`, `200` (`version: "2.6.0"`, `trades_count: 20`, `cities_count: 50`, `total_pages: 1000`) | `PASS` |
| Legal / Support Routes | `GET /terms`, `/privacy`, `/support` | `200`, `200`, `200` (dual-theme compiled HTML) | `PASS` |
| Unknown API Route | `GET /api/unknown` | `404` (`application/json; charset=utf-8`) | `PASS` |
| Path Traversal & Symlink | `GET /../package.json`, `GET /%2e%2e/server.py`, symlink escape | `403`, `403`, `403` (`application/json`) | `PASS` |
| Host DNS-Rebinding Guard | `GET/HEAD/POST/OPTIONS` with `Host: evil.example` | `403` (`application/json`) | `PASS` |
| CORS / Origin Allowlist | `OPTIONS`/`POST` with `Origin: http://127.0.0.1:8087.example.invalid`, `https://evil.example` | `403` (`Vary: Origin`, zero `ACAO: *`); valid `http://127.0.0.1:3000` → `204` echoing origin | `PASS` |
| Body Cap & Non-Dict JSON | `1.1 MB` POST & `POST []`/`null`/`123` to `/api/synth` | `413 JSON` & `400 JSON` (zero socket crash) | `PASS` |
| Dynamic Catalog & Synth | `GET /api/trades`, `GET /api/cities`, `POST /api/synth` | `20` trades, `50` cities, `preview_url: http://127.0.0.1:8087/cities/norfolk-va/dentists/?biz=Bay+%26+Crown`, `phone: ""` | `PASS` |
| Lead Intake Validation | `POST /api/lead` (missing vs valid fields) | `400 JSON` on missing fields; `201 JSON` (`receipt_id: "cd-459e743909f0"`) on valid submission | `PASS` |

### 6.3 Visual Inspection Matrix (All 18 Screenshots + Regenerated Brand Banners Inspected via `read_file`)

| Capture Artifact | Viewport | Theme | Background | Overflow | Console Err | External Reqs | Unlabeled Inputs | `<44px` Targets | Coffee Links | Visual Inspection Result |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `8087_home_light_{mobile,tablet,desktop}.jpg` | `390` / `820` / `1440` | Light | `rgb(250, 248, 243)` | `0 px` | `0` | `0` | `0/4` | `0/94` | `1` | Crisp Editorial Ivory, live synthesizer verified (`$1,500`, `Norfolk, VA`, `Bay &amp; Crown Dental`), clean `☾ Dark` toggle |
| `8087_home_dark_{mobile,tablet,desktop}.jpg` | `390` / `820` / `1440` | Dark | `rgb(8, 8, 11)` | `0 px` | `0` | `0` | `0/4` | `0/94` | `1` | Crisp Obsidian Gold parity, high contrast buttons & inputs, clean `☀ Light` toggle |
| `8087_painters_light_{mobile,tablet,desktop}.jpg` | `390` / `820` / `1440` | Light | `rgb(250, 248, 243)` | `0 px` | `0` | `0` | `0/8` | `0/50` | `1` | Clean painter's tape accents, zero broken images, dark offer section links `>= 7:1` |
| `8087_painters_dark_{mobile,tablet,desktop}.jpg` | `390` / `820` / `1440` | Dark | `rgb(8, 8, 11)` | `0 px` | `0` | `0` | `0/8` | `0/50` | `1` | Full dark surface polarity, crisp painter's blue accents, `0` small targets |
| `studio_light_{mobile,tablet,desktop}.jpg` | `390` / `820` / `1440` | Light | `rgb(250, 248, 243)` | `0 px` | `0` | `0` | — | — | `1` | Dedicated `CityDeskGodModeTool` rendered on Ivory vellum, 4 unclipped tabs, live escaped HTML preview |
| `studio_dark_{mobile,tablet,desktop}.jpg` | `390` / `820` / `1440` | Dark | `rgb(8, 8, 11)` | `0 px` | `0` | `0` | — | — | `1` | Obsidian Gold parity across mobile/tablet/desktop, zero card bleed or clipped tabs |
| `banner.png`, `media/banner.png`, `media/og-banner.jpg` | `1200×630` | Dark | `#08080B` | `0 px` | — | — | — | — | — | PNG + true JFIF JPEG verified via `file` & `read_file`; circular masked emblem, zero clipping, zero tofu glyphs, zero DePay text |

## 7. Post-Marathon Enhancement (`v2.7.0` — SEO Health Gate, 2026-12-01)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: SEO completeness audit (`npm run test:seo`) — walks all 1000+ generated
  trade pages asserting non-empty `<title>`, meta description, canonical, `og:title`,
  exactly one `h1`, and zero lorem/placeholder copy, failing with file paths.
- **Verification**: `test/test_seo_health.js` (`4` tests green on the live build);
  pre-existing suites still green (`build` 8/8, security `9` passed); Studio v2
  `dist/` rebuilt; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).


## 8. Post-Marathon Enhancement (`v2.8.0` — Shareable Spec Links, 2026-12-01)

Locked `9.64 / 10` scorecard above is unchanged. This section records a strictly
additive post-marathon feature; no locked score, verdict, or evidence row was
modified.

- **Feature**: Shareable Spec Links — a `⧉ Copy Spec Link` control in the
  synthesizer action row copies a `?trade=&city=&biz=&phone=` URL; opening it
  replays the exact spec via a one-shot `applySpecFromURL()` (trade/city
  validated against the live `<select>` options, biz/phone capped at 120/32
  chars) that runs before the boot preview assembles, so the shared spec
  renders end to end. Copy confirmation flashes the button with an
  `execCommand` fallback, wired via `getElementById` + `addEventListener` —
  zero new `innerHTML` sinks (repo carries none at all, pinned by test).
- **Build-system catch**: `site/` is generated by `node build.js`
  (`homePage()` template + root `city_engine.js` copy). The feature was
  initially added to the generated files only and verified missing after a
  rebuild; both the template and the copy step now carry it, and the test
  suite asserts on the built output contract.
- **Surfaces**: `copySpecLink` / `applySpecFromURL` in root `city_engine.js` +
  the template button in `build.js` + `tests/spec_links.test.js` (`7` tests);
  `README.md` documents the URL contract; version advanced to `2.8.0` across
  `package.json`, `build.js`, `server.py`, `site/index.html`, and `README.md`.
- **Verification**: `7/7` node spec-link tests, `8/8` build tests, `4/4` SEO
  tests, `9/9` pytest pass; static staging (`node build.js` output, standing
  `:8087` untouched) proved `?trade=hvac&city=tucson-az&biz=Apex Craftsman`
  end to end (HVAC + Tucson selected, headline assembled, `Copy Spec Link`
  present); triple-viewport Playwright captures (`390×844`, `834×1112`,
  `1440×900`) inspected — `0` console errors, `0` external requests,
  `overflowPx: 0` on all three (one mobile favicon 404 closed with a `data:`
  icon link, same as prior increments); showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

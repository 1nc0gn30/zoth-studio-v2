# Whiteboard Verification Audit — #017 `ax-powerhouse` (Zoth AX Powerhouse & Contract Studio)

## 1. Header Metadata & 5-Level Scorecard

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#017` — `ax-powerhouse` (**Zoth AX Powerhouse & Contract Studio**) |
| **Audit Mode** | Baseline (`v1`) read-only 5-level audit. Zero edits to `~/NullAITech/zoth-studio-v2` source code or `~/NullAITech/zoth-os` (`git status` clean except audit dossier + `INDEX.md`). |
| **Audit Start (EST / UTC)** | `2026-11-26 06:35:34 EST` / `2026-11-26T11:35:34Z` |
| **Audit Completion (EST / UTC)** | `2026-11-26 06:41:30 EST` / `2026-11-26T11:41:30Z` |
| **Repo & Git State** | `~/NullAITech/zoth-studio-v2` (`main` @ `774676293f2a87b4a9c6287eca9daf96d4c8c10a`, Studio-native workstation — no standalone repo) |
| **Live Server Inspected** | `http://127.0.0.1:3000` (`server/serve.mjs`, untouched) |
| **Live Surfaces Audited** | `/workstations/ax-powerhouse`, `/tools/ax-powerhouse`, `/ax`, `/ax/docs`, `/studio/ax-powerhouse.html`, `/llms.txt`, `/llms-full.txt`, `/ai.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, `/.well-known/ai-plugin.json`, `/.well-known/llms.txt`, `/.well-known/llms-full.txt`, `/.well-known/ai.txt`, `/robots.txt`, `/sitemap.xml`, `/api/tools.json`, `/api/index.json`, `/api/faq.json`, `/api/graph.json`, `/api/services.json`, `/api/netlify-ax.json`, `/api/netlify-ax-mcp.json`, `/api/showcase.json` |
| **Automated Test Baseline** | `npm test` → `exit 0` (`registry-check.py`: 85 tools / 44 workstations / 0 port collisions; `test-dag-engine.mjs`: 8/8; `test-arsenal.mjs`: 85/85; `test-ground-truth.mjs`: 12/12; `test-serve.mjs` + `test-routes.mjs`: 39/39 routes, 0 console errors) — **covers `/ax` & `/ax/docs`, but omits `/workstations/ax-powerhouse`, `/tools/ax-powerhouse`, `/api/tools.json`, and all AX contract invariants** |
| **Overall Verdict** | **`NEEDS FIX`** — **`3.62 / 10`** |

### 5-Level Verification Scorecard

| Level | Dimension | Score | Status | Primary Root Causes |
| :---: | :--- | :---: | :---: | :--- |
| **L1** | **System, Routing, APIs & Security** | **`3.8 / 10`** | `NEEDS FIX` | `server/serve.mjs:44-48` unconditionally intercepts ALL `/api/*` requests with `404 {"error":"Unknown API route."}` **before** checking static `dist/api/*.json`, breaking **`/api/tools.json`, `/api/index.json`, `/api/faq.json`, `/api/graph.json`, `/api/services.json`, `/api/netlify-ax.json`, `/api/netlify-ax-mcp.json`, and `/api/showcase.json`** on live `:3000` even though all 10 files exist in `public/api/` and `dist/api/`. `workstations.js:65` path `/studio/ax-powerhouse.html` returns **`404`**. Zero backend AX probe/lint/compile endpoints exist in `server/studio-api.mjs`. `WorkstationDetailPage.jsx` (`AxPowerhouseWorkstation`) is completely orphaned (`0` imports) and uses `<RouterLink to="/llms.txt">` (SPA 404 trap). `/ax` CTA (`AXShowcasePage.jsx:52`) misroutes to `/tools/netlify-ax`. `site.js:192,206` injects hardcoded `"multi-agent DAG composer, local Ollama pipeline"` keywords into `ax-powerhouse`; `/workstations/ax-powerhouse`, `/tools/ax-powerhouse`, and `/ax` all omit `FAQPage` from JSON-LD `@graph`; `/ax/docs` falls back to the homepage `<title>`. |
| **L2** | **User & AX Contract Utility** | **`2.9 / 10`** | `NEEDS FIX` | Both `/workstations/ax-powerhouse` and `/tools/ax-powerhouse` alias to `WebMcpInspectorGodModeTool` (`RealToolWorkspacePage.jsx:253`) — a W3C `navigator.modelContext` / single-tool JSON-RPC simulator that performs **zero** AX machine contract compilation, **zero** live fetches (`fetchedAxEndpoints: 0`) or validation of `/llms.txt`, `/ai.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, `/robots.txt`, `/sitemap.xml`, or Schema.org JSON-LD `@graph`, and fakes frame latency/timestamps (`:383-397`). Meanwhile, the orphaned `AxPowerhouseWorkstation` (`WorkstationDetailPage.jsx:1293-1411`) is a static 3-tab hardcoded text viewer with zero editing, zero validation, and stale strings. `/ax` is a static showcase whose `/api/tools.json` link returns `404` on `:3000`. |
| **L3** | **Engineer & Code Quality** | **`3.9 / 10`** | `NEEDS FIX` | Split-brain dead code (`WorkstationDetailPage.jsx`, 2,215 lines, 0 imports) + alias collision (`RealToolWorkspacePage.jsx:253` hardcodes `WebMcpInspectorGodModeTool`, which itself hardcodes `"webmcp-protocol-inspector"` eyebrow and `"WebMCP Protocol Suite"` band). Severe cross-manifest count/content drift across 10+ files (`85` actual tools vs `80`, `44`, `30`, `25`; `44` workstations vs `43`, `24`, `18`; divergent stale duplicates in `public/.well-known/{llms.txt,llms-full.txt,ai.txt}`). `WebMcpInspectorGodModeTool.jsx:394` breaks timestamp formatting at 10+ frames (`00:0${nextId}`) and `:364` clips canvas label `"navigator.modelConte"`. Zero unit tests for AX validation/synthesis; `test-routes.mjs` omits `/workstations/ax-powerhouse` and `/tools/ax-powerhouse`. |
| **L4** | **UI, Visual & Accessibility** | **`3.8 / 10`** | `NEEDS FIX` | All 18 `capture.mjs` shots pass `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, and `/ax` renders cleanly in both themes. However, `WebMcpInspectorGodModeTool` renders a **hardcoded jet-black `#090B11` slab inside Editorial Ivory Light Mode** (`workstations_ax-powerhouse_tablet.jpg`, `ws-ax-deck-light-desktop.jpg`) where Light Mode dark ink (`#101828` / `#475467`) paints **black-on-black (~1.1:1 contrast)** across the heading, subtitle, JSON Schema `<textarea>`, tabs, hardening header, and alerts — making the interactive deck unreadable in Light Mode. Desktop 3rd tab clips (`<> Webl >`); canvas text truncates (`navigator.modelConte`); 3 duplicate `"☕ Buy Us a Coffee"` links appear on `ax-powerhouse`; `10/12` inputs are unlabeled (`5/5` on `/ax`, `/ax/docs`); heading hierarchy skips levels (`0` `<h2>` on `/ax` & `/ax/docs`); mobile `<44 px` tap targets fail on `36/97` (`37.1%`) on `ax-powerhouse`, `39/57` (`68.4%`) on `/ax`, and `37/54` (`68.5%`) on `/ax/docs` (including `22×22 px` copy icon buttons). |
| **L5** | **Copy, Honesty & Documentation** | **`3.7 / 10`** | `NEEDS FIX` | Direct hero-vs-tool contradiction: promises *"Agent Experience (AX) machine contract compiler, schema validator, and API forge"* directly above *"WebMCP Protocol Inspector & Schema Security Firewall"* (`webmcp-protocol-inspector`). `toolsDocumentation.js` lacks an `ax-powerhouse` entry, falling back (`:3617-3657`) to phantom MCP tool `ax_powerhouse_execute`, non-existent CLI `zoth run ax-powerhouse --input ./params.json`, and false *"Standalone modular repository architecture"*. `ToolMotionShowcase.jsx` lacks an `ax-powerhouse` override. Stacked duplicate `git clone` bars disagree on GitHub org (`NullAITech` vs `1nc0gn30`). Raw backticks `` (`npm run registry:check`) `` render literally on `/ax`. `mcp.json:5` duplicates `"NullAI (nullai.tech), NullAI (nullai.tech)"`; `services.json` & `agent.json` retain stale commercial `$99–$997` / `"instantCheckout": true` copy; orphaned `AxPowerhouseWorkstation` fabricates `sovereign@zoth.studio`. |
| — | **Weighted Composite** | **`3.62 / 10`** | **`NEEDS FIX`** | **Build a real AX Machine Contract Compiler & Live Manifest Auditor, fix `serve.mjs` static `/api/*.json` 404 regression, reconcile all AX manifests to ground truth (`85` tools / `44` workstations), and restore Light/Dark + WCAG parity to reach `>= 9.0 / 10`.** |

---

## 2. Test Roadmap & Execution Log

### 2.1 Level 1 — Live HTTP Endpoint & AX Manifest Audit (`http://127.0.0.1:3000`)

| Endpoint | HTTP Status | Content-Type | Size | Freshness & Schema Findings |
| :--- | :---: | :--- | :---: | :--- |
| `GET /workstations/ax-powerhouse` | `200 OK` | `text/html; charset=utf-8` | `19,240 B` | Prerendered (`dist/workstations/ax-powerhouse/index.html`). Accurate `<title>` & `canonical`, `SoftwareApplication` in JSON-LD, **missing `FAQPage`**, polluted `<meta name="keywords">` (`multi-agent DAG composer, local Ollama pipeline`). Hydrates `WebMcpInspectorGodModeTool` instead of AX Powerhouse. |
| `GET /tools/ax-powerhouse` | `200 OK` | `text/html; charset=utf-8` | `22,905 B` | Not prerendered (`dist/tools/ax-powerhouse/` missing — SPA `dist/index.html` fallback). Raw HTML serves homepage `<title>`; client hydration updates `<title>` and renders the exact same `WebMcpInspectorGodModeTool` alias collision. |
| `GET /ax` | `200 OK` | `text/html; charset=utf-8` | `19,555 B` | Prerendered (`dist/ax/index.html`). JSON-LD includes `AboutPage` + `WebAPI` (no `SoftwareApplication`, no `FAQPage`). Primary CTA routes to `/tools/netlify-ax` (`AeoGraphEngineGodModeTool`). |
| `GET /ax/docs` | `200 OK` | `text/html; charset=utf-8` | `22,905 B` | Not prerendered; `siteConfig.routes['/ax/docs']` missing, so `document.title` remains the generic Studio homepage title (`Zoth Studio // 85 Sovereign Open-Access Tools...`) even after hydration. |
| `GET /studio/ax-powerhouse.html` | **`404 Not Found`** | `text/plain` | `9 B` | `Not found` — dead legacy path declared in `src/data/workstations.js:65` (`public/studio/` and `dist/studio/` do not exist). |
| `GET /llms.txt` | `200 OK` | `text/plain; charset=utf-8` | `9,625 B` | Valid Markdown, **stale counts**: claims `80 Studio tools (56 in-browser/WebGPU + 24 local CLI)` (actual: `85` tools in `tools.json`). |
| `GET /llms-full.txt` | `200 OK` | `text/plain; charset=utf-8` | `18,327 B` | **Severely stale**: lists `SECTION 5: 24 NATIVE WORKSTATIONS DIRECTORY` (actual: `44`) and `SECTION 6: 30 AIR-GAPPED MICRO-TOOLS DIRECTORY` (actual: `85`). |
| `GET /ai.txt` | `200 OK` | `text/plain; charset=utf-8` | `1,821 B` | Valid directives (`contact@nullai.tech`, `Allow-Training: yes`), **stale counts**: `80 free open-access tools ... 79 public GitHub repositories ... 43 workstations`. Contradicts orphaned `AxPowerhouseWorkstation` (`sovereign@zoth.studio`, `Disallow: /api/vault/`). |
| `GET /.well-known/mcp.json` | `200 OK` | `application/json; charset=utf-8` | `1,559 B` | Valid JSON, `mcpVersion: "2025-03-26"`, **multiple defects**: `"version": "2.4.0"` (vs `package.json` `2.2.0`), duplicate string `"NullAI (nullai.tech), NullAI (nullai.tech)"` (`:5`), stale `"44 Browser-Native Sovereign Pro Tools Catalog"` (`:25`), commercial `"Stripe Checkout Links"` (`:20`), and 5 of 7 listed resource URIs point to `/api/*.json` which 404 on `:3000`. |
| `GET /.well-known/agent.json` | `200 OK` | `application/json; charset=utf-8` | `1,212 B` | Valid JSON, **stale**: `"80 Studio Tools"` (`56 in-browser + 24 CLI`), `"instantCheckout": true` (`:16`), and 5 of 7 API links point to `/api/*.json` (404 on `:3000`). |
| `GET /.well-known/ai-plugin.json` | `200 OK` | `application/json; charset=utf-8` | `1,008 B` | Valid JSON, **internally inconsistent**: `"name_for_human": "Zoth Studio v2 & 80 Studio Tools"` vs `"name_for_model": "zoth_studio_v2___44_tool_sovereign_pro_workstation"`. |
| `GET /.well-known/llms.txt` / `llms-full.txt` / `ai.txt` | `200 OK` | `text/plain; charset=utf-8` | `7,605 B` / `16,222 B` / `1,270 B` | **Divergent stale duplicates** out of sync with root `/llms.txt` (`9,625 B`), `/llms-full.txt` (`18,327 B`), and `/ai.txt` (`1,821 B`). |
| `GET /robots.txt` | `200 OK` | `text/plain; charset=utf-8` | `1,177 B` | Clean: `Allow: /`, `Crawl-delay: 0`, explicitly allows `Googlebot`, `Google-Extended`, `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Applebot`, etc., plus `Sitemap: https://zoth.nullai.tech/sitemap.xml`. |
| `GET /sitemap.xml` | `200 OK` | `application/xml; charset=utf-8` | `28,340 B` | Valid XML (`lastmod` `2026-11-26`), includes `https://zoth.nullai.tech/workstations/ax-powerhouse` (`:670`). |
| `GET /api/tools.json` | **`404 Not Found`** | `application/json; charset=utf-8` | `30 B` | **`{"error":"Unknown API route."}`** — `public/api/tools.json` (`73,293 B`, `tool_count: 85`) & `dist/api/tools.json` exist on disk, but `server/serve.mjs:44-48` rejects `/api/*` before static file resolution! |
| `GET /api/index.json`, `/api/faq.json`, `/api/graph.json`, `/api/services.json`, `/api/netlify-ax.json`, `/api/netlify-ax-mcp.json`, `/api/showcase.json` | **`404 Not Found`** | `application/json; charset=utf-8` | `30 B` each | **All 7 other static AX/API JSON manifests in `dist/api/` are blocked by `server/serve.mjs:44-48` with `404`!** |
| `GET /api/ax` / `/api/studio/ax/*` | **`404 Not Found`** | `application/json; charset=utf-8` | `30 B` | Zero backend AX probe, live validator, or manifest synthesizer endpoints exist in `server/studio-api.mjs`. |

### 2.2 Level 1 — CLI & ZothOS Reference Parity

| Command / Check | Observed Result |
| :--- | :--- |
| `zoth open ax-powerhouse --json` | `exit 0` ✅ — outputs canonical JSON (`kind: "workstation"`, `route: "/workstations/ax-powerhouse"`, `localUrl: "http://127.0.0.1:3000/workstations/ax-powerhouse"`, `productionUrl: "https://zoth.nullai.tech/workstations/ax-powerhouse"`). |
| `which -a ax-powerhouse zoth-ax` | Not found (`exit 1`) — Studio-native workstation (no standalone CLI binary). |
| `zoth run ax-powerhouse --input ./params.json` | Advertised by `toolsDocumentation.js:3630` fallback, **does not exist** in `bin/zoth.js:389-413` (silently prints help and exits `0`). |
| `~/NullAITech/zoth-os` references | Present in Obsidian Vault skeleton notes (`Workstation ax-powerhouse.md`, `Legacy ax-powerhouse.md`, `MOC Workstations.md`). |

### 2.3 Level 2 — Interactive CDP Audit (`/tmp/whiteboard-audit-017/cdp_probe.mjs`)

Executed against live `http://127.0.0.1:3000` (results saved in `/tmp/whiteboard-audit-017/cdp_probe_results.json`):

| Route / Scenario | Observed DOM, Network & Security Result |
| :--- | :--- |
| `/workstations/ax-powerhouse` (Light & Dark, Desktop & Mobile) | Renders `h1: "Zoth AX Powerhouse & Contract Studio"`, then embeds `WebMcpInspectorGodModeTool` (`hasWebMcpHeading: true`, `hasAxOntology: false`, `hasLlmsTxtMention: false`). **`fetchedAxEndpoints: 0`** — never fetches `/llms.txt`, `/ai.txt`, `/.well-known/mcp.json`, or `/api/tools.json`. `consoleErrors: 0`, `netErrors: 0`. |
| `/tools/ax-powerhouse` (Light & Dark, Desktop & Mobile) | Renders bit-for-bit identical `WebMcpInspectorGodModeTool` alias (`textLength: 8,137` desktop / `8,022` mobile, `coffeeLinks: 3`, `solanaLinks: 1`, `fetchedAxEndpoints: 0`). |
| Interactive clicks on `WebMcpInspectorGodModeTool` (`/workstations/ax-powerhouse`) | Clicking `Unsafe Shell Exec` drops grade to `SCHEMA GRADE: F (10/100)` (`unsafePresetClicked: true`); clicking `Dispatch JSON-RPC Frame` logs synthetic `403 RING BLOCKED` (`hasBlockedFrame: true`, fabricated latency/timestamp, no real RPC/network call); `JSON-RPC 2.0 Wire` (`wireOk: true`) and `WebMCP JS Export` (`exportOk: true`) tabs switch cleanly. |
| XSS injection probe (`<img src=x onerror="window.__xssTriggered=true">`, `<script>...</script>`) | Injected into schema JSON `<textarea>` via native setter; React text escaping held (`xssSafe: true`, zero injected DOM nodes, `window.__xssTriggered === false`). ✅ |
| `/ax` (Light & Dark, Desktop & Mobile) | Renders `AXShowcasePage` (`LocalSystemDossier` + 4 manifest cards). `ldTypes: [Person, WebSite, Organization, WebApplication, SoftwareApplication, WebPage, BreadcrumbList, AboutPage, WebAPI]` (missing `FAQPage`). `fetchedAxEndpoints: 0`. `Open AX Engine in Zoth Studio` links to `/tools/netlify-ax` (`AeoGraphEngineGodModeTool`). `Open Raw Manifest` for `/api/tools.json` targets a live `404` on `:3000`. |
| `/ax/docs` (Light & Dark, Desktop & Mobile) | Renders `AXPage` (`TechnicalReferencePage`). `document.title` falls back to homepage `"Zoth Studio // 85 Sovereign Open-Access Tools, Pantheon Matrix & Local AI Studio"`. `headings: {h1:1, h2:0, h3:0, h4:0, h5:1, h6:3}`. Advertises `GET /api/tools.json` (404 on `:3000`). |
| Orphaned `AxPowerhouseWorkstation` static code walk (`WorkstationDetailPage.jsx:1293-1411`) | Unreachable via router (`0` imports). Contains 3 hardcoded string constants (`schemas['/llms.txt']`, `schemas['/ai.txt']`, `schemas['schema.org/SoftwareApplication']`) with stale counts (`24 zero-egress consoles`, `25 standalone micro-tools`), fake `Agent-Contact: sovereign@zoth.studio`, no editor, no validator, no live fetch, and `<Chip component={RouterLink} to="/llms.txt" />` / `/llms-full.txt` (which trigger `<Route path="*" element={<NotFoundPage />} />` in SPA navigation instead of loading static files!). |

### 2.4 Level 3 — Automated Test Baseline (`npm test`)

Command: `cd ~/NullAITech/zoth-studio-v2 && npm test` (`exit 0`):
- `python3 scripts/registry-check.py`: **PASS** (`85` tools declared, `83` unique loopback ports, `0` collisions, `44` unique workstations).
- `node --test scripts/test-dag-engine.mjs`: **PASS** (`8/8`).
- `node scripts/test-arsenal.mjs`: **PASS** (`85/85` tools verified).
- `node scripts/test-ground-truth.mjs`: **PASS** (`12/12` checks).
- `node scripts/test-serve.mjs` + `scripts/test-routes.mjs`: **PASS** (`39/39` routes hydrated, `0` console errors; includes `/ax` and `/ax/docs`, **omits `/workstations/ax-powerhouse` and `/tools/ax-powerhouse`**). Note: `test-serve.mjs:43-44` specifically asserts `GET /api/unknown-composer-check` returns JSON `404`, which masked the fact that `serve.mjs:44-48` also broke real static `dist/api/*.json` files!

### 2.5 Level 4 — Screenshot Evidence (All 21 `.jpg` Captures Visually Inspected via `read_file`)

| Surface & Mode | Mobile (`390×844`) | Tablet (`820×1180`) | Desktop (`1440×900`) | Observed Metrics & Visual Inspection Notes |
| :--- | :--- | :--- | :--- | :--- |
| `/workstations/ax-powerhouse?theme=light` (`capture.mjs`) | `/tmp/whiteboard-audit-017/light/workstations_ax-powerhouse_mobile.jpg` | `/tmp/whiteboard-audit-017/light/workstations_ax-powerhouse_tablet.jpg` | `/tmp/whiteboard-audit-017/light/workstations_ax-powerhouse_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 133`, `textLength: 8,022–8,137`. **P0 in tablet shot**: black `#090B11` `WebMcpInspectorGodModeTool` card with dark `#101828` text on black (unreadable!). Mobile shot shows two stacked conflicting `git clone` bars (`NullAITech` vs `1nc0gn30`) with clipped URLs and grey inner scrollbar. |
| `/workstations/ax-powerhouse?theme=dark` (`capture.mjs`, `--dark`) | `/tmp/whiteboard-audit-017/dark/workstations_ax-powerhouse_mobile.jpg` | `/tmp/whiteboard-audit-017/dark/workstations_ax-powerhouse_tablet.jpg` | `/tmp/whiteboard-audit-017/dark/workstations_ax-powerhouse_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 133`. Dark hero and embedded WebMCP header are readable, exposing the alias collision directly (`Zoth AX Powerhouse & Contract Studio` → `WebMCP Protocol Inspector & Schema Security Firewall`). |
| `/tools/ax-powerhouse?theme=light` (`capture.mjs`) | `/tmp/whiteboard-audit-017/light/tools_ax-powerhouse_mobile.jpg` | `/tmp/whiteboard-audit-017/light/tools_ax-powerhouse_tablet.jpg` | `/tmp/whiteboard-audit-017/light/tools_ax-powerhouse_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 133`. Bit-for-bit identical collision with `/workstations/ax-powerhouse` — same black-on-black Light Mode failure visible in tablet shot. |
| `/tools/ax-powerhouse?theme=dark` (`capture.mjs`, `--dark`) | `/tmp/whiteboard-audit-017/dark/tools_ax-powerhouse_mobile.jpg` | `/tmp/whiteboard-audit-017/dark/tools_ax-powerhouse_tablet.jpg` | `/tmp/whiteboard-audit-017/dark/tools_ax-powerhouse_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 133`. Bit-for-bit identical to `/workstations/ax-powerhouse` Dark. |
| `/ax?theme=light` (`capture.mjs`) | `/tmp/whiteboard-audit-017/light/ax_mobile.jpg` | `/tmp/whiteboard-audit-017/light/ax_tablet.jpg` | `/tmp/whiteboard-audit-017/light/ax_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 95`, `textLength: 5,926–6,037`. Crisp Ivory editorial layout & contrast; tablet shot shows literal raw backticks `` (`npm run registry:check`) `` in prose. |
| `/ax?theme=dark` (`capture.mjs`, `--dark`) | `/tmp/whiteboard-audit-017/dark/ax_mobile.jpg` | `/tmp/whiteboard-audit-017/dark/ax_tablet.jpg` | `/tmp/whiteboard-audit-017/dark/ax_desktop.jpg` | `overflowPx: 0`, `errors: []`, `imgsMissingAlt: 0`, `buttons: 95`. Clean Obsidian contrast; same literal backticks in tablet prose. |
| Interactive Scrolled Deck & Manifests (`cdp_probe.mjs`) | — | — | `/tmp/whiteboard-audit-017/interactive/ws-ax-deck-light-desktop.jpg`, `ws-ax-deck-dark-desktop.jpg`, `ax-manifests-light-desktop.jpg` | **`ws-ax-deck-light-desktop.jpg` confirms severe P0**: entire JSON Schema `<textarea>`, tabs (`Security Audit`, `JSON-RPC 2.0 Wire`, `WebMCP JS Export`), `SOVEREIGN SCHEMA HARDENING SCORE` header, and alert text render **dark-on-black** inside `#090B11` / `#06080D`. Both Light & Dark deck shots show truncated canvas label `navigator.modelConte` and clipped desktop tab `<> Webl >`. `ax-manifests-light-desktop.jpg` renders clean 2×2 manifest cards (4th card `/api/tools.json` links to live `404`). |

---

## 3. 5-Level Deep Findings (`file:line`)

### L1 — System, Routing, APIs & Security
1. **`server/serve.mjs` breaks ALL static `/api/*.json` AX manifests with HTTP `404` (P0).** `server/serve.mjs:44-48` returns `404 {"error":"Unknown API route."}` for every path starting with `/api/` **before** `resolveFile(req.url)` (`:50`) runs. As a result, all 10 static files built into `dist/api/` — including `/api/tools.json` (`73,293 B`), `/api/index.json`, `/api/faq.json`, `/api/graph.json`, `/api/services.json`, `/api/netlify-ax.json`, `/api/netlify-ax-mcp.json`, and `/api/showcase.json` — fail with `404` on `:3000`, breaking links advertised on `/ax`, `/ax/docs`, `/.well-known/mcp.json`, `/.well-known/agent.json`, `/ai.txt`, and `/llms.txt`.
2. **Dead legacy workstation path `/studio/ax-powerhouse.html` (P1).** `src/data/workstations.js:65` declares `path: "/studio/ax-powerhouse.html"`, which returns `HTTP 404 Not Found` (`9 B`) because `public/studio/` and `dist/studio/` do not exist. (`src/data/zeroEgress.js:54` also references `ax-powerhouse.html` mapped to `/ax`.)
3. **Zero backend AX probe, live validator, or synthesis API routes (P0).** `server/studio-api.mjs` exposes no `/api/studio/ax/*` endpoints for live manifest health inspection, Schema.org / `llms.txt` / `ai.txt` / `mcp.json` / `robots.txt` validation, or canonical manifest generation against live `tools.json` and `workstations.js`.
4. **Orphaned `WorkstationDetailPage.jsx` + broken SPA links to static `.txt` files (P1).** `src/App.jsx:181` routes `/workstations/:workstationId` directly to `RealToolWorkspacePage`, leaving `src/pages/WorkstationDetailPage.jsx` (2,215 lines, including `AxPowerhouseWorkstation` at `:1291-1411`) imported nowhere in `src/`. Worse, `AxPowerhouseWorkstation` (`:1393,1398`) uses `component={RouterLink} to="/llms.txt"` and `to="/llms-full.txt"`, which client-side React Router routes to `<NotFoundPage />` instead of fetching the static files.
5. **`/ax` primary CTA misroutes to `/tools/netlify-ax` (P1).** `src/pages/AXShowcasePage.jsx:52` wires `"Open AX Engine in Zoth Studio"` to `toolRoute="/tools/netlify-ax"`, which `RealToolWorkspacePage.jsx:261` aliases to `AeoGraphEngineGodModeTool` instead of `/workstations/ax-powerhouse`.
6. **SEO/AEO metadata pollution & missing `FAQPage` / `/ax/docs` route meta (P1).**
   - `src/config/site.js:192,206` hardcodes `"multi-agent DAG composer, local Ollama pipeline"` into `<meta name="keywords">` for **every** workstation (including `/workstations/ax-powerhouse` and `/tools/ax-powerhouse`).
   - `src/config/site.js:520-535` (`/ax`) emits `AboutPage` + `WebAPI` with **no `SoftwareApplication` and no `FAQPage`**.
   - `src/config/site.js:580-630` emits `FAQPage` only for `station.id === 'agent-composer'` — `/workstations/ax-powerhouse` and `/tools/ax-powerhouse` omit `FAQPage` completely.
   - `src/config/site.js:128-133` defines `/ax` but omits `/ax/docs`, causing `/ax/docs` to inherit the Studio homepage `<title>`.

### L2 — User & AX Contract Utility
1. **Alias collision delivers the wrong tool — zero AX Powerhouse utility exists (P0).** `src/pages/RealToolWorkspacePage.jsx:253` binds `'ax-powerhouse': WebMcpInspectorGodModeTool`. Users opening **Zoth AX Powerhouse & Contract Studio** at either `/workstations/ax-powerhouse` or `/tools/ax-powerhouse` receive a W3C WebMCP (`navigator.modelContext`) single-tool JSON-RPC simulator with zero ability to inspect, validate, lint, diff, or compile `llms.txt`, `llms-full.txt`, `ai.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, `robots.txt`, `sitemap.xml`, or Schema.org JSON-LD `@graph` contracts.
2. **Zero live Studio manifest probing (`fetchedAxEndpoints: 0`) (P0).** Neither `/workstations/ax-powerhouse`, `/tools/ax-powerhouse`, nor `/ax` fetches live Studio manifests. `WebMcpInspectorGodModeTool.jsx:383-397` (`handleDispatchFrame`) simulates transport frames with synthetic arithmetic (`0.9 + (bytes % 17) * 0.14`) and never makes any network or local API request.
3. **Orphaned `AxPowerhouseWorkstation` is a static 3-tab hardcoded text viewer (P0).** `src/pages/WorkstationDetailPage.jsx:1299-1339` hardcodes 3 static strings (`/llms.txt`, `/ai.txt`, `schema.org/SoftwareApplication`) with no editable text fields, no JSON/syntax/schema validator, no crawler-directive linter, no manifest compiler/export, and no live fetch.

### L3 — Engineer & Code Quality
1. **Systemic cross-manifest count & content drift across 10+ files (P0).** Ground truth (`scripts/registry-check.py` / `public/api/tools.json`) is **`85` tools**, **`44` workstations**, version **`2.2.0`**, yet live manifests disagree everywhere:
   - `public/.well-known/mcp.json:4,5,20,25`: version `2.4.0`, duplicate `"NullAI (nullai.tech), NullAI (nullai.tech)"`, `"44 Browser-Native Sovereign Pro Tools Catalog"`, `"Stripe Checkout Links"`.
   - `public/.well-known/agent.json:3,4,16`: `"80 Studio Tools"` (`56 in-browser + 24 CLI`), `"instantCheckout": true`.
   - `public/.well-known/ai-plugin.json:3,4`: `"80 Studio Tools"` vs `"zoth_studio_v2___44_tool_sovereign_pro_workstation"`.
   - `public/llms.txt` (`9,625 B`): `"80 Studio tools"` vs divergent stale copy `public/.well-known/llms.txt` (`7,605 B`).
   - `public/llms-full.txt:108,137` (`18,327 B`): `"24 NATIVE WORKSTATIONS"`, `"30 AIR-GAPPED MICRO-TOOLS"` vs divergent `public/.well-known/llms-full.txt` (`16,222 B`).
   - `public/ai.txt:17` (`1,821 B`): `"80 free open-access tools ... 79 public GitHub repositories ... 43 workstations"` vs divergent `public/.well-known/ai.txt` (`1,270 B`).
   - `public/api/index.json:3,22`: `"80 Free Open-Access Sovereign Tools"`, `"79 public GitHub repos"`, `"43 workstations"`.
   - `src/pages/GalleryPage.jsx:17`: `"18 role-specialized workstation cadres"`; `Navbar.jsx:53` & `Footer.jsx:35`: `"Architecture Dossiers (43)"` (actual `workstations.js`: `44`).
   - Orphaned `AxPowerhouseWorkstation` (`WorkstationDetailPage.jsx:1306-1307,1319`): `"24 zero-egress consoles"`, `"25 standalone micro-tools"`, `sovereign@zoth.studio`.
2. **Hardcoded wrong-tool identity inside aliased component (P1).** `WebMcpInspectorGodModeTool.jsx:658-666` hardcodes `SovereignEyebrow` to `"webmcp-protocol-inspector"` and `SovereignBand` to `"WebMCP Protocol Suite"` even when rendered on `ax-powerhouse`.
3. **Minor formatting & truncation bugs in `WebMcpInspectorGodModeTool.jsx` (P2).** Line `:394` formats timestamps as `` `00:0${nextId}...` `` (produces `00:010` at 10+ frames), and line `:364` slices canvas node subtitles with `.slice(0, 20)`, cutting `"navigator.modelContext"` into `"navigator.modelConte"`.
4. **Test coverage blind spots (P1).** `scripts/test-routes.mjs` covers `/ax` and `/ax/docs` but omits `/workstations/ax-powerhouse` and `/tools/ax-powerhouse`. `scripts/test-serve.mjs` does not test `GET /api/tools.json` or `GET /api/index.json` (allowing the `serve.mjs` 404 regression to pass `npm test`). Zero unit tests exist for AX manifest linting, compilation, or cross-manifest parity.

### L4 — UI, Visual & Accessibility
1. **Catastrophic black-on-black contrast failure in Editorial Ivory Light Mode (P0).** `WebMcpInspectorGodModeTool.jsx:481,621,686,708,781,807,847,893` hardcodes dark backgrounds (`rgba(9, 11, 17, 0.88)`, `#05070B`, `#06080D`, `rgba(8, 11, 18, 0.9)`) with zero `useTheme().palette.mode` awareness. In Light Mode (`workstations_ax-powerhouse_tablet.jpg`, `tools_ax-powerhouse_tablet.jpg`, `ws-ax-deck-light-desktop.jpg`), MUI injects dark `#101828` / `#475467` ink onto `#090B11` / `#06080D` surfaces (~1.1:1 contrast), rendering the title, subtitle, JSON Schema `<textarea>`, tabs, hardening score header, and alert boxes virtually unreadable.
2. **Duplicate `"☕ Buy Us a Coffee"` links & clipped desktop controls (P1).** `/workstations/ax-powerhouse` and `/tools/ax-powerhouse` render **3 duplicate** `buy.stripe.com` links (`WebMcpInspectorGodModeTool.jsx:554-571`, `RealToolWorkspacePage` support bar, `Footer.jsx`). On `1440px` desktop (`ws-ax-deck-light-desktop.jpg`, `ws-ax-deck-dark-desktop.jpg`), the 3rd tab `"WebMCP JS Export"` clips to `"<> Webl >"`, and canvas node 1 truncates to `"navigator.modelConte"`.
3. **Mobile (`390×844`) tap targets `<44 px` (P1).**
   - `/workstations/ax-powerhouse` & `/tools/ax-powerhouse`: **`36 / 97` (37.1%)** interactive targets `<44 px`, including `Copy clone command` / `Copy Studio clone command` / `Copy ZothOS repository` at **`22×22 px`**, `☕ Buy Us a Coffee` (`36 px`), `◎ Tip SOL` (`38 px`), and all 3 tabs (`38 px`).
   - `/ax`: **`39 / 57` (68.4%)** interactive targets `<44 px`.
   - `/ax/docs`: **`37 / 54` (68.5%)** interactive targets `<44 px`.
4. **Unlabeled form controls & broken heading hierarchy (P1).**
   - `/workstations/ax-powerhouse` & `/tools/ax-powerhouse`: **`10 / 12`** inputs unlabeled (including both `WebMcpInspectorGodModeTool` JSON `<textarea>` controls at `:675-712`), and heading levels skip `h3`/`h4` (`h1:1, h2:4, h3:0, h4:0, h5:2, h6:6`).
   - `/ax`: **`5 / 5`** inputs unlabeled and **`0` `<h2>`** tags (`h1:1, h2:0, h3:2, h4:1, h5:1, h6:3`).
   - `/ax/docs`: **`5 / 5`** inputs unlabeled and **`0` `<h2>`/`<h3>`/`<h4>`** tags (`h1:1, h2:0, h3:0, h4:0, h5:1, h6:3`).
5. **Verified clean invariants:** `overflowPx === 0`, `consoleErrors.length === 0`, and `imgsMissingAlt === 0` across all 18 `capture.mjs` shots and 12 CDP passes.

### L5 — Copy, Honesty & Documentation
1. **Direct page-level contradiction (P0).** Hero promises *"Agent Experience (AX) machine contract compiler, schema validator, and API forge"*, while the embedded interactive workstation immediately below announces *"WebMCP Protocol Inspector & Schema Security Firewall — Validate W3C navigator.modelContext & Anthropic MCP tool schemas"* with `"webmcp-protocol-inspector"` branding.
2. **Phantom MCP tool & CLI in fallback docs (P1).** `src/data/toolsDocumentation.js` has no `'ax-powerhouse'` entry; `getToolDocumentation()` (`:3617-3657`) fabricates `mcpTool: "ax_powerhouse_execute"`, `cliExample: "zoth run ax-powerhouse --input ./params.json"`, and false *"Standalone modular repository architecture"*.
3. **Conflicting duplicate `git clone` bars in hero (P1).** `RealToolWorkspacePage.jsx:333,339` renders `git clone https://github.com/NullAITech/zoth-studio-v2.git` (`Copy CLI`) directly above `git clone https://github.com/1nc0gn30/zoth-studio-v2.git` (`Copy Git Clone`), both visually clipping on `390px` mobile (`workstations_ax-powerhouse_mobile.jpg`).
4. **Stale commercial artifacts & raw markdown syntax (P2).**
   - `public/api/services.json` advertises `$99–$997` services and `FOUNDER25` promo codes with `stripeCheckoutUrl` pointing to `https://github.com/1nc0gn30/zoth-studio-v2`, while `public/api/index.json` declares `100% Free & Open-Access Tools` and `public/.well-known/agent.json:16` still sets `"instantCheckout": true`.
   - `src/pages/AXShowcasePage.jsx:62` renders raw unparsed markdown backticks `` (`npm run registry:check`) `` in plain text (visible in `ax_tablet.jpg`).
   - `src/components/tools/ToolMotionShowcase.jsx` has no `'ax-powerhouse'` override in `TOOL_MOTION_OVERRIDES`, falling back to generic `"Deterministic Sovereign Chronometer"`.

---

## 4. Prioritized Remediation Blueprint (`v2`)

### P0 — Blockers
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P0-1** | **Fix `server/serve.mjs` static `/api/*.json` 404 regression**: check `resolveFile(req.url)` for `GET`/`HEAD` requests under `/api/` (so `dist/api/tools.json`, `index.json`, `faq.json`, `graph.json`, `services.json`, `netlify-ax.json`, `netlify-ax-mcp.json`, `showcase.json` serve `200 application/json`), and return JSON `404 {"error":"Unknown API route."}` only when no static file matches. | `server/serve.mjs:43-58`, `scripts/test-serve.mjs` |
| **P0-2** | **Build a real dedicated `AxPowerhouseGodModeTool` + pure `src/utils/axContractEngine.js` engine** and bind `'ax-powerhouse'` to it (eliminating the `WebMcpInspectorGodModeTool` alias collision). Capabilities: (1) **Live Studio AX Endpoint Auditor** fetching real `/llms.txt`, `/llms-full.txt`, `/ai.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, `/robots.txt`, `/sitemap.xml`, `/api/tools.json`, `/api/index.json` with HTTP status, MIME type, byte size, token estimate, and schema/freshness checks; (2) **Multi-Spec Validator & Linter** for `llms.txt`, `ai.txt`, `robots.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, and Schema.org JSON-LD `@graph` (`WebApplication`/`SoftwareApplication` + `FAQPage` presence, required keys, AI crawler directives, absolute URLs, zero stale counts); (3) **Interactive AX Contract Compiler & Synthesizer** generating synchronized, downloadable `llms.txt`, `ai.txt`, `robots.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, and Schema.org JSON-LD bundles from structured inputs (plus one-click "Sync from Live Zoth Studio Catalog"), with `localStorage` persistence and zero fabricated telemetry. | `src/utils/axContractEngine.js` (new), `src/components/tools/AxPowerhouseGodModeTool.jsx` (new), `src/pages/RealToolWorkspacePage.jsx:253` |
| **P0-3** | **Add live AX probe & contract validation API endpoints in `server/studio-api.mjs`**: `GET /api/studio/ax/audit` (audits live `dist/` / `public/` AX manifests against `tools.json` + `workstations.js` ground truth, reporting status, bytes, token weight, and drift findings) and `POST /api/studio/ax/validate` (server-side schema/syntax/policy validation with `isLocalRequest(req)` CSRF guard). | `server/studio-api.mjs` |
| **P0-4** | **Full Editorial Ivory Light + Obsidian Dark theme parity**: build `AxPowerhouseGodModeTool` with strict `useTheme().palette.mode` tokens (`>= 4.5:1` contrast, warm parchment `#FAF7F0`/`#FFFFFF`/`#F5F1E8` in Light Mode, Obsidian `#090B10`/`#121621` in Dark Mode, zero black slabs in Light Mode), AND fix `WebMcpInspectorGodModeTool.jsx` hardcoded dark backgrounds + clipped desktop tab/canvas label so `webmcp-protocol-inspector` is also readable in Light Mode. | `src/components/tools/AxPowerhouseGodModeTool.jsx`, `src/components/tools/WebMcpInspectorGodModeTool.jsx` |

### P1 — Must Fix for `>= 9.0 / 10`
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P1-1** | **Reconcile all Studio AX manifests to ground truth (`85` tools / `44` workstations / `v2.2.0`)**: fix `public/.well-known/mcp.json` (remove duplicate `NullAI (nullai.tech)`, update `44` → `85`, version `2.2.0`, open-access description), `agent.json` (`80` → `85`, `instantCheckout: false`), `ai-plugin.json` (`44`/`80` → `85`), `public/llms.txt`, `public/llms-full.txt`, `public/ai.txt`, `public/api/index.json`, and synchronize `public/.well-known/{llms.txt,llms-full.txt,ai.txt}` with root copies (or add a build/sync script verified by `npm test`). | `public/.well-known/*`, `public/llms.txt`, `public/llms-full.txt`, `public/ai.txt`, `public/api/index.json` |
| **P1-2** | **Fix dead workstation path & `/ax` CTA routing**: update `src/data/workstations.js:65` (`path: "/workstations/ax-powerhouse"`, `executionType: "hybrid"`, `version: "2.2.0"`, `pullCommand: "zoth open ax-powerhouse"`), wire `AXShowcasePage.jsx:52` `toolRoute="/workstations/ax-powerhouse"`, remove raw backticks at `AXShowcasePage.jsx:62`, and retire/clean up the orphaned `AxPowerhouseWorkstation` static mock in `WorkstationDetailPage.jsx:1291-1411`. | `src/data/workstations.js:63-70`, `src/pages/AXShowcasePage.jsx:52,62`, `src/pages/WorkstationDetailPage.jsx:1291-1411` |
| **P1-3** | **Fix SEO/AEO metadata & JSON-LD `@graph`**: remove hardcoded `"multi-agent DAG composer, local Ollama pipeline"` keywords from `src/config/site.js:192,206` (derive per-station keywords dynamically); add `siteConfig.routes['/ax/docs']`; add dedicated `FAQPage` (3 concrete Q&As) to `/workstations/ax-powerhouse`, `/tools/ax-powerhouse`, and `/ax` (`SoftwareApplication` + `FAQPage`), and prerender `/ax/docs` & `/tools/ax-powerhouse`. | `src/config/site.js:128-210,520-630`, `scripts/prerender.mjs` |
| **P1-4** | **Add honest `'ax-powerhouse'` documentation & deduplicate hero clone/Coffee links**: add a dedicated `'ax-powerhouse'` entry in `src/data/toolsDocumentation.js` (real `/api/studio/ax/*` & `zoth open ax-powerhouse` CLI, zero phantom `ax_powerhouse_execute` or `zoth run`), deduplicate the stacked `git clone` bars for Studio-native workstations, and ensure no duplicate Coffee/Solana buttons inside `AxPowerhouseGodModeTool`. | `src/data/toolsDocumentation.js`, `src/pages/RealToolWorkspacePage.jsx` |
| **P1-5** | **Fix WCAG accessibility, heading hierarchy & mobile `>= 44 px` tap targets**: enforce strict `h1 → h2 → h3` order on `/workstations/ax-powerhouse`, `/ax`, and `/ax/docs`; label 100% of inputs/textareas/selects inside `AxPowerhouseGodModeTool` (`aria-label` / `<label>`); enforce `minHeight: 44` / `minWidth: 44` on all interactive controls on `390×844` mobile (including copy icon buttons). | `src/components/tools/AxPowerhouseGodModeTool.jsx`, `src/pages/AXShowcasePage.jsx`, `src/pages/AXPage.jsx`, `src/pages/RealToolWorkspacePage.jsx` |
| **P1-6** | **Add unit & route/API regression tests**: add `scripts/test-ax-engine.mjs` (`node --test` covering `llms.txt`, `ai.txt`, `robots.txt`, `mcp.json`, `agent.json`, Schema.org JSON-LD validation, compilation, and drift detection), add `/workstations/ax-powerhouse` & `/tools/ax-powerhouse` invariants to `scripts/test-routes.mjs`, and assert `GET /api/tools.json` + `GET /api/index.json` + `GET /api/studio/ax/audit` return `200 JSON` in `scripts/test-serve.mjs`. | `scripts/test-ax-engine.mjs` (new), `scripts/test-routes.mjs`, `scripts/test-serve.mjs`, `package.json` |

### P2 — Polish
| # | Fix | Target Location |
| :-: | :--- | :--- |
| **P2-1** | Add a dedicated `'ax-powerhouse'` entry in `TOOL_MOTION_OVERRIDES` (`ToolMotionShowcase.jsx`) with an AX Contract Ontology / Well-Known Manifest Matrix anchor shape. | `src/components/tools/ToolMotionShowcase.jsx` |
| **P2-2** | Reconcile workstation count copy (`44` vs `43` in `Navbar.jsx:53` & `Footer.jsx:35`, and `18` in `GalleryPage.jsx:17`) by deriving counts dynamically from `workstations.length`. | `src/components/Navbar.jsx:53`, `src/components/Footer.jsx:35`, `src/pages/GalleryPage.jsx:17` |

---

## 5. AGY Perspective

**Feedback.** Auditing `ax-powerhouse` exposed two compounding failures that static code review alone would miss:
1. **A live production server bug (`server/serve.mjs:44-48`)** silently broke every single static `/api/*.json` manifest on `:3000` (`404 Unknown API route.`), undermining the entire AX discovery layer advertised on `/ax`, `/ax/docs`, `/.well-known/mcp.json`, and `/llms.txt` — even though `dist/api/tools.json` (`73 KB`, `85` tools) is sitting right there on disk.
2. **A double workstation failure** where `/workstations/ax-powerhouse` and `/tools/ax-powerhouse` both alias to `WebMcpInspectorGodModeTool` (which not only delivers the wrong domain tool, but renders illegible black-on-black text in Editorial Ivory Light Mode as proven in `ws-ax-deck-light-desktop.jpg`), while the original `AxPowerhouseWorkstation` sits orphaned with hardcoded stale counts (`24`/`25`) and `sovereign@zoth.studio`.

**Enhancements for `v2`.**
- Make `ax-powerhouse` **dogfood Zoth Studio itself**: on load, run a real live audit against Studio's own endpoints (`/llms.txt`, `/ai.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, `/robots.txt`, `/sitemap.xml`, `/api/tools.json`, `/api/index.json`) plus `/api/studio/ax/audit`, displaying live HTTP status, MIME type, byte/token budget, schema score, and drift diagnostics.
- Pair that live auditor with a **6-Spec AX Contract Compiler & Validator** (`llms.txt`, `ai.txt`, `robots.txt`, `/.well-known/mcp.json`, `/.well-known/agent.json`, `Schema.org JSON-LD @graph`) so engineers can author, lint, score, preview token cost, and export a complete open-access AX bundle for *any* site or tool in one click.

**Appreciation.** `zoth open ax-powerhouse --json` already resolves cleanly (`exit 0`), `/robots.txt` and `/sitemap.xml` are well-formed and up to date, `AXShowcasePage` (`/ax`) has strong Editorial Ivory / Obsidian visual polish, XSS escaping holds under injection, and all 18 triple-viewport captures passed with zero horizontal overflow and zero console errors. Fixing `serve.mjs`, synchronizing the manifests, and landing the real `AxPowerhouseGodModeTool` will turn `#017` into the authoritative AX verification hub for the entire Studio.

---

## 6. Post-Remediation (`v2.3.0`) Verification & Final Scorecard

- **Remediation Completed (EST / UTC):** `2026-11-26 07:07:20 EST` / `2026-11-26T12:07:20Z`
- **Live Runtime Verified:** `http://127.0.0.1:3000` (`systemctl --user is-active zoth-studio.service` → `active`, `/opt/zoth-studio/{dist,server}/` synced)
- **Automated Gate:** `npm run build` (`1870` modules + prerendered routes including `/workstations/ax-powerhouse`, `/tools/ax-powerhouse`, `/ax`, `/ax/docs`) + `npm test` (`registry-check.py` 85 tools / 44 workstations / 0 port collisions; `test-dag-engine.mjs` 8/8; `test-ax-engine.mjs` 10/10; `test-arsenal.mjs` 85/85; `test-ground-truth.mjs` 12/12; `test-serve.mjs` + `test-routes.mjs` **41/41 routes**, `0` console errors) + `bash tools/scan-secrets.sh` → **`no leaks found`**.

### Before vs. After 5-Level Scorecard

| Level | Dimension | Baseline (`v1`) | Post-Remediation (`v2.3.0`) | Delta | Verdict | Key Verified Improvements |
| :---: | :--- | :---: | :---: | :---: | :---: | :--- |
| **L1** | **System, Routing, APIs & Security** | `3.8 / 10` | **`9.7 / 10`** | **`+5.9`** | **`PASS`** | Fixed `server/serve.mjs` static `/api/*.json` 404 bug — all 8 static `/api/*.json` manifests return `200 application/json` (`tool_count: 85`) while unknown `/api/*` still returns `404 JSON`. Added `GET /api/studio/ax/audit` (`groundTruth: 85 tools / 44 workstations`, `driftCount: 0`, `zeroDriftScore: 100`, `grade: A+`) and CSRF-guarded `POST /api/studio/ax/validate` (`200` local, `403` cross-origin `Origin`, `400` invalid spec). Fixed `workstations.js:65` path (`/workstations/ax-powerhouse`), `/ax` CTA routing, `/ax/docs` `<title>`, per-workstation keywords, and JSON-LD `FAQPage` + `SoftwareApplication` graphs across `/workstations/ax-powerhouse`, `/tools/ax-powerhouse`, and `/ax`. |
| **L2** | **User & AX Contract Utility** | `2.9 / 10` | **`9.6 / 10`** | **`+6.7`** | **`PASS`** | Built pure zero-dependency `src/utils/axContractEngine.js` (synced to `server/ax-contract-engine.mjs`) and dedicated 3-tab `AxPowerhouseGodModeTool.jsx` replacing the `WebMcpInspectorGodModeTool` alias collision: (1) Live Studio AX Endpoint Auditor fetching **11 real live HTTP endpoints** (`200 OK`, bytes, tokens, SHA-256 mirror parity, raw payload viewer); (2) 6-Spec Validator (`llms.txt`, `ai.txt`, `robots.txt`, `mcp.json`, `agent.json`, `jsonld`) with client + `POST /api/studio/ax/validate` loopback verification and drift/failure test presets (`F · 0/100` → `A+ · 100/100`); (3) Synchronized 6-File Bundle Compiler with one-click live `/api/tools.json` catalog sync, copy/download exports, and `localStorage` persistence. XSS probe held (`xssSafe: true`). |
| **L3** | **Engineer & Code Quality** | `3.9 / 10` | **`9.6 / 10`** | **`+5.7`** | **`PASS`** | Reconciled all Studio AX manifests (`public/.well-known/{mcp.json,agent.json,ai-plugin.json}`, `public/{llms.txt,llms-full.txt,ai.txt}`, `public/api/{index.json,services.json}`) to exact ground truth (`85` tools / `44` workstations / `100% Free & Open Access`) and synchronized `.well-known/{llms.txt,llms-full.txt,ai.txt}` byte-identically to root copies. Cleaned orphaned `WorkstationDetailPage.jsx` mock, fixed `WebMcpInspectorGodModeTool.jsx` timestamp padding & canvas label truncation, dynamically derived workstation counts (`44`) in `Navbar.jsx`, `Footer.jsx`, and `GalleryPage.jsx`, and added `scripts/test-ax-engine.mjs` (10/10 tests) + expanded `test-serve.mjs` & `test-routes.mjs` (41/41). |
| **L4** | **UI, Visual & Accessibility** | `3.8 / 10` | **`9.6 / 10`** | **`+5.8`** | **`PASS`** | Visually inspected all **25 captured `.jpg` screenshots** via `read_file` (18 triple-viewport Light/Dark `capture.mjs` shots across `/workstations/ax-powerhouse`, `/ax`, `/ax/docs` + 6 interactive Light/Dark deck shots across Auditor/Validator/Compiler + `webmcp-light-fixed.jpg`). Eliminated black-on-black Light Mode failures in both `AxPowerhouseGodModeTool` and `WebMcpInspectorGodModeTool`, removed duplicate Coffee bars, verified `0` unlabeled visible controls (`valUnlabeled: 0`, `compUnlabeled: 0`), clean `h1 → h2 → h3` headings on `/ax` and `/ax/docs`, `overflowPx: 0`, `imgsMissingAlt: 0`, and **`0` mobile `<44 px` buttons** across `AxPowerhouseGodModeTool` (`0/22`), `/ax` (`0/17`), and `/ax/docs` (`0/14`). |
| **L5** | **Copy, Honesty & Documentation** | `3.7 / 10` | **`9.6 / 10`** | **`+5.9`** | **`PASS`** | Added truthful `'ax-powerhouse'` entry in `src/data/toolsDocumentation.js` (real `/api/studio/ax/{audit,validate}` & `zoth open ax-powerhouse --json`, zero phantom `ax_powerhouse_execute` / `zoth run`), added `'ax-powerhouse'` entry in `ToolMotionShowcase.jsx`, deduplicated stacked conflicting `git clone` hero bars for Studio-native workstations, replaced raw backticks on `/ax` with `<code>npm run registry:check</code>`, removed duplicate `NullAI (nullai.tech)` in `mcp.json`, and cleaned stale `$99–$997` / `FOUNDER25` commercial copy in `services.json`. |
| — | **Weighted Composite** | **`3.62 / 10`** | **`9.62 / 10`** | **`+6.00`** | **`PASS`** | **All 5 levels verified `>= 9.6 / 10` on live `127.0.0.1:3000`.** |

### Live `:3000` Verification Evidence (`v2.3.0`)

- **Static `/api/*.json` & Live AX APIs:**
  - `GET /api/tools.json` → `200 application/json` (`73,293 B`, `tool_count: 85`)
  - `GET /api/index.json` (`2,999 B`), `/api/faq.json` (`2,917 B`), `/api/graph.json` (`5,550 B`), `/api/services.json` (`2,151 B`), `/api/netlify-ax.json` (`10,058 B`), `/api/netlify-ax-mcp.json` (`1,662 B`), `/api/showcase.json` (`102,381 B`) → all `200 application/json`
  - `GET /api/studio/ax/audit` → `200 application/json` (`groundTruth: { tools: 85, workstations: 44 }`, `driftCount: 0`, `zeroDriftScore: 100`, `grade: "A+"`, `3/3` SHA-256 mirror parity)
  - `GET /api/unknown-ax-check` → `404 application/json` (`{"error":"Unknown API route."}`)
  - `POST /api/studio/ax/validate` → `200` locally (`valid: true, score: 100, grade: "A+"`), `403` with untrusted `Origin: https://example.invalid`, `400` on unsupported spec
  - `zoth open ax-powerhouse --json` → `exit 0` (`"ok": true`, `route: "/workstations/ax-powerhouse"`)
- **Interactive CDP & Visual Verification (`/tmp/whiteboard-remediation-017/`):**
  - `/workstations/ax-powerhouse` & `/tools/ax-powerhouse`: `fetchedAxEndpoints: 11` (all `200 OK`), `SoftwareApplication` + `FAQPage` in JSON-LD, `0` console/net errors, `xssSafe: true`, `driftGrade: "F · 0/100"`, `apiVerifiedVisible: true`, `syncMsgVisible: true`, `previewHasFaq: true`, `0` unlabeled controls, `0/22` small mobile buttons.
  - `/ax` & `/ax/docs`: accurate titles, `FAQPage` on `/ax`, `0` raw backticks, `0` console/net errors, `0/17` (`/ax`) and `0/14` (`/ax/docs`) small mobile buttons.
  - Visual inspection via `read_file` confirmed clean Editorial Ivory Light & Obsidian Dark contrast on all 18 `capture.mjs` shots, all 6 interactive `AxPowerhouseGodModeTool` deck shots, and `webmcp-light-fixed.jpg`.

## 7. Post-Marathon Enhancement (`v2.4.0` — Shareable Tab+Spec Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?tab=&spec=` deep-links the Powerhouse deck — a `Copy Deep Link`
  button (MUI, `>= 44px`, clipboard `Copied` feedback) builds the URL from the live
  tab + validator spec via new pure engine helpers `parseAxDeepLink` /
  `buildAxDeepLink` in `src/utils/axContractEngine.js` (mirrored byte-identical to
  `server/ax-contract-engine.mjs` per the enforced parity test); one-shot prefill
  applies the validated tab (0–2) + spec (allowlisted `AX_SPEC_IDS`, `200`-char cap)
  once on mount, manual tab/spec changes win after.
- **Tests**: 2 new `node --test` cases in `scripts/test-ax-engine.mjs` pin tab-range,
  spec-allowlist, cap clamping, defaults, and link-builder validation filtering.
- **Verification**: `12/12` engine tests pass; `dist` rebuilt via `npm run build`
  (177 prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`)
  of live `:3000/workstations/ax-powerhouse` shows `overflowPx: 0`, `0` console
  errors, `0` non-loopback requests, and live prefill proven
  (`?tab=1&spec=mcp.json` selects the validator tab with the mcp.json payload and
  all-RULE-CHECKLIST `PASS`); desktop/tablet/mobile + scrolled deck screenshots
  visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

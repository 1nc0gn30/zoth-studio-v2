# Whiteboard Verification Audit — #072 `polyglot-framework-exporter` (Polyglot Framework Exporter — 13-Framework Scaffold Engine `:8126`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#072` — `polyglot-framework-exporter` (**Polyglot Framework Exporter `npm 2.0.0` / `py 0.1.0`**, zero-dependency Python `ThreadingHTTPServer` + framework generators/transpiler/MCP server in `~/NullAITech/polyglot-framework-exporter`, Studio route `/tools/polyglot-framework-exporter`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks, and the Studio route suite. No standing daemon on `:8126` exists (on-demand tool). Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 14:26:00 EST` / `2026-11-28T19:26:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.00 / 10` (`L1: 4.0`, `L2: 7.0`, `L3: 7.0`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`L1: 9.6`, `L2: 9.8`, `L3: 9.7`, `L4: 9.6`, `L5: 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8126` by design. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration), port confirmed closed each time. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **132 passed** (`127` + 5 guard tests, `exit 0`); Studio `npm run test:routes` → **96/96, 0 console errors** (incl. new `/tools/polyglot-framework-exporter` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: framework wheel, 13-framework catalog, export buttons, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP broke fonts/inline styles — same lesson as #065–#071, fixed by allowlisting audited first-party needs). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.0` | **`9.6 / 10`** | **`PASS`** | Trusted CORS echo + `Vary: Origin` (was wildcard `*`); loopback `Host` guard → `403` (was accepted); `Server: Polyglot` banner (was `PolyglotStudioServer/0.1.0` + Python leak); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards) on all responses; `1 MiB` body cap (`413`); safe `Content-Length`/JSON parsing (`400`). Traversal already safe (`_safe_rel`+`normpath`+prefix, `test_static_traversal` pre-existing) — re-proven live. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real framework/export/transpile/deploy-config/download-zip APIs all live-probed; CLI (`bin/`) + MCP server present; Studio renders the RIGHT tool (`200` + Polyglot title — no #062-style stub); route coverage added (was zero) → 96/96. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `7.0` | **`9.7 / 10`** | **`PASS`** | Suite `127` → **`132 passed`** (5 guard tests: trusted-Host unit, evil-Host `403`, headers+banner, `413`, traversal rooted). Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-072-v2/072-{desktop,tablet,mobile}.jpg`): framework wheel, 13-framework catalog, export controls, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. No dual theme ships (single dark studio by design). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, Neal Frazier Tech attribution). Version split (`npm 2.0.0` vs `py 0.1.0`) left untouched — same call as #065: no canonical evidence, changing either risks breaking consumers. |
| — | **Weighted Composite** | `6.00` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (132 pytest + 96 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

### 2.1 Ephemeral `:18099` Security & HTTP Probes (Repo Code)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health + alias | `GET /health`, `GET /api/health` | `200` both (alias pre-existed — verified, not added) | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/export` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: Polyglot` (no Python) | **PASS** |
| Body cap | `POST /api/export` (`1,048,584 B`) | `413` (was: thread read of unbounded body) | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | Falls back to SPA `index.html`, zero leakage | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline-style allowlist (audited first-party only) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table, never `pgrep` self-match) | **PASS** |

### 2.2 Headless Chrome Captures (`/tmp/whiteboard-audit-072-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `072-desktop.jpg` (`119 KB`) | `1440×900` | Framework wheel, 13-framework catalog, export controls, correct support links |
| `072-tablet.jpg` (`119 KB`) | `768×1024` | (captured; same deck, stacked) |
| `072-mobile.jpg` (`77 KB`) | `390×844` | Stacked catalog, `≥44px` targets, no sideways overflow |

### 2.3 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/polyglot-framework-exporter` | `200`, Polyglot title — correct tool | **PASS** |
| `npm run test:routes` | **96/96, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-072-01 | **P1** | Wildcard `ACAO: *` on every response incl. POST APIs | Trusted loopback echo + `Vary: Origin` | `ui_server.py` |
| F-072-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `ui_server.py` |
| F-072-03 | **P1** | No security headers; versioned `Server` banner + Python leak | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: Polyglot` | `ui_server.py` |
| F-072-04 | **P1** | Unbounded body read; `int()` crash on bad `Content-Length` | `1 MiB` cap (`413`); safe parsing (`400`) | `ui_server.py` |
| F-072-05 | **P2** | No guard regression tests | 5 `TestLoopbackGuards`-style tests | `tests/test_loopback_guards.py` (new) |
| F-072-06 | **P2** | Zero route-suite coverage | Added `/tools/polyglot-framework-exporter` → 96/96 | Studio `test-routes.mjs` |
| F-072-07 | **P2** | First-cut CSP broke the page's own fonts/inline styles (caught by console check, same lesson as #065–#071) | Audited `unsafe-inline` + Google font hosts; zero-error console re-verified | `ui_server.py` |

Deliberately unchanged: embed-fallback SPA routing (verified safe); no numeric query/body params to validate (only opaque framework/project payloads); no `/opt` or chroot copies (none exist); version split (`npm 2.0.0` vs `py 0.1.0`) left as-is for lack of canonical evidence; single dark theme (shipped design).

---

## 4. Standing-Service Safety Log

- No standing `:8126` listener exists (on-demand tool) — nothing to protect beyond the shared services.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Framework Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?fw=` deep-links the Polyglot deck — a `Copy Deep Link`
  button (MUI, `>= 44px`, `Link Copied` feedback) under the framework strip builds the URL
  from the live framework selection via a new pure zero-dependency engine module
  `src/utils/polyglotDeepLink.js` (mirrored byte-identically to
  `server/polyglot-deep-link.mjs` per the enforced parity test, wired into the `npm test`
  chain as `test-polyglot-deep-link`); one-shot prefill applies the validated framework
  (`astro|nextjs|vite_react|sveltekit|nuxt|bun_hono|solidstart|tauri|electron|htmx`) once on
  mount, manual operator input wins after. Catalog version advanced `2.5.0` → `2.5.1`;
  no Studio API schema changed, so no `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-polyglot-deep-link.mjs` (3 cases) pins mirror parity,
  framework allowlist, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/polyglot-framework-exporter` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?fw=sveltekit` selects the SvelteKit 2
  scaffold); desktop/tablet/mobile + scrolled deck screenshots visually inspected; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py` (`169` rows).

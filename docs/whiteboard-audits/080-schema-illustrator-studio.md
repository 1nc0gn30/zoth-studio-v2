# Whiteboard Verification Audit — #080 `schema-illustrator-studio` (Schema Illustrator Studio `:8099`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#080` — `schema-illustrator-studio` (**Schema Illustrator Studio `v1.0.0`**, zero-dependency Python `ThreadingHTTPServer` + schema parser/transpiler/ERD/Mermaid engine in `~/NullAITech/schema-illustrator-studio`, Studio route `/tools/schema-illustrator-studio`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks, and the Studio route suite. No standing daemon on `:8099` (on-demand tool). Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 15:32:00 EST` / `2026-11-28T20:32:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.00 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 7.0`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8099` by design. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration), port confirmed closed each time. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **86 passed** (`81` + 5 guard tests, `exit 0`); Studio `npm run test:routes` → **103/103, 0 console errors** (incl. new `/tools/schema-illustrator-studio` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: schema editor, ERD canvas + telemetry, transpiler target chips, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP blocked Google Fonts + inline styles — same lesson as #065–#079, fixed with audited first-party allowlists). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Trusted CORS echo + `Vary: Origin` (was wildcard `*`); loopback `Host` guard → `403` (was accepted); `Server: SchemaStudio` banner (was `SchemaStudioServer/0.1.0` + Python leak); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards) on all responses; `1 MiB` body cap (`413`) with safe `Content-Length` parsing (was unguarded `int()`); diagnostics info kept minimal (service/version/status/uptime — no host fingerprint). Static serving was already rooted via `safe_normalize_path` + containment check — re-verified with raw and encoded traversal probes (no leakage). |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real parse/transpile/ERD/mermaid/metrics/mock/verify endpoints all live-probed; Node + TUI CLI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + Schema title — no #062-style stub); route coverage added (was zero) → 103/103. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `7.0` | **`9.7 / 10`** | **`PASS`** | Suite `81` → **`86 passed`** (5 guard tests: `Host` unit + live `403`s, headers+banner, `413`, traversal rooted). Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-080-v2/080-{desktop,tablet,mobile}.jpg`): schema editor, ERD canvas + telemetry, transpiler chips, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. No dual theme ships (single studio). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, Neal Frazian attribution). Health payload clean. Version `1.0.0` consistent across package/CLI/Studio entry. |
| — | **Weighted Composite** | `6.00` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (86 pytest + 103 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health | `GET /api/health` | `200` (alias pre-existed — verified, not added) | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/parse` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: SchemaStudio` (no Python) | **PASS** |
| Body cap | `POST /api/parse` (`1,048,584 B`) | `413` | **PASS** |
| Traversal | raw + encoded `..` escapes | `404`, zero leakage (rooted `_safe_rel` + containment) | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline fixes (audited: no eval, no remote code) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table) | **PASS** |

### 2.1 Headless Chrome Captures (`/tmp/whiteboard-audit-080-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `080-desktop.jpg` (`79 KB`) | `1440×900` | Schema editor, ERD canvas + telemetry, transpiler chips, correct support links |
| `080-tablet.jpg` (`73 KB`) | `768×1024` | (captured; same deck, stacked) |
| `080-mobile.jpg` (`46 KB`) | `390×844` | Stacked editor, `≥44px` targets, no sideways overflow |

### 2.2 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/schema-illustrator-studio` | `200`, Schema title — correct tool | **PASS** |
| `npm run test:routes` | **103/103, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-080-01 | **P1** | Wildcard `ACAO: *` on JSON + static responses | Trusted loopback echo + `Vary: Origin` | `ui_server.py` |
| F-080-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `ui_server.py` |
| F-080-03 | **P1** | No security headers; versioned `Server` banner + Python leak | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: SchemaStudio` | `ui_server.py` |
| F-080-04 | **P1** | Unbounded body read; `int()` crash on bad `Content-Length` | `1 MiB` cap (`413`); safe parsing → `400` | `ui_server.py` |
| F-080-05 | **P2** | No guard regression tests | 5 `TestLoopbackGuards` tests | `tests/test_loopback_guards.py` (new) |
| F-080-06 | **P2** | Zero route-suite coverage | Added `/tools/schema-illustrator-studio` → 103/103 | Studio `test-routes.mjs` |
| F-080-07 | **P2** | First-cut CSP broke the page's own fonts/inline styles (caught by console check, same lesson as #065–#079) | Audited first-party `unsafe-inline` + Google font hosts; zero-error console re-verified | `ui_server.py` |

Deliberately unchanged: `/api/health` alias (pre-existed); traversal containment (pre-existed via `_safe_rel`+`resolve` — re-verified, not rewritten); diagnostics payload (already host-safe); no `/opt` or chroot copies (none exist); single theme (shipped).

---

## 4. Standing-Service Safety Log

- No standing `:8099` listener exists (on-demand tool) — nothing to touch beyond shared services.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v1.0.1` — Shareable Sample Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?sample=&lang=` deep-links the Schema deck — a `Copy Share Link`
  button (MUI outlined, `>= 44px`, `Copied Share Link` feedback) beside the Copy action
  builds the URL from the live sample + transpiler target via a new pure zero-dependency
  engine module `src/utils/schemaIllustratorDeepLink.js` (mirrored byte-identically to
  `server/schema-illustrator-deep-link.mjs` per the enforced parity test, wired into the
  `npm test` chain as `test-schema-illustrator-deep-link`); one-shot prefill applies the
  validated sample (`ecommerce|auth|social`) and target (`typescript|pydantic|prisma|sql|graphql|mermaid`)
  once on mount (defaults preserved when params are absent), manual picks win after and are
  mirrored back to the URL via `replaceState`; no Studio API schema changed, so no
  `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-schema-illustrator-deep-link.mjs` (3 cases) pins mirror parity,
  sample/lang allowlists, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/schema-illustrator-studio` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?sample=auth&lang=prisma` selects the Auth
  sample with the Prisma target, `Copy Share Link` rendered); desktop/tablet/mobile screenshots
  visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## 8. Post-Marathon Enhancement (deck `v1.1.0` — Shareable Schema-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8099` cockpit (`public/index.html`), a different surface
from the §7 Studio-deck links.

- **Feature**: `?sample=&format=` deep-links the studio — a `⧉ Copy Schema Link`
  button in the toolbar (own `btn-schema-link` id, `addEventListener` wiring,
  Clipboard API with `execCommand` textarea fallback) builds the URL from the
  live sample select + active format chip; one-shot
  `applySchemaViewFromURL()` (consume-guarded via
  `window.__schemaViewConsumed`, runs at the end of the app IIFE after the
  default sample loads) applies only allowlisted values (sample ∈
  `ecommerce|auth|social|saas|crm`, format ∈
  `auto|sql|json-schema|typescript|graphql|prisma`) through the app's own
  paths (`dispatchEvent(change)` on the select, `.click()` on the matching
  chip — both re-render via the existing handlers). Prefill only — no
  export, no download. Pure `public/schema_share.js` UMD module (no DOM at
  import).
- **Tests**: new `tests/test_schema_share.mjs` (4 cases, `node --test`) pins
  the allowlisted parser, the build→parse round trip, silent dropping of
  invalid values, and the exact sample/format key lists matching the studio
  controls. Full Python suite `86/86` green
  (`python3 -m pytest tests/ -q -p no:cacheprovider`).
- **Verification**: `4/4` new tests pass; full suite `86/86` green;
  ephemeral staging on `:18162` (live `:8099` up and untouched, torn down
  by exact PID after) with HTTP 200 on `/index.html` and on
  `?sample=auth&format=json-schema`, which renders the Auth ERD
  (User/Role/Session) with the JSON Schema chip active and the Copy control
  visible; settled captures at 1440×900 / 834×1112 / 390×844 show zero
  overflow, zero console errors, only pre-existing Google Fonts requests;
  all screenshots visually inspected; committed as `1362b8c` and pushed to
  `origin/main`; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

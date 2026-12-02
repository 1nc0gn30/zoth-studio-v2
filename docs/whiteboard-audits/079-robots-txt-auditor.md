# Whiteboard Verification Audit — #079 `robots-txt-auditor` (Robots.txt & AEO Auditor `:8086`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#079` — `robots-txt-auditor` (**Robots.txt & AEO Auditor `v1.0.0`**, zero-dependency Python `ThreadingHTTPServer` + RFC 9309 parser + AI-crawler simulator in `~/NullAITech/robots-txt-auditor`, Studio route `/tools/robots-txt-auditor`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks, and the Studio route suite. No standing daemon on `:8086` (on-demand tool). Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 15:22:00 EST` / `2026-11-28T20:22:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `5.80 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 6.5`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8086` by design. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration), port confirmed closed each time. |
| **Automated Test & Secret Verification** | Isolated `pytest tests/` (no PYTHONPATH needed — repo-root `server.py`) → **15 passed** (`8` + 7 guard tests, `exit 0`); Studio `npm run test:routes` → **102/102, 0 console errors** (incl. new `/tools/robots-txt-auditor` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: editor with RFC 9309 parser, crawler simulator + drift shield, indexability score, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP blocked fonts/inline styles — same lesson as #065–#078, fixed with audited first-party allowlists). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Wildcard `ACAO: *` on every response incl. POST APIs → trusted loopback echo + `Vary: Origin`; loopback `Host` guard → `403` (was accepted); `Server: RobotsAuditor` banner (was `BaseHTTP/0.1 Python/3.12`); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards) on all responses; `1 MiB` body cap (`413` — was unbounded `int(Content-Length)` crash) + safe JSON parsing (`400`). Static path joined raw URL but was accidentally safe via late `is_file`+fallback — now explicitly safe (`_safe_rel` + realpath containment + 404-style fallback). |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real parse/audit/presets/sanity APIs all live-probed (`/api/parse` returns scored frontier-audit JSON); CLI + TUI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + Robots title — no #062-style stub); route coverage added (was zero) → 102/102. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `6.5` | **`9.7 / 10`** | **`PASS`** | Suite `8` → **`15 passed`** (7 guard tests: `Host` unit + live `403`s incl. evil-Origin POST, headers+banner, `413`, safe-rel unit tests, traversal rooted live). Zero new deps; 2-file diff (flat `server.py` + tests, no `src/` layout here). |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-079-v2/079-{desktop,tablet,mobile}.jpg`): editor + simulator + drift shield + score, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. Light study theme (shipped). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, Neal Frazian attribution). Health payload clean (no banner/version leak); version `1.0.0` consistent CLI↔API. |
| — | **Weighted Composite** | `5.80` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (15 pytest + 102 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health + alias | `GET /api/health` | `200` (alias pre-existed — verified, not added) | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/parse` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Evil-origin POST | `POST /api/parse` (`Origin: https://evil.example.invalid`) | `403` | **PASS** |
| Trusted CORS echo | `GET /api/presets` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: RobotsAuditor` (no Python) | **PASS** |
| Body cap | `POST /api/parse` (`1,048,584 B`) | `413` (was: thread read of unbounded body) | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | Falls back to SPA `index.html`, zero leakage | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline fixes (audited first-party only) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table) | **PASS** |

### 2.1 Headless Chrome Captures (`/tmp/whiteboard-audit-079-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `079-desktop.jpg` (`101 KB`) | `1440×900` | Editor, crawler sim + drift shield + score, correct support links |
| `079-tablet.jpg` (`83 KB`) | `768×1024` | (captured; same deck, stacked) |
| `079-mobile.jpg` (`54 KB`) | `390×844` | Stacked editor, `≥44px` targets, no sideways overflow |

### 2.2 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/robots-txt-auditor` | `200`, Robots title — correct tool | **PASS** |
| `npm run test:routes` | **102/102, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-079-01 | **P1** | Wildcard `ACAO: *` on JSON + static responses alike | Trusted loopback echo + `Vary: Origin` everywhere | `server.py` |
| F-079-02 | **P1** | No `Host` validation (rebinding accepted); no `Origin` check on POST | Loopback `Host` guard → `403` all methods; `Origin` check → `403` on POST | `server.py` |
| F-079-03 | **P1** | No security headers; `BaseHTTP/0.1 Python/3.12` banner | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: RobotsAuditor` | `server.py` |
| F-079-04 | **P1** | Unbounded body read; `int()` crash on bad `Content-Length` | `1 MiB` cap (`413`); safe parsing → `400` | `server.py` |
| F-079-05 | **P2** | Traversal relied on accidental `is_file` fallback (no explicit guard) | `_safe_rel` + realpath containment + unit tests enforcing it | `server.py`, `tests/test_loopback_guards.py` (new) |
| F-079-06 | **P2** | No guard regression tests | 7 `TestLoopbackGuards` tests (incl. evil-origin POST) | `tests/test_loopback_guards.py` (new) |
| F-079-07 | **P2** | Zero route-suite coverage | Added `/tools/robots-txt-auditor` → 102/102 | Studio `test-routes.mjs` |
| F-079-08 | **P2** | First-cut CSP broke the page's own fonts/inline styles (caught by console check, same lesson as #065–#078) | Audited first-party `unsafe-inline` + Google font hosts; zero-error console re-verified | `server.py` |

Deliberately unchanged: embed-style static fallback (only serves real `index.html` now, verified); test harness untouched (`conftest`-free flat suite already green); no `/opt` or chroot copies (none exist); single light theme (shipped).

---

## 4. Standing-Service Safety Log

- No standing `:8086` listener exists (on-demand tool) — nothing to touch beyond shared services.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v1.0.1` — Shareable Preset Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?preset=&path=` deep-links the Robots deck — a `Copy Share Link`
  button (MUI outlined, `>= 44px`, `Copied Share Link` feedback) under the Copy action
  builds the URL from the live preset + test path via a new pure zero-dependency engine
  module `src/utils/robotsTxtDeepLink.js` (mirrored byte-identically to
  `server/robots-txt-deep-link.mjs` per the enforced parity test, wired into the
  `npm test` chain as `test-robots-txt-deep-link`); one-shot prefill applies the validated
  preset (`ai-welcome|balanced|saas|strict`) and slash-rooted test path (capped at 200
  chars, control characters stripped) once on mount (defaults preserved when params are
  absent), manual picks and path edits win after and are mirrored back to the URL via
  `replaceState`. The preset picker is now a controlled select bound to the shared preset
  id, so the link always reflects the visible content; no Studio API schema changed, so no
  `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-robots-txt-deep-link.mjs` (4 cases) pins mirror parity,
  preset/path allowlists, 200-char cap, control-char stripping, defaults, and link emission
  filtering.
- **Verification**: `4/4` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/robots-txt-auditor` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?preset=strict&path=/admin/` selects the
  Strict preset with the test path applied, `Copy Share Link` rendered); desktop/tablet/mobile
  screenshots visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## 8. Post-Marathon Enhancement (deck `v1.1.0` — Shareable Audit-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8086` cockpit (`public/index.html`), a different surface
from the §7 Studio-deck preset links.

- **Feature**: `?preset=&path=` deep-links the audit — a `⧉ Copy Audit Link`
  button in the editor card toolbar (own `btnCopyAuditLink` id,
  `addEventListener` wiring, Clipboard API with the existing `fallbackCopy`
  textarea path) builds the URL from the live preset select + test path;
  one-shot `applyAuditViewFromURL()` (consume-guarded via
  `window.__auditViewConsumed`, runs after `init()` inside the existing
  `DOMContentLoaded` listener) applies only allowlisted values (preset ∈
  `ai-welcome|balanced|saas|strict`, path rooted `/`, ≤200 chars, no
  whitespace/control) via the app's own `loadPreset()` + `runSimulation()`.
  Prefill only — pure client-side render, no fetch, no POST. Pure
  `public/audit_share.js` UMD module (no DOM at import).
- **Tests**: new `tests/test_audit_share.mjs` (5 cases, `node --test`) pins
  the path validator, the allowlisted parser, the build→parse round trip,
  silent dropping of invalid values, and the exact preset key list. Full
  Python suite `15/15` green (`python3 -m pytest tests/ -q`).
- **Verification**: `5/5` new tests pass; full suite `15/15` green;
  ephemeral staging on `:18161` (live `:8086` up and untouched, torn down
  by exact PID after) with HTTP 200 on `/index.html` and on
  `?preset=strict&path=/admin/secret`, which renders the Strict preset with
  `/admin/secret` in the tester and the matrix re-evaluated; settled
  captures at 1440×900 / 834×1112 / 390×844 show zero overflow (a 23px
  mobile overflow traced to the unbroken secret path in a comment is fixed
  with `overflow-wrap:anywhere` on `.comment`), zero console errors, only
  pre-existing Google Fonts requests; all screenshots visually inspected;
  committed as `82d3d5c` and pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

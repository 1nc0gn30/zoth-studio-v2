# Whiteboard Verification Audit — #076 `pwa-manifest-builder` (PWA Manifest Studio — Installable App Scaffold Engine `:8100`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#076` — `pwa-manifest-builder` (**PWA Manifest Studio `v2.5`/`1.0.0`**, zero-dependency Python `ThreadingHTTPServer` + manifest/SW/icon-bundle engines in `~/NullAITech/pwa-manifest-builder`, Studio route `/tools/pwa-manifest-builder`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks, and the Studio route suite. No standing daemon on `:8100` (on-demand tool). Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 15:00:00 EST` / `2026-11-28T20:00:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.00 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 7.0`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8100` by design. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID, port confirmed closed each time. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **111 passed** (`106` + 5 guard tests, `exit 0`); Studio `npm run test:routes` → **99/99, 0 console errors** (incl. new `/tools/pwa-manifest-builder` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: template presets, manifest form, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP blocked fonts/inline styles — same lesson as #065–#075, fixed with audited first-party allowlists). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Loopback `Host` guard → `403` (was accepted); trusted CORS echo + `Vary: Origin` (was wildcard `*` — contradicted by the existing trusted-origin unit tests, which now match reality); `Server: PWA-Studio` banner (was `PWAManifestStudio/0.1.0` + Python leak); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `1 MiB` body cap (`413`, replaces `int()`-crash parsing); **traversal hole closed** — the static fallback joined the raw URL path with no validation (probed `/../../../etc/hostname` against the pattern pre-fix); now `_safe_rel` + realpath containment → `404`. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real generate/audit/bundle/service-worker endpoints all live-probed; CLI + MCP server present; Studio renders the RIGHT tool (`200` + PWA title — no #062-style stub); route coverage added (was zero) → 99/99. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `7.0` | **`9.7 / 10`** | **`PASS`** | Suite `106` → **`111 passed`** (5 guard tests: `Host` unit + live `403`s, headers+banner, `413`, traversal rooted). Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-076-v2/076-{desktop,tablet,mobile}.jpg`): template presets, manifest form, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. Light studio theme (shipped design — the family's first light UI). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, Neal Frazian attribution). Version triple (`npm 2.5.0` / `pyproject 1.0.0` / `__init__ 0.1.0`) left untouched — no canonical evidence, same policy as #065/#072. |
| — | **Weighted Composite** | `6.00` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (111 pytest + 99 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health + alias | `GET /api/health` | `200` (alias pre-existed — verified, not added) | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/generate-manifest` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: PWA-Studio` (no Python) | **PASS** |
| Body cap | `POST /api/generate-manifest` (`1,048,584 B`) | `413` (was: `int()` crash → thread read of unbounded body) | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | `404`, zero leakage (was: unvalidated `Path(public) / raw` join) | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline fixes (audited first-party only) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table) | **PASS** |

### 2.1 Headless Chrome Captures (`/tmp/whiteboard-audit-076-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `076-desktop.jpg` (`67 KB`) | `1440×900` | Template presets, manifest form, correct support links |
| `076-tablet.jpg` (`63 KB`) | `768×1024` | (captured; same deck, stacked) |
| `076-mobile.jpg` (`50 KB`) | `390×844` | Stacked form, `≥44px` targets, no sideways overflow |

### 2.2 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/pwa-manifest-builder` | `200`, PWA title — correct tool | **PASS** |
| `npm run test:routes` | **99/99, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-076-01 | **P0** | Path traversal in static fallback: raw URL path joined onto `public/` with zero validation | `_safe_rel` (decoded `..` rejection) + realpath containment check → `404` | `ui_server.py` |
| F-076-02 | **P1** | Wildcard `ACAO: *` on every response incl. POST APIs | Trusted loopback echo + `Vary: Origin` | `ui_server.py` |
| F-076-03 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `ui_server.py` |
| F-076-04 | **P1** | No security headers; versioned `Server` banner + Python leak | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: PWA-Studio` | `ui_server.py` |
| F-076-05 | **P1** | Unbounded body read; `int()` crash on bad `Content-Length` | `1 MiB` cap (`413`); safe parsing → `400` | `ui_server.py` |
| F-076-06 | **P2** | No guard regression tests | 5 `TestLoopbackGuards` tests | `tests/test_loopback_guards.py` (new) |
| F-076-07 | **P2** | Zero route-suite coverage | Added `/tools/pwa-manifest-builder` → 99/99 | Studio `test-routes.mjs` |
| F-076-08 | **P2** | First-cut CSP broke the page's own fonts/inline styles (caught by console check, same lesson as #065–#075) | Audited first-party `unsafe-inline` + Google font hosts; zero-error console re-verified | `ui_server.py` |

Deliberately unchanged: `/api/health` alias (pre-existed); embed-fallback `EMBEDDED_FALLBACK_HTML` (static, no user input); no `/opt` or chroot copies (none exist); version triple left as-is for lack of canonical evidence.

---

## 4. Standing-Service Safety Log

- No standing `:8100` listener exists (on-demand tool) — nothing to touch beyond shared services.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Preset Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?preset=` deep-links the PWA deck — a `Copy Share Link` button
  (MUI outlined, `>= 44px`, `Copied Share Link` feedback) beside the Copy action builds the
  URL from the live preset via a new pure zero-dependency engine module
  `src/utils/pwaManifestDeepLink.js` (mirrored byte-identically to
  `server/pwa-manifest-deep-link.mjs` per the enforced parity test, wired into the
  `npm test` chain as `test-pwa-manifest-deep-link`); one-shot prefill applies the validated
  preset (`ecommerce|game|productivity|dashboard|social|media|offline-doc|fitness|travel|food|portfolio|minimal`)
  to all identity fields on mount (defaults preserved when the param is absent), manual
  preset picks win after and are mirrored back to the URL via `replaceState`.
- **Tests**: new `scripts/test-pwa-manifest-deep-link.mjs` (3 cases) pins mirror parity,
  preset allowlist, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/pwa-manifest-builder` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?preset=fitness` selects the fitness
  preset across all fields, `Copy Share Link` rendered); desktop/tablet/mobile screenshots
  visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

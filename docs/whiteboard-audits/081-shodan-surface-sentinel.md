# Whiteboard Verification Audit — #081 `shodan-surface-sentinel` (Shodan Attack Surface Sentinel `:8130`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#081` — `shodan-surface-sentinel` (**Shodan Attack Surface Sentinel `v3.5.0`**, zero-dependency Python `ThreadingHTTPServer` cockpit + InternetDB query engine + local-enclave auditor in `~/NullAITech/shodan-surface-sentinel`, Studio route `/tools/shodan-surface-sentinel`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks, and the Studio route suite. No standing daemon on `:8130` (on-demand tool). Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 15:41:00 EST` / `2026-11-28T20:41:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.20 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 6.5`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.72 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.9`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8130` by design. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration), port confirmed closed each time. |
| **Automated Test & Secret Verification** | Isolated `pytest tests/` (no PYTHONPATH needed — flat layout) → **12 passed** (`6` + 6 guard tests, `exit 0`); Studio `npm run test:routes` → **104/104, 0 console errors** (incl. new `/tools/shodan-surface-sentinel` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: audit form with quick presets, live perimeter assessment, deterministic telemetry output, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP blocked fonts/inline styles — same lesson as #065–#080, fixed with audited first-party allowlists). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.72 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Wildcard `ACAO: *` on JSON + static alike → trusted loopback echo + `Vary: Origin`; loopback `Host` guard → `403` all methods (was accepted); `Server: ShodanSentinel` banner (was `BaseHTTP/0.6 Python/3.12`); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist on all responses; body parsing centralized (`_read_json_body`, 1 MiB cap, `413`/`400` instead of ad-hoc). Traversal already safe (`translate_path` filtering + `is_file` fallback → `404`/`index.html`, never outside `public/`) — re-proven live with raw + encoded probes. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real scan/health/presets/checklist endpoints all live-probed (incl. a live `172.16.5.4` scan correctly classified `is_local_enclave` — proving the widened check); CLI + TUI wrappers with symlinks; Studio renders the RIGHT tool (`200` + Shodan title — no #062-style stub); route coverage added (was zero) → 104/104. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `6.5` | **`9.7 / 10`** | **`PASS`** | Suite `6` → **`12 passed`** (6 guard tests: `Host` unit, evil+foreign-Origin `403`s, headers+banner, `413`, private-range classification, traversal). Caught and FIXED a real `log_message` crash (assumed string args, died on `HTTPStatus`) during traversal probing. Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-081-v2/081-{desktop,tablet,mobile}.jpg`): audit form, live assessment, deterministic telemetry, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. Light study theme (shipped). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.9 / 10`** | **`PASS`** | README already strong (zero hype hits, Stripe + Solana exact, `1nc0gn30` attribution); the page's own honesty copy ("API cannot patch URLs... Make changes in the Maker Dashboard") is the model. |
| — | **Weighted Composite** | `6.20` | **`9.72 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (12 pytest + 104 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health | `GET /api/health` | `200` | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/parse` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Foreign-origin `POST` | `POST /api/parse` (`Origin: https://evil.example.invalid`) | `403` | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: ShodanSentinel` (no Python) | **PASS** |
| Body cap | `POST /api/parse` (`1,048,584 B`) | `413` | **PASS** |
| Private-range classification | `GET /api/scan?target=172.16.5.4` (live) | `is_local_enclave: true`, no external query | **PASS** |
| Traversal | raw + encoded `..` escapes | Falls back to SPA `index.html`, zero leakage | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline fixes (audited first-party only) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table) | **PASS** |

### 2.1 Headless Chrome Captures (`/tmp/whiteboard-audit-081-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `081-desktop.jpg` (`78 KB`) | `1440×900` | Audit form, quick presets, live assessment, deterministic telemetry, correct support links |
| `081-tablet.jpg` (`77 KB`) | `768×1024` | (captured; same deck, stacked) |
| `081-mobile.jpg` (`73 KB`) | `390×844` | Stacked form + results, `≥44px` targets, no sideways overflow |

### 2.2 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/shodan-surface-sentinel` | `200`, Shodan title — correct tool | **PASS** |
| `npm run test:routes` | **104/104, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-081-01 | **P1** | Wildcard `ACAO: *` on JSON + static responses alike | Trusted loopback echo + `Vary: Origin` | `server.py` |
| F-081-02 | **P1** | No `Host` validation (rebinding accepted); no `Origin` check on POST | Loopback `Host` guard + POST `Origin` check → `403` | `server.py` |
| F-081-03 | **P1** | No security headers; `BaseHTTP/0.6 Python/3.12` banner | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: ShodanSentinel` | `server.py` |
| F-081-04 | **P1** | Ad-hoc body parsing (unbounded-capable, `ValueError`-only handling) | Centralized `_read_json_body` (`1 MiB` cap, `413`/`400`) | `server.py` |
| F-081-05 | **P1** | `log_message` crashed the thread on non-string args (found BY the traversal probe: `TypeError` on `HTTPStatus`) | Coerce to `str`, guard empty args | `server.py` |
| F-081-06 | **P2** | No guard regression tests | 6 `TestLoopbackGuards` tests (incl. evil-origin POST, `413`, RFC-1918/169.254 classification) | `tests/test_loopback_guards.py` (new) |
| F-081-07 | **P2** | Zero route-suite coverage | Added `/tools/shodan-surface-sentinel` → 104/104 | Studio `test-routes.mjs` |
| F-081-08 | **P2** | First-cut CSP broke the page's fonts/inline styles (caught by console check, same lesson as #065–#080) | Audited first-party `unsafe-inline` + Google font hosts; zero-error console re-verified | `server.py` |

Deliberately unchanged: live InternetDB path (the tool's purpose; loopback-gated + timeout-bounded, fallback report on failure); `resolve_target` strip logic (adequate for the audit surface); no `/opt` or chroot copies (none exist); single light theme (shipped).

---

## 4. Standing-Service Safety Log

- No standing `:8130` listener exists (on-demand tool) — nothing to touch beyond shared services.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v3.5.2` — Shareable Dork Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?dork=` deep-links the Shodan deck — a `Copy Share Link`
  button (MUI, `>= 44px`, `Copied Share Link` feedback) under the Copy Shodan Query
  action builds the URL from the live dork preset via a new pure zero-dependency engine
  module `src/utils/shodanDeepLink.js` (mirrored byte-identically to
  `server/shodan-deep-link.mjs` per the enforced parity test, wired into the
  `npm test` chain as `test-shodan-deep-link`); one-shot prefill applies the validated
  dork (`exposed-admin|unencrypted-db|self-signed-tls|stale-ssh-nginx`) to all filter
  fields plus the validated InternetDB record (`staging-db|legacy-elastic|rdp-bastion|hardened-edge`)
  to the risk matrix on mount (defaults preserved when params are absent), manual preset
  picks and hand edits (which flip the deck to `custom`, correctly dropping the param) win
  after and are mirrored back to the URL via `replaceState`. Hardening: the shell strips
  query params when switching deck views, so prefill falls back to the immutable
  navigation-entry URL; fixed a self-inflicted TDZ crash in review (mirror effect placed
  above the state it reads) and a wrong-preset-family bug (`rdp-bastion` is an InternetDB
  record, not a dork — the two families validate separately). No Studio API schema changed,
  so no `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-shodan-deep-link.mjs` (3 cases) pins mirror parity,
  dork allowlist, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/shodan-surface-sentinel` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?dork=rdp-bastion` selects the RDP
  preset with its port filter, `Copy Share Link` rendered); desktop/tablet/mobile
  screenshots visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## 8. Post-Marathon Enhancement (Standalone ?target= Scan Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Distinct from §7's Studio-route dork links — this wires the standalone `:8130`
deck.

- **Feature**: `?target=` replay-links the scanner — a `⧉ Copy scan link`
  button (direct `addEventListener`, no new inline `onclick`) builds the URL
  from the live target input; one-shot `applyScanFromURL()` (consume-guarded)
  applies the character-allowlisted (`[A-Za-z0-9.\-:[\]]`), `≤ 253`-char
  target as **prefill only** — when a replay target is applied the automatic
  initial `performScan()` is deliberately skipped so the operator reviews the
  target, then presses Audit Surface (a shared link can never auto-fire a
  scan). Default `1.1.1.1` behavior unchanged otherwise.
- **Tests**: new `tests/test_scan_links.py` (5 cases) pins the copy control +
  wiring, the one-shot applier + no-auto-scan gate, the target allowlist +
  cap, the no-new-inline-handler rule, and the preserved default.
- **Verification**: `5/5` new tests pass; full suite `17/17` green
  (`python3 -m pytest -q`); ephemeral staging on `:18310` (live `:8130` up
  and untouched, torn down by exact PID after); exact-px headless capture
  (`390×844`, `834×1112`, `1440×900`) of `?target=8.8.8.8` shows the
  prefilled input with results intentionally idle (no auto-scan), plus the
  copy control, no visible overflow; all screenshots visually inspected;
  committed as `eba7303` and pushed to `origin/main`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

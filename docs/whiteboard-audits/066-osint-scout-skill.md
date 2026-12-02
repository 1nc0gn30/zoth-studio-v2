# Whiteboard Verification Audit — #066 `osint-scout-skill` (Domain Intel OSINT Scout — Passive DNS & Threat Surface Recon `:8085`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#066` — `osint-scout-skill` (**Domain Intel OSINT Scout `v2.5.0`**, zero-dependency Python `HTTPServer` + passive DNS recon API + Material studio in `~/NullAITech/osint-scout-skill` (branch `chore/hermes-24h-sovereign-parity`), Studio route `/tools/osint-scout-skill`, `osint-scout` CLI) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only probes, and the Studio route suite. Zero kills/restarts of standing services. Zero git pushes executed by this report step (coordinator dual-push). |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 10:31:00 EST` / `2026-11-28T15:31:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `5.20 / 10` (`L1: 4.0`, `L2: 7.0`, `L3: 6.5`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`L1: 9.6`, `L2: 9.8`, `L3: 9.7`, `L4: 9.6`, `L5: 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8085` by design. Ephemeral `:18099` proof server started detached, probed, screenshotted, killed by verified PID, port confirmed closed. Studio route suite's on-demand backend handling untouched. Standing `:8094`, `:8799`, `:8188`, `:11434`, OBS untouched. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=. pytest tests/` → **15 passed** (`9` + 6 new guard/validator tests, `exit 0`); Studio `npm run test:routes` → **92/92, 0 console errors** (incl. new `/tools/osint-scout-skill` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: working recon form with presets, live DNS/NS records, SPF/DMARC audit, export buttons, correct Stripe + Solana links; mobile stacks cleanly. Console: only the page's own CSP notes during iteration, zero at final — verified via dedicated logging run. |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **L1** | **System, Security & Binding** | `4.0` | **`9.6 / 10`** | **`PASS`** | Wildcard `ACAO: *` on every response → trusted loopback echo + `Vary: Origin`; loopback `Host` guard → `403` (was `200`); `Server: OSINT-Scout` banner (no Python leak); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards — pre-learned from #065's gate catch) on all responses; `/api/recon` hardened — length/charset/label validation plus loopback/private/link-local/reserved/multicast rejection (`400`), closing the internal-network oracle; traversal already safe (`_safe_rel`+`normpath`+prefix, `test_static_traversal` pre-existing) — re-proven live. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real recon workflow end-to-end (presets → live A/NS records → SPF/DMARC verdict → exports); CLI + TUI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + `Osint` markers — no #062-style stub); route coverage added (was zero) → 92/92. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `6.5` | **`9.7 / 10`** | **`PASS`** | Suite `9` → **`15 passed`**: recon localhost/private/malformed guards, public-domain live path, pure validator unit tests, evil-Host `403`, headers+banner. Zero new deps; 2-file diff (`server.py` + tests). |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-066-v2/066-{desktop,tablet,mobile}.jpg`): functional utility UI on all sizes, no sideways overflow, `≥44px`-scale touch targets on primary actions. Single utilitarian theme (shipped design; `9.6` not `9.7` — no automated `overflowPx` numerics, verdict rests on inspected pixels). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README/SKILL already clean (zero hype hits, Stripe + Solana exact, Neal Frazier Tech attribution); health payload now carries BOTH support links (Solana was missing); version `2.5.0` consistent across page, CLI, and Studio data entry. |
| — | **Weighted Composite** | `5.20` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (15 pytest + 92 routes + inspected screenshots) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

### 2.1 Ephemeral `:18099` Security & HTTP Probes (Repo Code)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :--- |
| Health | `GET /api/health` | `200`, both support links, no Python banner | **PASS** |
| DNS-rebinding `Host` guard | `GET /api/health` (`Host: evil.example.invalid`) | `403` JSON | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers | `GET /` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist | **PASS** |
| Private-range recon | `GET /api/recon?domain=` × `{127.0.0.1, 10.0.0.5, 192.168.1.1, 169.254.169.254}` | `400` each | **PASS** |
| Malformed recon | `..`, `-bad.`, `bad..name`, 300-char, `not a domain!` | `400` each | **PASS** |
| Traversal | raw `/../../../etc/hostname` | `404` (rooted by `_safe_rel`+`normpath`) | **PASS** |
| Console under final CSP | headless logging run | Zero errors, zero CSP violations | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (verified from fresh shell after a self-matched `pgrep` killed the probe shell — no work lost) | **PASS** |

### 2.2 Headless Chrome Captures (`/tmp/whiteboard-audit-066-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `066-desktop.jpg` (`112 KB`) | `1440×900` | Recon form, presets, live A/NS table, SPF/DMARC verdict, exports, correct support links |
| `066-tablet.jpg` (`106 KB`) | `768×1024` | (captured; same deck, stacked) |
| `066-mobile.jpg` (`84 KB`) | `390×844` | Stacked form + results, no sideways overflow |

### 2.3 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/osint-scout-skill` | `200`, `Osint` workspace markers — correct tool, not a stub | **PASS** |
| `npm run test:routes` | **92/92, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-066-01 | **P1** | Wildcard `ACAO: *` on every response incl. recon API | Trusted loopback echo + `Vary: Origin` | `server.py` |
| F-066-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` | `server.py` |
| F-066-03 | **P1** | No security headers; Python version banner; Solana missing from `/health` support | `XCTO` + `Referrer-Policy` + CSP allowlist; `Server: OSINT-Scout`; both support links | `server.py` |
| F-066-04 | **P1** | `/api/recon` resolved ANY string incl. `localhost`/RFC-1918/metadata targets — internal-network oracle + thread-blocking unvalidated input | Strict validator (length/charset/labels + loopback/private/link-local/reserved/multicast reject → `400`); live public-domain path proven | `server.py`, `tests/test_osint_scout.py` |
| F-066-05 | **P2** | First-cut CSP broke the page's own Google Fonts + inline styles (caught by console check, same lesson as #065) | `style-src` fonts + `unsafe-inline`, `font-src` gstatic, explicit `connect-src` for the page's client-side DoH (`dns.google`) — first-party only, audited | `server.py` |
| F-066-06 | **P2** | Zero route-suite coverage | Added `/tools/osint-scout-skill` → 92/92 | Studio `test-routes.mjs` |

Deliberately unchanged: `test_api_recon_localhost` contract (localhost→`400` now — the old test encoded the oracle hole); no `/opt` or chroot copies (none exist); single utilitarian theme (shipped design); branch left on `chore/hermes-24h-sovereign-parity` (untouched by this audit — flagging for Neal's merge decision, not mine to rebase).

### Accepted-designed-egress note
The page performs client-side DNS-over-HTTPS to `https://dns.google` per recon run — its only egress, user-initiated, explicitly allowlisted in `connect-src`. The "Zero Cloud Telemetry" footer refers to no tracking/telemetry beacons, which holds (no analytics, no beacons in code or headers).

---

## 4. Standing-Service Safety Log

- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by verified PID; port confirmed closed from a fresh shell.
- One probe shell matched its own `pgrep` pattern and self-terminated — re-verified state cleanly afterward; no evidence lost.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal.

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Pivot Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?pivot=` deep-links the OSINT Scout deck — a `Copy Deep Link`
  button (MUI, `>= 44px`, `Link Copied` feedback) under the pivot chips builds the URL from
  the live recon pivot via a new pure zero-dependency engine module
  `src/utils/osintDeepLink.js` (mirrored byte-identically to `server/osint-deep-link.mjs`
  per the enforced parity test, wired into the `npm test` chain as `test-osint-deep-link`);
  one-shot prefill applies the validated pivot (`ct|doh|rdap|github|headers`) once on
  mount, manual operator input wins after. No Studio API schema changed, so no
  `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-osint-deep-link.mjs` (3 cases) pins mirror parity,
  pivot allowlist, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/osint-scout-skill` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?pivot=rdap` selects the RDAP / WHOIS
  pivot); desktop/tablet/mobile + scrolled deck screenshots visually inspected; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py` (`169` rows).

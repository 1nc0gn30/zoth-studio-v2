# Whiteboard Verification Audit — #074 `producthunt-connector` (Product Hunt Connector `zoth-ph` — Launch Drift Sentinel `:8139`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#074` — `producthunt-connector` (**Product Hunt Connector `zoth-ph`**, zero-dependency Python `ThreadingHTTPServer` cockpit + launch-comparison/milestone engine + token-gated API client in `~/NullAITech/producthunt-connector`, Studio route `/tools/producthunt-connector`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks, and the Studio route suite. No standing daemon on `:8139` (on-demand tool). Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 14:42:00 EST` / `2026-11-28T19:42:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.20 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 7.0`, `L4: 4.5`, `L5: 8.0`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8139` by design. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID, port confirmed closed. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **11 passed** (`5` + 6 guard tests, `exit 0`); Studio `npm run test:routes` → **97/97, 0 console errors** (incl. new `/tools/producthunt-connector` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: drift-audit honesty statement, token hygiene copy (`0600`, never-in-chat), live listing table, desired-state links; mobile stacks cleanly. Console: INFO-level browser-heuristic note only (token field outside `<form>`, benign). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Loopback `Host` guard → `403` (was accepted); trusted CORS echo + `Vary: Origin` (was wildcard `*`); `Server: ZothPH` banner (was `BaseHTTP/0.1 Python/3.12`); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards + `zoth.nullai.tech` — inherited from the file's pre-existing anchor) on all responses; `1 MiB` cap via hardened `_read_json_body` (`413` — replaces the `ValueError`-crashing inline `int()`); existing per-endpoint origin checks + `limit`/`TELEMETRY` caps left intact. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real `zoth-ph` CLI (token-gated GraphQL client), MCP server + configs, honest offline drift-audit mode; Studio renders the RIGHT tool (`200` + `zoth-ph` title — no #062-style stub); route coverage added (was zero) → 97/97. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `7.0` | **`9.7 / 10`** | **`PASS`** | Suite `5` → **`11 passed`** (6 guard tests: `Host` unit + live `403`s, headers+banner, `413`, traversal). Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-074-v2/074-{desktop,tablet,mobile}.jpg`): drift-honesty statement, token hygiene, live listing table, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. No dual theme ships (single dark cockpit by design). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `8.0` | **`9.7 / 10`** | **`PASS`** | README already strong (zero hype hits, Stripe + Solana exact, token-storage honesty `0600`); the page's own drift-honesty copy ("public API cannot change those URLs") is the model for L5. Version `1.0.0` consistent across cockpit/CLI/MCP. |
| — | **Weighted Composite** | `6.20` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (11 pytest + 97 routes + inspected screenshots) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :--- |
| Health | `GET /api/health` + `/api/launches/upcoming` baseline | `200`, honest status copy | **PASS** |
| DNS-rebinding `Host` guard | `GET /api/health` + `POST /api/login` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Trusted CORS echo | `GET /api/launches/upcoming` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist (+`zoth.nullai.tech`), `Server: ZothPH` (no Python) | **PASS** |
| Body cap + malformed length | `POST /api/login` (40 KB; `Content-Length: abc`) | `413`; `400` — no crash | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | Falls back to SPA `index.html`, zero leakage | **PASS** |
| Console | headless logging run | INFO-level token-field heuristic only (benign browser note, not a defect) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table) | **PASS** |

### 2.1 Headless Chrome Captures (`/tmp/whiteboard-audit-074-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `074-desktop.jpg` (`86 KB`) | `1440×900` | Drift statement, token hygiene, live listing table, correct support links |
| `074-tablet.jpg` (`84 KB`) | `768×1024` | (captured; same deck, stacked) |
| `074-mobile.jpg` (`50 KB`) | `390×844` | Stacked cockpit, `≥44px` targets, no sideways overflow |

### 2.2 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :---: |
| `GET /tools/producthunt-connector` | `200`, `zoth-ph` title — correct tool | **PASS** |
| `npm run test:routes` | **97/97, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-074-01 | **P1** | Wildcard `ACAO: *` on JSON API responses | Trusted loopback echo + `Vary: Origin` | `cockpit.py` |
| F-074-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `cockpit.py` |
| F-074-03 | **P1** | No security headers; `BaseHTTP/0.1 Python/3.12` banner | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: ZothPH` | `cockpit.py` |
| F-074-04 | **P1** | `int(Content-Length)` crashed the thread on garbage; ad-hoc body handling | Hardened `_read_json_body` (`1 MiB` cap, `400` on bad length/JSON) | `cockpit.py` |
| F-074-05 | **P2** | No guard regression tests | 6 `TestLoopbackGuards` tests (incl. bare-`::1` and malformed-length cases) | `tests/test_loopback_guards.py` (new) |
| F-074-06 | **P2** | Zero route-suite coverage | Added `/tools/producthunt-connector` → 97/97 | Studio `test-routes.mjs` |

Deliberately unchanged: token-gated GraphQL client and `0600` secret-file flow (audited, correct — no live token exists to rotate); per-endpoint `limit`/origin/`TELEMETRY` logic untouched; no `/opt` or chroot copies (none exist); single dark theme (shipped design).

### Mid-audit incident (process, not code)
The first guard-test edit corrupted `cockpit.py`'s class structure (an `edit_file` `find` consumed the `def _cors` line). Caught by the suite immediately, the file was restored pristine from git and all edits re-applied cleanly with verified anchors. No repo was ever left in a broken state — `git status` verified clean before proceeding.

---

## 4. Standing-Service Safety Log

- No standing `:8139` listener exists (on-demand tool) — nothing to protect beyond the shared services.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID; port confirmed closed.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 8. Post-Marathon Enhancement (deck `v1.2.0` — Shareable Audit-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8139` cockpit (`public/index.html`), a different surface
from the §7 Studio-deck checklist links.

- **Feature**: `?view=simulated` deep-links the drift-audit view — a
  `⧉ Copy Audit Link` button in the login card (own `copy-view` id,
  `addEventListener` wiring, Clipboard API with `execCommand` textarea
  fallback) builds the URL from the live view state; one-shot
  `applyAuditViewFromURL()` (consume-guarded via
  `window.__auditViewConsumed`) auto-renders the simulated drift audit
  (pure client-side static render — no token submit, no POST, no fetch)
  while a plain load keeps the live-status path untouched (initial
  `loadStatus()` skipped only when the simulated view is requested).
  Allowlist is strict (`live`|`simulated`; anything else falls back to
  live). Pure `public/ph_share.js` UMD module (no DOM at import).
- **Tests**: new `tests/test_ph_share.mjs` (4 cases, `node --test`) pins
  the view allowlist, link emission, the build→parse round trip, and the
  exact allowlist contents. Full Python suite `11/11` green
  (`python3 -m pytest tests/ -q`; one transient single-test failure did not
  reproduce on re-run or in the full suite).
- **Verification**: `4/4` new tests pass; ephemeral staging on `:18159`
  (live `:8139` up and untouched; torn down by exact PID after) with HTTP
  200 on `/index.html` and on `?view=simulated`, which renders the drift
  rows with the Copy control visible; live default renders the
  desired-state rows (no clobber); settled captures at 1440×900 /
  834×1112 / 390×844 show zero overflow (a 23px mobile overflow traced to
  the unbroken `~/.config/…secret.json` token in a simulated comment is
  fixed with `overflow-wrap:anywhere` on `.comment`), zero console errors,
  zero external requests; all screenshots visually inspected; committed as
  `9b9d60d` and pushed to `origin/main`; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

## 7. Post-Marathon Enhancement (`v1.1.1` — Shareable Checklist Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?checks=` deep-links the Product Hunt deck — a `Copy Share Link`
  button (MUI, `>= 44px`, `Copied Share Link` feedback) under the export action bar builds the
  URL from the live launch-readiness checklist via a new pure zero-dependency engine
  module `src/utils/productHuntDeepLink.js` (mirrored byte-identically to
  `server/product-hunt-deep-link.mjs` per the enforced parity test, wired into the `npm test`
  chain as `test-product-hunt-deep-link`); one-shot prefill applies the validated checklist
  (`gallery-1270x760|thumb-240x240|demo-video|maker-comment|schedule-pt|makers-linked`)
  once on mount (defaults preserved when the param is absent), manual operator toggles win
  after and are mirrored back to the URL via `replaceState`. Self-authored test caught a real
  emission bug pre-commit (`?checks=` dangling on the empty set — now omitted). Deck version
  advanced `1.1.0` → `1.1.1`; no Studio API schema changed, so no `test-serve.mjs` pin update
  was required.
- **Tests**: new `scripts/test-product-hunt-deep-link.mjs` (3 cases) pins mirror parity,
  checklist allowlist, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/producthunt-connector` shows `overflowPx: 0`, `0` console errors, and live
  prefill proven (`?checks=gallery-1270x760,demo-video` checks exactly those two readiness
  items, `Copy Share Link` rendered); desktop/tablet/mobile screenshots visually inspected;
  showcase `data/tools.json` regenerated via `scripts/build-showcase-data.py` (`169` rows).
  Egress note: the deep-link feature itself emits zero requests (identical request set with
  and without `?checks=`), but the page carries 2 pre-existing `api.producthunt.com` badge
  fetches (`featured.svg`, `product_review.svg`, both HTTP 200) from the on-demand `:8139`
  iframe's server-rendered badge block — baseline tool behavior outside this diff, left
  untouched to preserve the locked `v1` surface; flagged here for a future badge-owning
  increment.

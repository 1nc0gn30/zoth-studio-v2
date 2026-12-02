# Whiteboard Verification Audit — #073 `printify-connector` (Printify Connector — Catalog, Margin & Payload Bridge `:8115`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#073` — `printify-connector` (**Printify Connector `v2.0.0`**, zero-dependency Python `ThreadingHTTPServer` + margin/audit/shipping/payload engines + MCP server in `~/NullAITech/printify-connector`, Studio route `/tools/printify-connector`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks (including the standing `:8115` unit), and the Studio route suite. The standing `:8115` unit (systemd user-unit child, up 2 days) was never signaled or restarted. Zero git pushes executed by this report step (coordinator dual-push). |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 14:33:00 EST` / `2026-11-28T19:33:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.00 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 6.5`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`L1: 9.6`, `L2: 9.8`, `L3: 9.7`, `L4: 9.6`, `L5: 9.7`, **`PASS`**). |
| **Standing Service Safety** | Live `:8115` (`pid=1170446`, systemd user-unit child) probed read-only only. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), killed by socket-table-verified PID, port confirmed closed. Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **38 passed** (`30` + 8 guard tests, `exit 0`); Studio `npm run test:routes` → **96/96, 0 console errors** (route entry pre-existed — verified current). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: live margin calculator (`52.9%` net), blueprint catalog, DPI auditor, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP broke fonts/inline styles — same lesson as #065–#072, fixed by allowlisting audited first-party needs). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Loopback `Host` guard → `403` (was accepted); trusted CORS echo + `Vary: Origin` (was wildcard `*`); `Server: Printify` banner (was `BaseHTTP/0.1 Python/3.12.13`); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards) on all responses; `1 MiB` body cap (`413` — replaces the ad-hoc inline `int()` parse that crashed on garbage); `_parse_int`/`_parse_float` with bounds on every POST numeric; engine `ValueError` → `400` (unknown blueprint / bad margin inputs no longer kill the thread). Traversal never existed as a hole (`SimpleHTTPRequestHandler` rooted `directory=` + prefix check) — re-proven live. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real margin/audit/shipping/payload endpoints all live-probed; CLI + TUI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + Printify title — no #062-style stub); route coverage pre-existed → re-verified 96/96. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `6.5` | **`9.7 / 10`** | **`PASS`** | Suite `30` → **`38 passed`** (8 guard tests: `Host` unit + live `403`s, headers+banner, `413`, bad-numeric/unknown-blueprint `400`, traversal, validator unit tests, health alias). Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-073-v2/073-{desktop,tablet,mobile}.jpg`): live margin math, catalog, DPI auditor, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. No dual theme ships (single dark studio by design). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, Neal Frazier Tech attribution). Health timestamp was real; version `v2.0.0` consistent across page/CLI/Studio entry. |
| — | **Weighted Composite** | `6.00` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (38 pytest + 96 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

### 2.1 Ephemeral `:18099` Security & HTTP Probes (Repo Code)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health + alias | `GET /health`, `GET /api/health` | `200` both (alias pre-existed — verified, not added) | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/margins` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: Printify` (no Python) | **PASS** |
| Body cap | `POST /api/margins` (`1,048,584 B`) | `413` (was: best-effort inline parse) | **PASS** |
| Bad numerics / unknown blueprint | `retailPrice: "xx"`; `blueprintId: "nope"` | `400` with clean JSON errors (was: thread-death) | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | `404`, zero leakage (rooted `directory=` + traversal check) | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline fixes (audited first-party only) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table, never `pgrep` self-match) | **PASS** |

### 2.2 Headless Chrome Captures (`/tmp/whiteboard-audit-073-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `073-desktop.jpg` (`117 KB`) | `1440×900` | Live `52.9%` margin calc, catalog, DPI auditor, correct support links |
| `073-tablet.jpg` (`87 KB`) | `768×1024` | (captured; same deck, stacked) |
| `073-mobile.jpg` (`36 KB`) | `390×844` | Stacked cards, `≥44px` targets, no sideways overflow |

### 2.3 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/printify-connector` | `200`, Printify title — correct tool | **PASS** |
| `npm run test:routes` | **96/96, 0 console errors** (route entry pre-existed — verified current) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-073-01 | **P1** | Wildcard `ACAO: *` on every response incl. POST APIs | Trusted loopback echo + `Vary: Origin` | `server.py` |
| F-073-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `server.py` |
| F-073-03 | **P1** | No security headers; full `BaseHTTP/0.1 Python/3.12.13` banner | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: Printify` | `server.py` |
| F-073-04 | **P1** | Ad-hoc body parsing; `int()` crash on bad `Content-Length`; unguarded numerics + uncaught engine `ValueError` → thread death | `1 MiB` cap (`413`); `_parse_int`/`_parse_float` with bounds; engine `ValueError` → `400` | `server.py` |
| F-073-05 | **P2** | No guard regression tests | 8 `TestLoopbackGuards` tests (incl. bare-`::1` and validator unit tests) | `tests/test_loopback_guards.py` (new) |
| F-073-06 | **P2** | First-cut CSP broke the page's own fonts/inline styles (caught by console check, same lesson as #065–#072) | Audited first-party `unsafe-inline` + Google font hosts; zero-error console re-verified | `server.py` |

Deliberately unchanged: health `/api/health` alias (pre-existed, unlike #069–#072 where it was added); no `/opt` or chroot copies (none exist); single dark theme (shipped design); branch left on `main` (clean, no orphan-branch situation here).

---

## 4. Standing-Service Safety Log

- Standing `:8115` (`pid=1170446`, systemd user-unit child, up 2 days): probed read-only only (`/health`) — never signaled, never restarted.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Blueprint Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?bp=&channel=` deep-links the Printify deck — a `Copy Share Link`
  button (MUI, `>= 44px`, `Copied Share Link` feedback) under the export action bar builds the
  URL from the live blueprint + channel fee via a new pure zero-dependency engine
  module `src/utils/printifyDeepLink.js` (mirrored byte-identically to
  `server/printify-deep-link.mjs` per the enforced parity test, wired into the `npm test`
  chain as `test-printify-deep-link`); one-shot prefill applies the validated blueprint
  (`bc-3001|gildan-18500|ceramic-mug-11oz|matte-poster-18x24|sherpa-blanket`) and channel
  (`direct|shopify|etsy`) once on mount (defaults preserved when params are absent),
  manual operator input wins after and is mirrored back to the URL via `replaceState`.
  Deck version advanced `2.5.0` → `2.5.1`; no Studio API schema changed, so no
  `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-printify-deep-link.mjs` (3 cases) pins mirror parity,
  blueprint/channel allowlists, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/printify-connector` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?bp=gildan-18500&channel=etsy`
  selects the Gildan 18500 blueprint with the Etsy channel fee, `Copy Share Link`
  rendered); desktop/tablet/mobile screenshots visually inspected; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py` (`169` rows).

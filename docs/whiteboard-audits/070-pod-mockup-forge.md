# Whiteboard Verification Audit — #070 `pod-mockup-forge` (POD Mockup Forge — Photorealistic Lumen Matrix `:8119`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#070` — `pod-mockup-forge` (**POD Mockup Forge `v2.5`**, zero-dependency Python `ThreadingHTTPServer` + composite/render/audit engines + MCP server in `~/NullAITech/pod-mockup-forge` (branch `chore/hermes-24h-sovereign-parity`), Studio route `/tools/pod-mockup-forge`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks (including the standing `:8119` unit), and the Studio route suite. The standing `:8119` unit (systemd user-unit child, up 2 days) was never signaled or restarted. Zero git pushes executed by this report step (coordinator dual-push). |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 11:08:00 EST` / `2026-11-28T16:08:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.00 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 6.5`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.7`, **`PASS`**). |
| **Standing Service Safety** | Live `:8119` (`pid=1169210`, systemd user-unit child) probed read-only only (`/health`). All `v2` server-surface proof ran on ephemeral `:18099`, killed by socket-table-verified PID, port confirmed closed. Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **31 passed** (`23` + 8 guard tests, `exit 0`); Studio `npm run test:routes` → **95/95, 0 console errors** (route entry pre-existed — verified, not added). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: live template catalog, composite view with quality score, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP broke the page's own styles/fonts — same lesson as #065–#069, fixed by allowlisting audited first-party needs). |
| **Overall Verdict (`v2`** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Loopback `Host` guard → `403` (was accepted); trusted CORS echo + `Vary: Origin` (was wildcard); `Server: POD-Forge` banner (no Python leak); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards — pre-learned from #065's gate catch) on all responses; `1 MiB` body cap (`413`); `_parse_int`/`_parse_float` with bounds on every numeric + engine `ValueError` → `400` (was thread-death). Traversal already safe (`_safe_rel`+`normpath`+prefix, `test_static_traversal` pre-existing) — re-proven live. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real template/composite/audit engines all live-probed; CLI + TUI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + POD title — no #062-style stub); route coverage pre-existed → re-verified 95/95. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `6.5` | **`9.7 / 10`** | **`PASS`** | Suite `23` → **`31 passed`** (8 guard tests: `Host` unit + live `403`s, headers+banner, `413`, bad-numeric/unknown-template `400`, validator unit tests, traversal, health alias). Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-070-v2/070-{desktop,tablet,mobile}.jpg`): template catalog, live composite with quality score, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. No dual theme ships (single dark studio by design). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, Neal Frazier Tech attribution). Health timestamp was already real; version `v2.5` consistent across page/CLI/Studio entry. |
| — | **Weighted Composite** | `5.40` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (31 pytest + 95 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

### 2.1 Ephemeral `:18099` Security & HTTP Probes (Repo Code)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :--- |
| Health + alias | `GET /health`, `GET /api/health` | `200` both (alias ADDED — was `404`) | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/audit` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: POD-Forge` (no Python) | **PASS** |
| Body cap | `POST /api/render` (`1,048,584 B`) | `413` (was: thread read of unbounded body) | **PASS** |
| Bad numerics / template | `/api/audit` `width_px="xx"`; `/api/render` unknown template | `400` each (was: thread-death `ValueError`) | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | `404`, zero leakage (rooted by `_safe_rel`+`normpath`) | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline-style allowlist (audited first-party only) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table, never `pgrep` self-match) | **PASS** |

### 2.2 Headless Chrome Captures (`/tmp/whiteboard-audit-070-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `070-desktop.jpg` (`101 KB`) | `1440×900` | Template catalog, live composite with quality score, correct support links |
| `070-tablet.jpg` (`77 KB`) | `768×1024` | (captured; same deck, stacked) |
| `070-mobile.jpg` (`45 KB`) | `390×844` | Stacked catalog + engine, `≥44px` targets, no sideways overflow |

### 2.3 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :---: |
| `GET /tools/pod-mockup-forge` | `200`, POD title — correct tool | **PASS** |
| `npm run test:routes` | **95/95, 0 console errors** (route entry pre-existed — verified current) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-070-01 | **P1** | Wildcard `ACAO: *` on every response incl. POST APIs | Trusted loopback echo + `Vary: Origin` | `server.py` |
| F-070-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `server.py` |
| F-070-03 | **P1** | No security headers; Python version banner | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: POD-Forge` | `server.py` |
| F-070-04 | **P1** | Unbounded body read; `int()`/`float()` crashes on bad `Content-Length`/numerics/unknown template → thread death | `1 MiB` cap (`413`); `_parse_int`/`_parse_float` with bounds; engine `ValueError` → `400` | `server.py` |
| F-070-05 | **P2** | Missing `/api/health` alias (ecosystem convention; only `/health` existed) | Alias added to same healthy payload | `server.py` |
| F-070-06 | **P2** | No guard regression tests (incl. an own-goal: my first test draft asserted a 3-endpoint dispatch the server never had — caught by the suite, test corrected to the real 2-endpoint surface) | 8 `TestLoopbackGuards` tests | `tests/test_loopback_guards.py` (new) |
| F-070-07 | **P2** | First-cut CSP broke the page's own styles + Google Fonts (caught by console check, same lesson as #065–#069) | Audited `unsafe-inline` + font hosts; zero-error console re-verified | `server.py` |

Deliberately unchanged: bare-`::1` Host edge handled in-repo (extends #069's helper — noted there as a known gap, fixed here going forward); no `/opt` or chroot copies (none exist); branch left on `chore/hermes-24h-sovereign-parity` (untouched, flagged for Neal's merge decision, same as #066/#069); single dark theme (shipped design).

---

## 4. Standing-Service Safety Log

- Standing `:8119` (`pid=1169210`, systemd user-unit child, up 2 days): probed read-only only (`/health`) — never signaled, never restarted.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×3 cycles for CSP iterations); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Scene Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?surface=&frame=&backdrop=` deep-links the Mockup Forge deck — a `Copy Deep
  Link` button (MUI, `>= 44px`, `Link Copied` feedback) under the surface switcher builds
  the URL from the live mockup scene via a new pure zero-dependency engine module
  `src/utils/podMockupDeepLink.js` (mirrored byte-identically to
  `server/pod-mockup-deep-link.mjs` per the enforced parity test, wired into the `npm test`
  chain as `test-pod-mockup-deep-link`); one-shot prefill applies the validated surface
  (`wall-art|apparel`), frame (`oak|walnut|black|gold`), and backdrop
  (`ivory|plaster|slate|obsidian`) once on mount, manual operator input wins after.
  Workstation shell version advanced `2.5.0` → `2.5.1`; no Studio API schema changed, so no
  `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-pod-mockup-deep-link.mjs` (3 cases) pins mirror parity,
  scene allowlists, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/pod-mockup-forge` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?surface=apparel&frame=gold&backdrop=slate`
  selects the apparel surface with gold accents on slate); desktop/tablet/mobile + scrolled
  deck screenshots visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Scene Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?surface=&frame=&backdrop=` deep-links the Mockup Forge deck — a `Copy Deep
  Link` button (MUI, `>= 44px`, `Link Copied` feedback) under the surface switcher builds
  the URL from the live mockup scene via a new pure zero-dependency engine module
  `src/utils/podMockupDeepLink.js` (mirrored byte-identically to
  `server/pod-mockup-deep-link.mjs` per the enforced parity test, wired into the `npm test`
  chain as `test-pod-mockup-deep-link`); one-shot prefill applies the validated surface
  (`wall-art|apparel`), frame (`oak|walnut|black|gold`), and backdrop
  (`ivory|plaster|slate|obsidian`) once on mount, manual operator input wins after.
  Workstation shell version advanced `2.5.0` → `2.5.1`; no Studio API schema changed, so no
  `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-pod-mockup-deep-link.mjs` (3 cases) pins mirror parity,
  scene allowlists, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/pod-mockup-forge` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?surface=apparel&frame=gold&backdrop=slate`
  selects the apparel surface with gold accents on slate); desktop/tablet/mobile + scrolled
  deck screenshots visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

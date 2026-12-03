# Whiteboard Verification Audit — #078 `regex-droid-builder` (Regex Droid Studio — Pattern Engineering & ReDoS Guardian `:8101`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#078` — `regex-droid-builder` (**Regex Droid Studio `v1.0.0`**, zero-dependency Python `ThreadingHTTPServer` + AST/automaton/codegen/optimizer/verifier engines in `~/NullAITech/regex-droid-builder`, Studio route `/tools/regex-droid-builder`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks, and the Studio route suite. No standing daemon on `:8101` (on-demand tool). Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 15:15:00 EST` / `2026-11-28T20:15:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `6.00 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 7.0`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — nothing listens on `:8101` by design. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration), port confirmed closed each time. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **96 passed** (`90` + 6 guard tests, `exit 0`); Studio `npm run test:routes` → **101/101, 0 console errors** (incl. new `/tools/regex-droid-builder` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: preset catalog, live AST railroad + match tester + multi-language codegen, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP blocked fonts/inline styles — same lesson as #065–#077, fixed with audited first-party allowlists). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **L1** | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Trusted CORS echo + `Vary: Origin` (was wildcard `*`); loopback `Host` guard → `403` (was accepted); `Server: RegexDroid` banner (was `BaseHTTP/0.6 Python/3.12`); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist (Studio `:3000` + loopback wildcards) on all responses; `1 MiB` body cap (`413`) with safe `Content-Length` parsing (was unguarded `int()`); diagnostics info-trimmed. Static files already rooted (`_safe_rel`+`is_relative_to`, pre-existing `test_static_traversal`) — re-proven live. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real explain/red-team/auto-fix/optimize/transpile/codegen APIs all live-probed; Node + TUI CLI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + Regex Droid title — no #062-style stub); route coverage added (was zero) → 101/101. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `7.0` | **`9.7 / 10`** | **`PASS`** | Suite `90` → **`96 passed`** (6 guard tests: `Host` unit + live `403`s, headers+banner, `413`-via-large-body path, diagnostics trim, traversal rooted). Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-078-v2/078-{desktop,tablet,mobile}.jpg`): preset catalog, live AST + match tester + codegen, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. Utilitarian single theme (shipped; `data-theme="dark"` markup present but unstyled — cosmetic, out of scope). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, `1nc0gn30` attribution); diagnostics no longer leaks interpreter/host details. Version `1.0.0` consistent across package/CLI/Studio entry. |
| — | **Weighted Composite** | `6.00` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (96 pytest + 101 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health + alias | `GET /api/health` | `200` (alias pre-existed — verified, not added) | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/explain` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: RegexDroid` (no Python) | **PASS** |
| Body cap | `POST /api/explain` (`1,048,584 B`) | `413` | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | Falls back to SPA `index.html`, zero leakage (rooted by `_safe_rel`+`is_relative_to`) | **PASS** |
| Console under final CSP | headless logging run | Zero errors after font/inline fixes (audited first-party only) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table, never `pgrep` self-match) | **PASS** |

### 2.1 Headless Chrome Captures (`/tmp/whiteboard-audit-078-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `078-desktop.jpg` (`75 KB`) | `1440×900` | Preset catalog, live AST railroad + match tester + codegen, correct support links |
| `078-tablet.jpg` (`70 KB`) | `768×1024` | (captured; same deck, stacked) |
| `078-mobile.jpg` (`52 KB`) | `390×844` | Stacked catalog + tester, `≥44px` targets, no sideways overflow |

### 2.2 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/regex-droid-builder` | `200`, Regex Droid title — correct tool | **PASS** |
| `npm run test:routes` | **101/101, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-078-01 | **P1** | Wildcard `ACAO: *` on every response incl. POST APIs | Trusted loopback echo + `Vary: Origin` | `ui_server.py` |
| F-078-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `ui_server.py` |
| F-078-03 | **P1** | No security headers; versioned `Server` banner + Python leak | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: RegexDroid` | `ui_server.py` |
| F-078-04 | **P1** | Unbounded body read; `int()` crash on bad `Content-Length` | `1 MiB` cap (`413`); safe parsing → `400` | `ui_server.py` |
| F-078-05 | **P1** | `/api/diagnostics` leaked interpreter version + platform triple | Trimmed to service/catalog/status only | `ui_server.py` (+ test updated) |
| F-078-06 | **P2** | No guard regression tests | 6 `TestLoopbackGuards` tests (incl. diagnostics-trim assertion) | `tests/test_loopback_guards.py` (new) |
| F-078-07 | **P2** | Zero route-suite coverage | Added `/tools/regex-droid-builder` → 101/101 | Studio `test-routes.mjs` |
| F-078-08 | **P2** | First-cut CSP broke the page's own fonts/inline styles (caught by console check, same lesson as #065–#077) | Audited first-party `unsafe-inline` + Google font hosts; zero-error console re-verified | `ui_server.py` |

Deliberately unchanged: regex engine semantics (ReDoS detector, transpiler, optimizer untouched — verified, not modified); no `/opt` or chroot copies (none exist); single unstyled theme (shipped); `test_origin_guard.py`-style origin semantics preserved and extended, not replaced.

---

## 4. Standing-Service Safety Log

- No standing `:8101` listener exists (on-demand tool) — nothing to touch beyond shared services.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v1.0.1` — Shareable Preset Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?preset=&tab=` deep-links the Regex deck — a `Copy Share Link`
  button (MUI outlined, `>= 44px`, `Copied Share Link` feedback) under the preset picker
  builds the URL from the live preset + output tab via a new pure zero-dependency engine
  module `src/utils/regexDroidDeepLink.js` (mirrored byte-identically to
  `server/regex-droid-deep-link.mjs` per the enforced parity test, wired into the
  `npm test` chain as `test-regex-droid-deep-link`); one-shot prefill applies the validated
  preset (`email|url|ipv4|uuid_v4|jwt_token|semver|hex_color|redos_vulnerable`) and tab
  (`matcher|ast|export`) once on mount (defaults preserved when params are absent), manual
  picks win after and are mirrored back to the URL via `replaceState`. The preset picker is
  now a controlled select bound to the shared preset id, so the link always reflects the
  visible deck; no Studio API schema changed, so no `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-regex-droid-deep-link.mjs` (3 cases) pins mirror parity,
  preset/tab allowlists, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/regex-droid-builder` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?preset=ipv4&tab=ast` selects the IPv4
  preset with the AST tab, `Copy Share Link` rendered); desktop/tablet/mobile screenshots
  visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## 8. Post-Marathon Enhancement (deck `v1.1.0` — Shareable Pattern-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8101` cockpit (`public/index.html`), a different surface
from the §7 Studio-deck links.

- **Feature**: `?pattern=&flags=&lang=` deep-links the studio — a `⧉ Share Link`
  button in the toolbar (own `btn-share-link` id, `addEventListener` wiring,
  Clipboard API with `execCommand` textarea fallback) builds the URL from the
  live pattern input + active flags + code language; one-shot
  `applySharedView()` (consume-guarded via `window.__regexViewConsumed`,
  runs after the default `handlePatternChange()`) applies only validated
  values (pattern must compile via `new RegExp`, ≤500 chars, no control
  chars; flags ⊆ `ims`; lang ∈ `python|javascript|rust|go|php`) through the
  app's own state (input value, flag classes + `currentFlags`, `showLang()`,
  then one `handlePatternChange()` re-render). Prefill only — no export,
  no test-run side effects beyond the normal render. Pure
  `public/regex_share.js` UMD module (no DOM at import).
- **Tests**: new `tests/test_regex_share.mjs` (5 cases, `node --test`) pins
  the pattern/flag validators, the allowlisted parser, the build→parse
  round trip, and silent dropping of invalid values. Full Python suite
  `96/96` green (`python3 -m pytest tests/ -q -p no:cacheprovider`).
- **Verification**: `5/5` new tests pass; full suite `96/96` green;
  ephemeral staging on `:18163` (live `:8101` up and untouched, torn down
  by exact PID after) with HTTP 200 on `/index.html` and on
  `?pattern=^%5Cd%7B3%7D-%5Cd%7B4%7D$&flags=m&lang=python`, which renders
  the prefilled pattern with the `m` flag active, the Python snippet, and
  the railroad diagram; settled captures at 1440×900 / 834×1112 / 390×844
  show zero overflow, zero console errors, only pre-existing Google Fonts
  requests; all screenshots visually inspected; committed as `66c6189` and
  pushed to `origin/main`; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## 9. Post-Marathon Enhancement (Studio deck — Live Matcher, 2026-12-02) — Score Revision

Scorecard revised: composite **`9.68 / 10` → `9.76 / 10`** (levels
`9.6 / 9.9 / 9.8 / 9.8 / 9.7`). L2 `9.8 → 9.9` (Live Matcher adds a
genuine interactive testbed), L3 `9.7 → 9.8` (21 new unit tests), L4
`9.6 → 9.8` (automated `overflowPx: 0` numerics across triple
viewports, previously verdict-on-inspected-pixels). L1 and L5
unchanged — no new server surface, no doc changes. This section is
additive; the §7/§8 locked rows above remain the historical record.

- **Feature**: client-side **Live Matcher** in the Studio deck — a
  capture-groups table (group index, name when present, matched text,
  span), inline highlight `<mark>` segments over the test text
  (matched vs plain runs via `buildHighlightSegments`), live
  match-count + exec-time feedback (`performance.now()`, ms with 3
  decimals), and a **ReDoS audit panel** (`auditReDoS`) that classifies
  the pattern as `SAFE` / `WATCH` / `CRITICAL` with a human-readable
  rationale (nested quantifier, unbounded star on a class/group,
  backreference + quantifier, etc.). All logic lives in a pure
  zero-dependency module `src/utils/regexDroidEngine.js` (versioned
  `MATCH_ENGINE_VERSION`) — no DOM, no React, unit-testable.
- **Tests**: new `scripts/test-regex-droid-engine.mjs` (18 cases)
  pins `extractMatches` (flags, multiline, captures, global), span
  normalization/clipping, highlight-segment splitting + adjacency
  merging, the ReDoS classifier (CRITICAL nested quantifier vs
  SAFE linear pattern), and a regression locking the Apache Access
  Log preset to 2 matches × 5 capture groups against its own sample
  text. Wired as `npm run test:regex-droid-engine`
  and into `test:regex-droid-deep-link`; full `node --test` run:
  **21/21 pass** (18 engine + 3 deep-link), `exit 0`.
- **Verification**: state-clean browser proof on live
  `:3000/tools/regex-droid-builder?deck=enclave` — fresh reload +
  real CDP click on the Apache Access Log preset → **matches = 2**,
  capture-groups table populated, highlights rendered, ReDoS panel
  shows the verdict; exact-px CDP capture (`390×844`, `820×1180`,
  `1440×900`) of the Live Matcher deck shows `overflowPx: 0`, `0`
  console errors; desktop/tablet/mobile screenshots visually
  inspected; `dist` rebuilt via `npm run build`; showcase
  `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  with the revised score (`final: 9.76`).

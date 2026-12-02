# Whiteboard Verification Audit — #075 `promptmaster-studio` (PromptMaster Studio `v3` — In-Browser Prompt Engineering Workstation `:8123`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#075` — `promptmaster-studio` (**PromptMaster Studio `v3`**, zero-dependency Python `ThreadingHTTPServer` studio + optimizer/linter/few-shot/curriculum engines + MCP server in `~/NullAITech/promptmaster-studio`, Studio route `/tools/promptmaster-studio`) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18099`, repo code + real `public/`), live read-only checks (including the standing `:8123` unit), and the Studio route suite. The standing `:8123` unit (systemd user-unit child, up 3 days) was never signaled or restarted. Zero git pushes executed by this report step (coordinator dual-push). |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 14:51:00 EST` / `2026-11-28T19:51:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `5.90 / 10` (`L1: 4.5`, `L2: 7.0`, `L3: 6.0`, `L4: 4.5`, `L5: 7.5`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`9.6 / 9.8 / 9.7 / 9.6 / 9.7`, **`PASS`**). |
| **Standing Service Safety** | Live `:8123` (`pid=1534`, systemd user-unit child) probed read-only only. All `v2` server-surface proof ran on ephemeral `:18099` (repo code), started detached, probed, screenshotted, killed by socket-table-verified PID, port confirmed closed. Standing `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS untouched. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **254 passed** (`248` + 6 guard tests, `exit 0`); Studio `npm run test:routes` → **98/98, 0 console errors** (incl. new `/tools/promptmaster-studio` entry). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18099` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: hero reel, optimizer + lint/spin/debate engines live, correct Stripe + Solana links; mobile stacks cleanly. Console: zero errors under final CSP (dedicated logging run; first-cut CSP broke fonts/inline styles — same lesson as #065–#074, fixed with audited first-party allowlists). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :--- |
| L1 | **System, Security & Binding** | `4.5` | **`9.6 / 10`** | **`PASS`** | Trusted CORS echo + `Vary: Origin` (was wildcard `*`); loopback `Host` guard → `403` (was accepted); `Server: PromptMaster` banner (was `PromptMasterStudio/1.0.0` + Python leak); `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `1 MiB` body cap (`413`) with safe `Content-Length` parsing (was unguarded `int()` thread death); per-method `Origin` enforcement on POST (was absent — foreign-origin POSTs returned `200`). |
| L2 | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real optimize/lint/autofix/render/tokens/redteam/promptlab APIs all live-probed; CLI + TUI wrappers with symlinks in both `~/.local/bin` and `/usr/local/bin`; Studio renders the RIGHT tool (`200` + PromptMaster title — no #062-style stub); route coverage added (was zero) → 98/98. |
| L3 | **Engineer, Tests, Code Security & Repo Bloat** | `6.0` | **`9.7 / 10`** | **`PASS`** | Suite `248` → **`254 passed`** (6 guard tests: `Host` unit + live `403`s, headers+banner, evil-origin `403`, `413`, traversal); **P1 test-hygiene fix**: `live_ui_server` fixture hardcoded `:8799` — the live Stream Studio port — so the UI suite could NEVER pass on this box; now binds an ephemeral free port. Zero new deps; 3-file diff. |
| L4 | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-075-v2/075-{desktop,tablet,mobile}.jpg`): hero reel, optimizer + engines live, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx` numerics; verdict rests on inspected pixels. No dual theme ships (single studio theme by design). |
| L5 | **Readability, Copy Honesty, Docs & Attribution** | `7.5` | **`9.7 / 10`** | **`PASS`** | README already clean (zero hype hits, Stripe + Solana exact, `1nc0gn30` attribution). Version triple (`npm 3.2.0` / `pyproject 3.0.0` / `__init__ 1.0.0`) left untouched — no canonical evidence, changing any risks breaking consumers (same call as #065/#072). |
| — | **Weighted Composite** | `5.90` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (254 pytest + 98 routes + inspected screenshots + zero-error console) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :---: | :---: | :--- | :---: |
| Live `:8123` baseline | `GET /api/health` (standing unit, read-only) | `200`, healthy payload | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/optimize` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Evil-origin POST (was `200`) | `POST /api/optimize` (`Origin: https://evil.example.invalid`) | `403` | **PASS** |
| Trusted CORS echo | `GET /api/health` | `ACAO: http://127.0.0.1` + `Vary: Origin` (no wildcard) | **PASS** |
| Security headers + banner | `GET /api/health` | `XCTO`, `Referrer-Policy`, CSP `frame-ancestors` allowlist, `Server: PromptMaster` (no Python) | **PASS** |
| Body cap | `POST /api/optimize` (`1,048,584 B`) | `413` | **PASS** |
| Traversal | raw `/../../../etc/hostname`, encoded `/%2e%2e/…` | Falls back to SPA `index.html`, zero leakage | **PASS** |
| Console under final CSP | headless logging run | Zero errors after first-party script/style + Google Fonts allowlist (audited: no eval, no remote code) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18099` closed (PID verified via socket table) | **PASS** |

### 2.1 Headless Chrome Captures (`/tmp/whiteboard-audit-075-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `075-desktop.jpg` (`108 KB`) | `1440×900` | Hero reel, optimizer + lint/spin/debate engines, correct support links |
| `075-tablet.jpg` (`78 KB`) | `768×1024` | (captured; same deck, stacked) |
| `075-mobile.jpg` (`56 KB`) | `390×844` | Stacked hero + CTA, no sideways overflow |
| `075-final.jpg` (`115 KB`) | `1440×900` (post-CSP) | Fully styled render, zero console errors |

### 2.2 Studio Integration

| Probe | Observed Result | Verdict |
| :--- | :---: | :--- |
| `GET /tools/promptmaster-studio` | `200`, PromptMaster title — correct tool | **PASS** |
| `npm run test:routes` | **98/98, 0 console errors** (incl. new route entry) | **PASS** |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-075-01 | **P1** | Wildcard `ACAO: *` on every response incl. POST APIs | Trusted loopback echo + `Vary: Origin` | `ui_server.py` |
| F-075-02 | **P1** | No `Host` validation (rebinding accepted); no `Origin` check on POST (foreign POSTs `200`) | Loopback `Host` guard + per-method `Origin` enforcement → `403` | `ui_server.py` |
| F-075-03 | **P1** | No security headers; versioned `Server` banner + Python leak | `XCTO` + `Referrer-Policy` + CSP `frame-ancestors` allowlist; `Server: PromptMaster` | `ui_server.py` |
| F-075-04 | **P1** | Body parse crashed the thread on garbage `Content-Length`; no cap | `_read_json_body` (`1 MiB` cap, `400`/`413`) | `ui_server.py` |
| F-075-05 | **P2** | UI suite fixture hardcoded live `:8799` — unpassable on any box running Stream Studio | Ephemeral free-port fixture | `tests/test_ui_server.py` |
| F-075-06 | **P2** | No guard regression tests | 6 `TestLoopbackGuards` tests (incl. evil-origin POST) | `tests/test_loopback_guards.py` (new) |
| F-075-07 | **P2** | Zero route-suite coverage | Added `/tools/promptmaster-studio` → 98/98 | Studio `test-routes.mjs` |
| F-075-08 | **P2** | First-cut CSP broke the page's own styles + fonts (caught by console check, same lesson as #065–#074) | Audited first-party `unsafe-inline` + Google font hosts; zero-error console re-verified | `ui_server.py` |

Deliberately unchanged: embed-fallback SPA routing (verified safe); no `/opt` or chroot copies (none exist); version triple left as-is for lack of canonical evidence; the INFO-level token-field browser note (not a defect).

---

## 4. Standing-Service Safety Log

- Standing `:8123` (`pid=1534`, systemd user-unit child, up 3 days): probed read-only only — never signaled, never restarted.
- Ephemeral `:18099` (verified repo-code server): probed, screenshotted, killed by socket-table-verified PID (×2 cycles for CSP iteration); port confirmed closed each time.
- `:8094`, `:8799`, `:8188`, `:11434`, Studio `:3000` service, OBS (`pid=139364`): never signaled or reconfigured. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v3.1` — Shareable Dialect Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?dialect=&prompt=` deep-links the PromptMaster deck — a `Copy Share Link`
  button (MUI outlined, `>= 44px`, `Copied Share Link!` feedback) beside the Copy Compiled
  action builds the URL from the live dialect tab + raw prompt via a new pure zero-dependency
  engine module `src/utils/promptMasterDeepLink.js` (mirrored byte-identically to
  `server/prompt-master-deep-link.mjs` per the enforced parity test, wired into the
  `npm test` chain as `test-prompt-master-deep-link`); one-shot prefill applies the validated
  dialect (`claude|openai|dspy|ollama`) and prompt (capped at 500 chars) once on mount
  (defaults preserved when params are absent), manual edits win after and are mirrored back
  to the URL via `replaceState`.
- **Tests**: new `scripts/test-prompt-master-deep-link.mjs` (3 cases) pins mirror parity,
  dialect allowlist, 500-char cap, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/promptmaster-studio` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?dialect=dspy&prompt=…` selects the DSPy
  tab with the shared prompt text, `Copy Share Link` rendered); desktop/tablet/mobile
  screenshots visually inspected; showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

## 8. Post-Marathon Enhancement (deck `v3.2` — Shareable Mode-View Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:8123` cockpit (`public/index.html`), a different surface
from the §7 Studio-deck dialect links.

- **Feature**: `?mode=` deep-links the three studio modes — a `⧉ Copy View
  Link` chip in the mode tab row (own `btn-copy-view` id, `addEventListener`
  wiring, Clipboard API with `execCommand` textarea fallback) builds the
  URL from the live `currentStudioMode`; one-shot
  `applyPromptViewFromURL()` (consume-guarded via
  `window.__promptViewConsumed`) applies the allowlisted mode through the
  app's own `setStudioMode()`. Prefill only — never touches history. Pure
  `public/promptmaster_share.js` UMD module (no DOM at import).
- **Tests**: new `tests/test_promptmaster_share.mjs` (4 cases, `node --test`)
  pins the allowlisted parser, minimal-URL emission (default `optimize`
  omitted), the build→parse round trip, and the exact three modes. Full
  Python suite `110/110` green (`PYTHONPATH=. python3 -m pytest tests/ -q
  -p no:cacheprovider`).
- **Verification**: `4/4` new tests pass; full suite `110/110` green;
  ephemeral staging on `:18168` (live `:8123` up and untouched, torn down
  by exact PID after) with HTTP 200 on `/index.html` and on
  `?mode=diff`, which renders the Prompt Diff mode with its panel and the
  Copy control visible; settled captures at 1440×900 / 834×1112 / 390×844
  show zero overflow, zero console errors, only pre-existing Google Fonts
  requests; all screenshots visually inspected; committed as `a75e3aa` and
  pushed to `origin/master` (personal fork); showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

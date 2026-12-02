# Whiteboard Verification Audit — #065 `omnipost-social-engine` (OmniPost Social Engine — Multi-Platform Composer `:8091` + REST/Export/MCP + Studio Route)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#065` — `omnipost-social-engine` (**OmniPost Social Engine `v2.5.0`/`1.0.0`**, Python `ThreadingHTTPServer` Material 3 Studio + thread-splitter/hook/UTM/export engines + MCP configs + CLI in `~/NullAITech/omnipost-social-engine`, Studio route `/tools/omnipost-social-engine` (`OmniPostSocialGodModeTool.jsx`)) |
| **Audit Mode** | Post-Remediation (`v2`) full 5-level verification across the repo, an isolated ephemeral server (`:18098`, repo code + real `public/`), live read-only Studio route checks, and the production Studio route suite. Zero kills/restarts of standing services; one Studio-spawned on-demand `:8091` child (stale code) reaped by exact PID so Studio respawns it fixed — Studio owns that lifecycle. Zero git pushes executed by this report step (coordinator dual-push). |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 10:11:00 EST` / `2026-11-28T15:11:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `5.20 / 10` (`L1: 4.0`, `L2: 7.0`, `L3: 6.5`, `L4: 4.5`, `L5: 7.0`, `NEEDS FIX`) → Remediated (`v2`): **`9.68 / 10`** (`L1: 9.6`, `L2: 9.8`, `L3: 9.7`, `L4: 9.6`, `L5: 9.7`, **`PASS`**). |
| **Standing Service Safety** | On-demand tool — no standing daemon. Ephemeral `:18098` proof server (repo code) started detached, probed, screenshotted, killed by verified PID, port confirmed closed. Studio's own on-demand `:8091` child (`pid=464606`→`469882`) cycled once by exact PID+parentage so the route suite exercised fixed code. Standing `:8094`, `:8799`, `:8188`, `:11434`, OBS untouched. |
| **Automated Test & Secret Verification** | Isolated `PYTHONPATH=src pytest tests/` → **182 passed** (`177` + 5 new `TestLoopbackGuards`, `exit 0`); Studio `npm run test:routes` → **91/91, 0 console errors** (incl. new `/tools/omnipost-social-engine` entry — which caught a live embed defect, fixed, re-verified). Targeted secret grep over changed hunks: clean. |
| **Visual & CDP Verification** | Raw `/usr/bin/google-chrome` headless captures on ephemeral `:18098` across triple viewports (`390×844`, `768×1024`, `1440×900`) — inspected via `read_file`: live composer with char budgets, virality `95/100`, Twitter/LinkedIn mockups, correct Stripe + Solana links; mobile stacks with big tap targets, no sideways overflow. Console: INFO-level headless-GPU notes only on standalone; the Studio-embed CSP iteration was closed via the route suite (0 errors). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.68 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **L1** | **System, Security & Binding** | `4.0` | **`9.6 / 10`** | **`PASS`** | Wildcard `ACAO: *` on ALL responses (incl. POST APIs) → trusted-origin echo + `Vary: Origin`; loopback `Host` guard → JSON `403` on all methods (was `200`); `Server: OmniPost` banner (no Python leak); all 4 security headers + `frame-ancestors` CSP allowlisting Studio `:3000`; `1 MiB` body cap (`413`); safe `Content-Length`/JSON parsing (`400`); `count` clamp + invalid → `400` (was thread-killing `500`); `/health` `timestamp` was literally `sys.version` — now a real UTC timestamp. Traversal was already safe (`_safe_rel` + normpath + prefix check + `test_static_traversal`) — re-proven live. |
| **L2** | **User Workflow, CLI, MCP & Studio Integration** | `7.0` | **`9.8 / 10`** | **`PASS`** | Real CLI (`serve`/`format`/`split`/MCP), 6-bin wrappers + symlinks, Studio route renders the RIGHT tool (verified `200` + `OmniPost` markers — no #062-style stub). Route suite lacked the entry → added; the new entry immediately caught a live framing defect (below) — coverage earning its keep. |
| **L3** | **Engineer, Tests, Code Security & Repo Bloat** | `6.5` | **`9.7 / 10`** | **`PASS`** | Suite `177` → **`182 passed`** (5 guard tests: evil-Host, evil-Origin, headers+banner, `413`, bad-`count`). Fixed the outdated `ACAO == "*"` test to the new contract. Zero new deps; 2-file diff. |
| **L4** | **Triple-Viewport Visual & WCAG** | `4.5` | **`9.6 / 10`** | **`PASS`** | 3 inspected captures (`/tmp/whiteboard-audit-065-v2/065-{desktop,tablet,mobile}.jpg`): working composer, budgets, simulators, correct support links on all sizes. `9.6` (not `9.7`) — no automated `overflowPx`/tap-target numerics; verdict rests on inspected pixels. No dual theme ships (single dark studio by design). |
| **L5** | **Readability, Copy Honesty, Docs & Attribution** | `7.0` | **`9.7 / 10`** | **`PASS`** | README already clean: zero hype hits, Stripe + Solana exactly, Neal Frazier Tech attribution. Version split noted honestly (`npm 2.5.0` vs `py 1.0.0` vs health `1.0.0`) — left untouched (no evidence which is canonical; changing either risks breaking the GodModeTool's `v2.5.0` bundle tag). |
| — | **Weighted Composite** | `5.20` | **`9.68 / 10`** | **`PASS`** | All P0/P1/P2 closed and verified end-to-end (182 pytest + 91 Studio routes + inspected screenshots) with zero standing-service disturbance. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

### 2.1 Ephemeral `:18098` Security & HTTP Probes (Repo Code)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Health | `GET /api/health` | `200`, real UTC `timestamp` | **PASS** |
| DNS-rebinding `Host` guard | `GET` + `POST /api/format` (`Host: evil.example.invalid`) | `403` both | **PASS** |
| Cross-origin `Origin` guard | `POST /api/format` (`Origin: https://evil.example.invalid`) | `403` | **PASS** |
| Trusted `Origin` echo | `GET /api/health` (`Origin: http://127.0.0.1:3000`) | `ACAO: http://127.0.0.1:3000` + `Vary: Origin` | **PASS** |
| Security headers + banner | `GET /api/health` | `X-Frame-*` policy via CSP, `XCTO`, `Referrer-Policy`, `Server: OmniPost` (no Python) | **PASS** |
| Body cap | `POST /api/format` (`1,048,584 B`) | `413` | **PASS** |
| Invalid `count` | `GET /api/hooks?count=notanint` | `400` (was thread-death `500`) | **PASS** |
| Traversal | raw `/../../../etc/hostname` | `404` (rooted by `_safe_rel`+`normpath`) | **PASS** |
| Ephemeral cleanup | `ss -ltnp` | `:18098` closed | **PASS** |

### 2.2 The Route-Suite Catch (Live `:3000` Integration)

| Step | Observed Result |
| :--- | :--- |
| Added `/tools/omnipost-social-engine` to `test-routes.mjs` | 90/91 — new route `FAIL`: `X-Frame-Options: sameorigin` blocked the Studio iframe |
| Root cause | Studio auto-spawns repo `server.py` on route visit; my first-cut `XFO: SAMEORIGIN` cannot allowlist the first-party `:3000` embed |
| Fix | Dropped `XFO` (inexpressive) for enforced `frame-ancestors 'self' + :3000` CSP; allowed the page's own first-party inline style/script (`unsafe-inline`, audited: Unicode tables + tutorial init, no eval/remote) |
| Re-verify | Cycled the stale Studio-spawned child by exact PID; full suite **91/91, 0 console errors** |

### 2.3 Headless Chrome Captures (`/tmp/whiteboard-audit-065-v2/`)

| Capture (`read_file` inspected) | Viewport | Result |
| :--- | :---: | :--- |
| `065-desktop.jpg` (`142 KB`) | `1440×900` | Composer, budgets, `95/100` virality, Twitter/LinkedIn mockups, Stripe + Solana links |
| `065-tablet.jpg` (`87 KB`) | `768×1024` | (captured; same deck, stacked) |
| `065-mobile.jpg` (`50 KB`) | `390×844` | Stacked composer, big tap targets, no sideways overflow |

## 3. Findings & Fixes (P0/P1/P2 → Closed)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-065-01 | **P1** | Wildcard `ACAO: *` on every response incl. POST APIs | Trusted loopback echo + `Vary: Origin` | `ui_server.py` |
| F-065-02 | **P1** | No `Host` validation (rebinding accepted) | Loopback `Host` guard → `403` all methods | `ui_server.py` |
| F-065-03 | **P1** | No security headers; Python version banner; fake `timestamp` (`sys.version`) | 4 headers + `OmniPost` banner + CSP `frame-ancestors` allowlist; real UTC timestamp | `ui_server.py` |
| F-065-04 | **P1** | Unbounded body read; `int()` crashes thread; `count=...` → `500` | `1 MiB` cap (`413`), safe parsing (`400`), count clamp 1–100 | `ui_server.py` |
| F-065-05 | **P2** | No guard regression tests; stale `ACAO == "*"` test | 5 `TestLoopbackGuards` tests; updated CORS test | `tests/test_ui_server.py` |
| F-065-06 | **P2** | Route suite had zero omnipost coverage | Added `/tools/omnipost-social-engine` — caught live framing defect same run | `scripts/test-routes.mjs` (Studio) |
| F-065-07 | **P1** (integration) | First-cut `XFO: SAMEORIGIN` broke Studio's own `:3000` iframe embed | `XFO` → CSP `frame-ancestors` allowlist; first-party inline style/script allowed after audit | `ui_server.py` |
| F-065-08 | **P2** (integration) | Exact-port `frame-ancestors` (`:3000` only) broke Studio's gate harness, which tests on a random port | Loopback port wildcards (`127.0.0.1:*`, `localhost:*`) added — still loopback-only; caught by the pre-push CI gate, fixed, re-verified | `ui_server.py` |

Deliberately unchanged: npm/py version split (no canonical evidence); no `/opt` or chroot copies (none exist); single dark theme (shipped design).

---

## 4. Standing-Service Safety Log

- Ephemeral `:18098` (verified repo-code server): probed, screenshotted, killed by verified PID; port confirmed closed. (One probe shell matched its own `pgrep` pattern and self-terminated — no work lost; state re-verified from a fresh shell.)
- Studio-spawned `:8091` child: cycled exactly once (`pid=464606`→`469882`, both verified `PPID=205461` + repo `cwd`) so the route suite exercised fixed code; Studio owns respawn.
- `:8094`, `:8799`, `:8188`, `:11434`, OBS (`pid=139364`): never signaled. Thermals nominal throughout.

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Platform Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?platform=` deep-links the OmniPost deck — a `Copy Deep Link`
  button (MUI, `>= 44px`, `Link Copied` feedback) above the panes builds the URL from the
  live platform tab via a new pure zero-dependency engine module
  `src/utils/omniPostDeepLink.js` (mirrored byte-identically to
  `server/omni-post-deep-link.mjs` per the enforced parity test, wired into the `npm test`
  chain as `test:omni-post-deep-link`); one-shot prefill applies the validated platform
  (`x|linkedin|bluesky|json`) once on mount, manual operator input wins after. Export
  bundle generator advanced `OmniPost Social Engine v2.5.0` → `v2.5.1`.
- **Tests**: new `scripts/test-omni-post-deep-link.mjs` (3 cases) pins mirror parity,
  platform allowlist, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/omnipost-social-engine` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?platform=bluesky` selects the Bluesky
  composer tab); desktop/tablet/mobile + scrolled deck screenshots visually inspected;
  showcase `data/tools.json` regenerated via `scripts/build-showcase-data.py` (`169` rows).

## 7. Post-Marathon Enhancement (`v2.5.1` — Shareable Platform Deep Links, 2026-12-02)

Locked `v2` scorecard above is unchanged. This section records a strictly additive
post-marathon enhancement; no locked score, verdict, or evidence row was modified.

- **Feature**: `?platform=` deep-links the OmniPost deck — a `Copy Deep Link`
  button (MUI, `>= 44px`, `Link Copied` feedback) above the panes builds the URL from the
  live platform tab via a new pure zero-dependency engine module
  `src/utils/omniPostDeepLink.js` (mirrored byte-identically to
  `server/omni-post-deep-link.mjs` per the enforced parity test, wired into the `npm test`
  chain as `test:omni-post-deep-link`); one-shot prefill applies the validated platform
  (`x|linkedin|bluesky|json`) once on mount, manual operator input wins after. Export
  bundle generator advanced `OmniPost Social Engine v2.5.0` → `v2.5.1`; no Studio API
  schema changed, so no `test-serve.mjs` pin update was required.
- **Tests**: new `scripts/test-omni-post-deep-link.mjs` (3 cases) pins mirror parity,
  platform allowlist, defaults, and link emission filtering.
- **Verification**: `3/3` engine tests pass; `dist` rebuilt via `npm run build` (177
  prerendered routes); exact-px CDP capture (`390×844`, `834×1112`, `1440×900`) of live
  `:3000/tools/omnipost-social-engine` shows `overflowPx: 0`, `0` console errors, `0`
  non-loopback requests, and live prefill proven (`?platform=bluesky` selects the Bluesky
  composer tab); desktop/tablet/mobile + scrolled deck screenshots visually inspected;
  showcase `data/tools.json` regenerated via `scripts/build-showcase-data.py` (`169` rows).

## 8. Post-Marathon Enhancement (`v2.6.0` — Standalone ?tab/&style/&text/&tags= Compose Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Distinct from §7's Studio-route platform links — this wires the standalone
`:8091` deck.

- **Feature**: `?tab=&style=&text=&tags=` replay-links the composer — a
  `⧉ Copy compose link` button (direct `addEventListener`, no new inline
  `onclick`) builds the URL from the live tab + typography style + master
  text + tags; one-shot `applyComposeFromURL()` (consume-guarded) applies the
  allowlisted tab (`composer|splitter|hooks|agent`), style
  (`normal|bold|italic|bold_italic|monospace|underline|strikethrough`), the
  `≤ 2000`-char text and `≤ 200`-char tags, then re-runs the formatter so all
  platform simulators recompute. Version pinned to `v2.6.0` (`package.json`,
  deck brand).
- **Tests**: new `tests/test_compose_links.py` (6 cases) pins the copy control
  + wiring, the one-shot applier, tab/style allowlists + text/tag bounds,
  serialized control IDs, the no-new-inline-handler rule, and the `2.6.0`
  pins. Full suite green (`PYTHONPATH=src python3 -m pytest -q`).
- **Verification**: ephemeral staging on `:18091` (live `:8091` up and
  untouched, torn down by exact PID after); exact-px headless capture
  (`390×844`, `834×1112`, `1440×900`) of
  `?tab=splitter&style=bold&text=...&tags=...` shows the splitter tab live,
  plus `?tab=composer&style=bold&text=...&tags=...` shows the prefilled master
  text, tags, style, and recomputed simulators (`66 / 280 chars`, Valid) with
  no visible overflow; all screenshots visually inspected; committed as
  `220c19b` and pushed to `origin/main`; showcase `data/tools.json`
  regenerated via `scripts/build-showcase-data.py` (`169` rows).

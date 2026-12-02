# #108 zoth-bounty — 9.7/10 PASS (Host/CORS/POST/CSP hardening)

- slug: `zoth-bounty` · repo: `~/NullAITech/zoth-bounty` (node, zero deps)
- audited surface: `server.js` API + `public/` page + `electron/main.cjs`;
  live `:9494` has no occupant (on-demand — all proof on ephemeral `:18099`)
- verdict: **PASS 9.7/10** — L1 9.7 · L2 9.7 · L3 9.8 · L4 9.7 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `server.js` (308 lines): static page + JSON APIs for bounties/communications
  (file-backed with `syncAllDocs`), cool-mode static scan (`execSync` grep),
  Thunderbird + HexStrike status reads.
- Gaps: no Host validation; no CORS headers at all (cross-origin studio POST
  had no preflight path); no security headers; `parseBody` killed the socket
  on >1 MiB with no response; malformed JSON silently became `{}`; `..` repo
  names reached the scan path check (contained by `existsSync`, but wrong
  error); static HTML had no CSP while shipping 3 inline `<script>` blocks +
  ~20 inline `onclick` handlers; Electron had `--no-sandbox` flags, no explicit
  webSecurity, backend-only window with no navigate/redirect guard.
- Existing tests: 2 (data invariants + HTTP health/state).

## Remediation (P0/P1/P2 → v2)
- P0/P1 HTTP: Host allowlist (loopback + `.zoth`, 403s on `/`, APIs, statics);
  loopback-only CORS echo + `Vary` (no wildcard) on JSON + static responses;
  `do_OPTIONS` 204 preflight (loopback echo); 1 MiB cap now drains and answers
  **413** (socket stays healthy — proven by follow-up 200); malformed JSON is
  **400**; `..`/`.` repo names rejected before the scan; XCTO +
  Referrer-Policy on every response; CSP on HTML pages (font-OK:
  `style-src 'unsafe-inline' https://fonts.googleapis.com`,
  `frame-ancestors 'self'`).
- P1 page: all 3 inline `<script>` blocks extracted (`app.js`,
  `tutorial-init.js`; JSON-LD untouched — exempt); all ~20 inline `onclick`
  (static + JS-templated `moveItem`) converted to `data-action` delegation in
  `app.js`. First screenshot run proved the breakage (3 blocked scripts);
  post-fix run proves zero violations with a fully live page.
- P1 Electron: `--no-sandbox` + `disable-gpu-sandbox` removed (runs as user
  `zoth`); explicit `webSecurity: true` + `allowRunningInsecureContent: false`
  + `webviewTag: false`; loopback-only will-navigate/will-redirect guard.
- Tests: +4 guard tests (subprocess servers on :19495–:19498 — Host 403s, CORS
  echo/evil + preflight, 413 + post-413 health + malformed-400 + `..`
  containment, headers + statics CSP). **6 passed**.

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- `root:200`; evil-Host → 403; oversize POST → 413 with follow-up health 200
  (live + pytest).
- Screenshots inspected: desktop 1440 (live 4/1/18/1/6 findings, real 69 °C
  thermals), tablet 768 (re-shot post-fix — first shot caught the CSP break),
  mobile 390 (stacked, no overflow) — all with `--enable-logging=stderr` and
  **zero violations/errors** after the fix.
- `npm run test:routes`: **ALL 123 TESTED ROUTES PASSED** (now includes
  `/tools/zoth-bounty`).
- Secret scan: clean. The `:3000` studio dev server manages its own `:9494`
  bounty child (spawned 20:45, PPID-verified) — standing infrastructure, never
  touched by the audit; all probes went to ephemeral `:18099`. The stray
  first-start on `:9494` (my own probe) was killed immediately.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.7 | Real bounty/comms/scan contract; Host/413/400/CORS/CSP proven live |
| L2 User | 9.7 | Full triage flows preserved; delegation keeps every button working |
| L3 Engineer | 9.8 | 6/6 tests + 122/122 routes green; secret scan clean |
| L4 UI Proof | 9.7 | 3 viewports inspected; breakage caught and re-proven fixed |
| L5 Readability | 9.6 | Honest free/open-access framing; thermal-guard copy intact |
| **Overall** | **9.7** | **PASS** |

- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors` used instead.

## Post-Marathon Enhancement (deck `v1.1.0` — Shareable View-Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.
Targets the standalone `:9494` workstation (`public/index.html`).

- **Feature**: `?view=` deep-links the board filter — a `⧉ Copy View Link`
  button in the toolbar (own `btn-copy-view` id, `addEventListener` wiring
  via a second delegated document handler that only matches
  `#btn-copy-view`, Clipboard API with `execCommand` textarea fallback)
  builds the URL from the live `CURRENT_FILTER`; one-shot
  `applyBountyViewFromURL()` (consume-guarded via
  `window.__bountyViewConsumed`, runs in `loadState().finally(...)` after
  the initial roster load) applies the allowlisted view through the app's
  own `setFilter()`. Prefill only — pure client-side view state, no POST.
  Pure `public/bounty_share.js` UMD module (no DOM at import).
- **Tests**: new `tests/test_bounty_share.mjs` (4 cases, `node --test`)
  pins the view allowlist, link emission, the build→parse round trip, and
  the exact six-filter list. Full pytest `5/6` green with one pre-existing
  environmental failure (`test_post_guards_413_400_and_scan_traversal`
  expects a scan to run, but the repo's own thermal guard refuses scans
  above 68 °C and the laptop was genuinely hot at 69–71 °C — verified the
  failure reproduces with this diff stashed; the guard is working as
  designed and was left untouched). Node suite `4/4` green.
- **Verification**: `4/4` new tests pass; ephemeral staging on `:18167`
  (live `:9494` up and untouched, torn down by exact PID after) with HTTP
  200 on `/index.html` and on `?view=ongoing`, which renders the Ongoing
  tab active with the filtered board and the Copy control visible;
  settled captures at 1440×900 / 834×1112 / 390×844 show zero overflow,
  zero console errors, only pre-existing Google Fonts requests; all
  screenshots visually inspected; committed as `ff5b81f` and pushed to
  `origin/main` (the `[zoth-ci-gate]` pre-push hook passed on a cooler
  re-run); showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

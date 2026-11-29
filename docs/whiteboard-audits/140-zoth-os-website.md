# #140 `zoth-os-website` — ZothOS Public Portal (React + Vite, Netlify)

- **Roster:** `#140` · Ecosystem Repo · `web` · repo `~/NullAITech/zoth-os-website`
  (own git repo, `origin NullAITech/zoth-os-website` — pushes reliable)
- **Surface audited:** `src/` React tree (pages, components, intro director),
  `public/` (llms.txt/ai.txt/api JSON/SEO), `netlify.toml`, `tests/`
- **Baseline:** `7.80 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `7 / 7` green (`node --test tests/`, `npm test` wired — was 0 run)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Static-only attack surface: no server code, no forms posting anywhere
  unusual, no credentials in the bundle. `netlify.toml` pins `nosniff`,
  `strict-origin-when-cross-origin`, a camera/mic/geolocation
  `Permissions-Policy`, and GET+OPTIONS-only CORS on the LLM/api surfaces
  (`X-Frame-Options: SAMEORIGIN` kept deliberately — the studio opens the
  portal as an external tab, never an iframe, and the existing test pins it).
- AI-crawler surfaces are machine-readable and valid: `llms.txt`,
  `ai.txt`, `llms-full.txt`, every `public/api/*.json`, robots + sitemap.

## L2 — User (9.6/10)

- Real portal, live-built and rendered: hero + 3D lattice, daemon/tool
  counts, download/onboarding CTAs, MCP/mcp docs links — all present and
  functional in the production build (`npm run build` green, 4.58 s).
- Query params (`?theme=`, `?intro=`) flow only into allowlisted enums —
  verified by reading every `URLSearchParams` consumer; no URL can be
  smuggled into a `href`/`src` (prefetch URLs are built from the route table
  + media-query booleans only).

## L3 — Engineer (9.7/10)

- **Zero string-built script sinks by construction:** no
  `dangerouslySetInnerHTML`, no `eval`, no `javascript:` URLs, no
  string `on*=` handlers anywhere in the component tree (test-pinned with a
  whole-tree scan — React props only).
- **P0-equivalent fix (process):** the 5-test guardrail suite never ran
  (`tests/test_guardrails.mjs` matched no discovery pattern, `npm test`
  absent) → renamed to `guardrails.test.mjs`, wired `npm test`, added 2
  tests (LLM/api surface validity; whole-tree sink scan) → 7/7 green.
- Secret scan clean (only doc-link strings).

## L4 — UI Proof (9.6/10)

- Production build served on ephemeral `:18099`:
  `www-1440/768/390.png` — hero, lattice card, download CTAs, badges render
  fully; **zero uncaught errors** all viewports; 390px stacks with hamburger,
  768 keeps a healthy 2-col; no page-level bleed.
- Note: `capture.mjs`-independent proof (plain headless screenshots);
  the repo's own UI audit scripts remain the live-deploy gate.

## L5 — Readability (9.5/10)

- The site's "83 tools / 82 repos" scope is its own pinned catalog (test
  asserts `tools.json` internal parity 83/83) — distinct from the marathon's
  169-tool roster; recorded here so nobody "fixes" the count.

## Files changed

- `tests/test_guardrails.mjs` → `tests/guardrails.test.mjs` (discovery fix)
  + 2 new tests (7 total).
- `package.json` — `npm test` wired.

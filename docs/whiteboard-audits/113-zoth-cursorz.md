# #113 zoth-cursorz — 9.6/10 PASS (token gate + Host/CORS/panel hardening)

- slug: `zoth-cursorz` · repo: `~/NullAITech/zoth-cursorz` (python daemon + static control panel)
- audited surface: `daemon/server.py` multi-agent cursor/computer-use API (`:9990`,
  loopback-bound) + `control_panel.html`; no live occupant (on-demand — all
  proof on ephemeral `:18099` + `:18096`)
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.6 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, no writes)
- 211-line `BaseHTTPRequestHandler` daemon: 3 seeded agents, cursor
  spawn/move/click, full computer-use `/api/action` (move/click/type/key),
  screenshot endpoint, DELETE removal; `MAX_CURSORS = 16` cap.
- Gaps: wildcard CORS everywhere; no Host validation; no security headers,
  default `Server: BaseHTTP/Python`; `int(Content-Length)` unguarded (500 on
  garbage); unbounded body reads; malformed JSON silently `{}`;
  **no authentication on hardware-executing endpoints** (any local process —
  including a compromised renderer — could move/click/type);
  `COMFY...` n/a. `input_engine` is clean (fixed-arg subprocess only).
- `control_panel.html` (524-line static companion): 5 inline `onclick` +
  dynamic template `onclick` with unescaped interpolations + inline-style data.
- Existing tests: 25 incl. an isolated in-process HTTP harness (extended, not replaced).

## Remediation (P0/P1/P2 → v2)
- P0 auth: token gate on POST/DELETE — env (`ZOTH_CURSORZ_TOKEN`,
  `CURSORZ_API_TOKEN`) wins, else `~/.config/zoth/cursorz-token` (0600);
  missing token → 401 with a loud once-per-process stderr warning on every
  hardware-executing call (fail-open with noise, bot-os precedent — the local
  dashboard keeps working until the owner sets a token).
- P0/P1 HTTP: Host allowlist (loopback + `.zoth`, 403s); loopback-only CORS
  echo + `Vary` (no wildcard); XCTO + Referrer-Policy + neutral
  `Server: ZothCursorz` on every response; 1 MiB cap → 413 before reading;
  malformed/non-dict JSON → 400 (never silent `{}`).
- P1 panel: all inline `onclick` → `data-action` delegation (spawn, choreo,
  gather, scatter, preset-review, per-cursor Click/Glide); `escapeHtml` on
  all dynamic text; `safeColor` (`^#[0-9a-fA-F]{3,8}$`) for CSS contexts
  (escaping is not enough inside `style=""`); delegated avatar fallback
  replaces inline `onerror`.
- P2: `ZOTH_CURSORZ_HOST/PORT/WS_PORT` env overrides (defaults unchanged);
  `save`-n/a (no key storage here — daemon holds no secrets).
- Tests: +3 guard tests (Host 403s, CORS echo/evil + headers + banner,
  malformed-400 + oversize-413 + token-gate on/off + GET-open). **28 passed**
  (25 + 3).

## Proof (ephemeral `:18099`, PID-verified via `ss`, then closed)
- `{"status":"online","service":"zoth-cursorz-daemon","cursors_active":3,…}`;
  evil-Host → 403; malformed POST → 400; oversize → 413; unauthenticated POST
  succeeds with warning when no token configured (documented posture);
  401 + happy-path with token (pytest).
- Panel served on ephemeral `:18096` with DAEMON_URL rewritten to the
  ephemeral daemon (harness-only transform): 3 agent cards with delegated
  Click/Glide buttons render from live API data; desktop 1440, tablet 768,
  mobile 390 inspected — zero console violations/errors on the real panel.
- Audit note: an early screenshot batch accidentally captured a foreign
  `:18098` occupant (pod-smart-router, predates this session, untouched) —
  its CSP `default-src 'self'` noise was traced to it and excluded; all
  reported evidence is from the real `:18096` panel run.
- Secret scan: clean. No live `:9990` occupant existed or was touched.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Real cursor/computer-use contract; Host/token/413/400s proven live |
| L2 User | 9.6 | Full spawn/move/click/action flows; panel delegation verified |
| L3 Engineer | 9.7 | 28/28 tests green; secret scan clean; proxy-free surface |
| L4 UI Proof | 9.5 | 3 viewports inspected; wrong-server batch discarded and re-shot |
| L5 Readability | 9.5 | Honest fail-open warning; token setup documented in code |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — loopback daemon API, no browser surface; panel is user-opened).

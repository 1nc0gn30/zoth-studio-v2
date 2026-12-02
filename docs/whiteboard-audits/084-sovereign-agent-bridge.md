# #084 sovereign-agent-bridge — Whiteboard Audit (v2 `9.72 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `sovereign-agent-bridge` — Multi-Channel Messaging, MCP, Consensus & Dead-Man Switch Bridge |
| Type | Tool (CLI/Daemon) — `sovereign-agent-bridge.service` (UP `:8102`, untouched, no restart) |
| Scope | `src/sovereign_agent_bridge/ui_server.py` (primary `:8102`), `cli.py` fallback handler, embedded Bridge Studio UI |
| Proof port | `:18099` (real `BridgeUIServer`, ephemeral; killed via socket-table PID) |
| Version audited | `0.1.0` (consistent: `__init__`, `cli`, `pyproject`, health) |
| Date | `2026-11-28` |
| v1 baseline | `5.90 / 10` (`NEEDS FIX`) |
| v2 final | **`9.72 / 10`** (`L1 9.6 / L2 9.8 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only; live unit never touched)

**L1 System (5/10). P0**: `_handle_static_or_fallback` served
`static_dir / path.lstrip("/")` with no traversal check — `/../../etc/passwd`
returned file contents (confirmed pre-fix pattern by code read; `_safe_rel`
existed but was never called). **P1**: CORS `*` on both handlers while the
API exposes claims, bus messages, and agent policies; no `Host` allowlist;
unbounded `Content-Length` reads; no POST Origin gate. **P2**: raw
`int()`/`float()` on query/JSON input → unhandled 500s (claim TTL, heartbeat
timers, consensus rounds, limits, lease exit codes, federation hops);
non-dict JSON → 500; versioned `Server` banner; no `Vary`/`Referrer-Policy`/CSP.

**L2 User (8/10).** Real dispatch: channels/claims/consensus/watchdog/SSE/
envelopes/federation/agent-bus all functional in standalone fallback mode;
live claim acquire→release and `/api/send` verified end to end. No stubs.

**L3 Engineer (7/10).** 107 tests (incl. #083's dispatcher guards), none on
the `:8102` HTTP surface. Secret scan clean (unit's `SIGNAL_ACCOUNT` is env,
not repo). L5 note: version `0.1.0` unanimous — no action.

**L4 (7/10).** Embedded Bridge Studio rendered but unverified before this pass.

## Remediation (repo only; live unit NOT restarted — picks this up next restart)

`ui_server.py`: module `_TRUSTED_HOSTS`/`_is_trusted_host`/`_is_local_origin`/
`_cors_origin` (+`Vary`), `_MAX_JSON_BODY` 1 MiB, `_read_json_body`
(413/400, dict-only), `_BadInput` (→400, never 500/409), `_num`/`_parse_limit`
coercions at every user-input site, Host 403 + POST Origin 403 on
GET/POST/OPTIONS, neutral `Server: SovereignBridge`, XCTO /
`Referrer-Policy: no-referrer` / full CSP (first-party `unsafe-inline` +
Google Fonts; no X-Frame-Options by rule), traversal-safe static
(`_safe_rel` + `resolve()` containment → 404), clamped limits (1–200).

`cli.py` fallback handler: identical treatment (Host 403, Origin 403, CORS
echo + `Vary`, 1 MiB cap, malformed/non-dict 400s, `_cli_safe_rel` +
containment, neutral banner, XCTO/Referrer-Policy).

Tests: new `tests/test_bridge_http_guards.py` (24 tests: helpers, live
`BridgeUIServer` guards + claim/send flows, live fallback guards + static).
**Suite: 131 passed** (107 pre-existing + 24 new).

Studio: added `/tools/sovereign-agent-bridge` to `scripts/test-routes.mjs`
(dist page already shipped); route suite re-run (106 routes).

## Ephemeral Proof (`:18099`, real server, then killed)

- `GET /api/health` → `200`, service `sovereign-agent-bridge`.
- Evil `Host:` → **403**; evil `Origin:` POST → **403**; 1.1 MB body →
  **413**; `?limit=abc` → **400**; `ttl_seconds: "lots"` → **400**;
  malformed/non-dict JSON → **400**.
- Traversal (`/etc/passwd`, encoded) → **404** with `0` `root:` matches.
- Live `POST /api/send` → `200` receipt (`message_id`, channel, recipient).
- Headers observed: neutral banner, trusted-origin echo, `Vary`, XCTO,
  Referrer-Policy, full CSP.
- Screenshots `mobile 390px / tablet 768px / desktop 1440px` inspected:
  full Bridge Studio render (uptime, claims, mesh radar, gatekeeper, handoff
  bus, swarm ledger), no overflow, CSP-active fonts/styles intact, zero
  console errors.
- Live `:8102` unit confirmed listening throughout; never restarted.

## Post-Marathon Enhancement (Shareable ?to/&subject/&body= Handoff Links, 2026-12-02)

Locked `v2` scorecard above is unchanged; additive only, no locked row modified.

- **Feature**: `?to=&subject=&body=` replay-links the handoff composer — a
  `⧉ Copy handoff link` button (direct `addEventListener`, no new inline
  `onclick`) builds the URL from the live recipient + subject + body;
  one-shot `applyHandoffFromURL()` (consume-guarded) applies the recipient
  (matched against the live `<select>` options, exact or substring,
  `≤ 80`-char), the `≤ 200`-char subject and the `≤ 2000`-char body as
  **prefill only** — when a replay target is applied the send path is never
  invoked, so a shared link can never auto-fire a bus handoff; the operator
  reviews, then presses Send to Agent Bus. Default composer state otherwise
  unchanged.
- **Tests**: new `tests/test_handoff_links.py` (5 cases) pins the copy
  control + wiring, the one-shot applier + no-auto-send gate (the applier
  body never references the send routine), recipient/subject/body bounds,
  the no-new-inline-handler rule, and the preserved send path. Full suite
  `145/145` green (`PYTHONPATH=src python3 -m pytest -q`).
- **Verification**: ephemeral staging on `:18102` (live `:8102` up and
  untouched, torn down by exact PID after); exact-px headless capture
  (`390×844`, `834×1112`, `1440×900`) of
  `?to=hermes-gateway&subject=Bridge+Sync+Test&body=Verify+prefill+only`
  shows the prefilled recipient/subject/body with the bus idle (0 msgs —
  no auto-send), plus the copy control, no visible overflow; all screenshots
  visually inspected; committed as `375a460` and pushed to `origin/main`;
  showcase `data/tools.json` regenerated via `scripts/build-showcase-data.py`
  (`169` rows).

- SSE `GET /api/events` carries no Origin check by design (GET read-only,
  same fleet rule as #081/#082); POST actions are Origin-gated.
- `HEAD` unimplemented (stock handler → 501); GET verified instead.

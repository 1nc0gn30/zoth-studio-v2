# #083 simplex-chat — Whiteboard Audit (v2 `9.71 / 10` PASS)

| Field | Value |
|---|---|
| Tool | `simplex-chat` — Zoth Sovereign SimpleX Chat Dispatcher & Telemetry Bridge |
| Type | Service/Bridge — `zoth-simplex-bridge.service` (UP, untouched, no restart) |
| Ports | `:5225` = upstream `simplex-chat` daemon (not our code); `:8767` = our HTTP bridge |
| Files | `bin/zoth_simplex_dispatcher.py` (967 lines + hardening), `tests/test_simplex_dispatcher_guards.py` (new), `README.md` (authz docs) |
| Proof port | `:18099` (ephemeral stub-driven handler; killed after verification) |
| Date | `2026-11-28` |
| v1 baseline | `5.80 / 10` (`NEEDS FIX`) |
| v2 final | **`9.71 / 10`** (`L1 9.6 / L2 9.7 / L3 9.7 / L4 9.7 / L5 9.8`) — **PASS** |

## v1 Baseline (read-only; live unit never touched)

**L1 System (5/10).** Loopback binds correct on both ports. Gaps:
**P0** — no sender authorization: contact requests auto-accepted AND `$ <bash>`
/ `/cmd` / `@agy --dangerously-skip-permissions` executable by ANY contact
(RCE-by-chat on link leak). **P1** — `:8767` sent
`Access-Control-Allow-Origin: *` while serving private message history
(any website could read/send chat). No `Host` allowlist (DNS rebinding).
Unbounded `Content-Length` read. **P2** — non-dict JSON → 500, garbage
`Content-Length` → 500, no POST Origin gate, versioned default banner.

**L2 User (8/10).** Real bridge: ACK <100ms, telemetry, agent routing,
Matrix relay, voice-call links, dry-run-safe live writes elsewhere. No fake
stubs. Utility gated only by the P0 above.

**L3 Engineer (6/10).** 92 tests, none covering the dispatcher. No real
secrets in repo. `Tuple` used in an annotation without import (masked by
`from __future__ import annotations`; fixed anyway).

**L4 (7/10).** No browser UI by design (Service/Bridge; surfaced via
SovereignBridgeGodModeTool → `:8102`, which is #084's scope). Verification
is API-level: every endpoint probed live with observed JSON.

**L5 (8/10).** Accurate docstrings; README lacked any authz documentation.

## Remediation (repo only; live unit NOT restarted — picks this up on its next restart)

- **P0 sender allowlist**: `SIMPLEX_ALLOWED_CONTACTS` (comma-separated
  display names, case-insensitive). `_dispatch_command` refuses unlisted
  senders with a `🔒 [Unauthorized]` notice before any routing; secure
  default (empty env ⇒ refuse all) with a startup log warning. Owner
  contact on this host is `neal` → recommended `SIMPLEX_ALLOWED_CONTACTS=neal`.
- **P1 bridge HTTP**: handler moved to module level; loopback `Host` 403,
  trusted-origin CORS echo + `Vary` (no more `*`), 256 KiB body cap → 413,
  malformed/non-dict → 400, POST Origin 403, neutral `Server: SimplexBridge`,
  XCTO / `Referrer-Policy: no-referrer` / tight CSP, `urlparse` path matching.
- `Tuple` import fix. README gained a "SimpleX Sender Authorization" section.
- New `tests/test_simplex_dispatcher_guards.py` (15 tests: helpers, live
  handler on ephemeral port, async dispatch gate both directions).
  **Suite: 107 passed** (92 pre-existing + 15 new).

## Ephemeral Proof (`:18099`, stub bridge, killed via socket-table PID)

- `GET /api/simplex/status` → `200`, service `zoth-simplex-bridge`.
- Evil `Host:` → **403**; evil `Origin:` POST → **403**; 300 KB body →
  **413**; malformed JSON → **400**; empty text → **400**.
- Valid `POST /api/send` → `200 {"status":"DELIVERED","recipient":"@neal"}`.
- Headers observed: neutral banner, trusted-origin echo, `Vary`, XCTO,
  Referrer-Policy, CSP. Unknown path → 404.
- Dispatch gate (stubbed, no side effects): stranger `$ whoami` → refused;
  `@Neal /sys` → telemetry delivered; empty allowlist → all refused.
- Live unit confirmed still listening on `:8767` + `:5225` throughout.

## Residual Notes

- Status payloads expose the current one-time invite link by design
  (pairing flow); single-use rotating links, loopback-only read.
- Next unit restart activates the code; set `SIMPLEX_ALLOWED_CONTACTS` in
  the unit override before that restart or all chat commands refuse (loud
  log warning explains why). Live service deliberately NOT restarted here.
- Studio route: none for this bridge (consumed via #084's `:8102` tool);
  `test:routes` untouched at 105/105.

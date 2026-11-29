# #154 `zoth-tailscale` — Zoth Tailscale Mesh (`system`, inactive)

- **Roster:** `#154` · Service/Daemon · `system` · inactive (system) ·
  `zoth-tailscale.service` (one-shot, `active (dead)` — never touched,
  restarted, or written to by the audit)
- **Surface audited:** the mesh bring-up unit (live `/etc` + chroot
  copy, byte-identical) + the live tailnet exposure map
  (`tailscale status` / `serve` / `funnel`, read-only)
- **Baseline:** `8.80 / 10` (`NEEDS FIX`) → **Final:** `9.30 / 10`
  (`9.5 / 9.0 / 9.5 / 9.0 / 9.5`) — **`PASS`**
- **Tests:** `3 / 3` green, new `zoth-os/tests/test_zoth_tailscale.py`
- **Date:** `2026-11-29`

## L1 — System (9.5/10)

- Mesh verified live (this node `zothos` online, no exit node in use,
  stock `tailscaled` flags/state/socket). Bring-up unit is secret-free
  (no `--authkey`, state-based auth), stable hostnaming from
  machine-id, bounded `TimeoutSec`, clean `ExecStop`.
- Full exposure map, all backends loopback-bound except one:
  tailnet-only serves → `:8114` voice, `:5173` bolt, `:8136`,
  `:8181`, `:8190` (all `127.0.0.1` backends ✓); the single PUBLIC
  funnel `…:8443` proxies `127.0.0.1:8188` and answers 200 with
  `nosniff` + `SAMEORIGIN` ✓.
- **P1 found (NOT fixed — standing-unit rule, owner action):** the
  `:8188` backend process (PID 1531, `nous-hermes-collab.service`,
  MainPID match) started Nov 25 and runs PRE-#063 code binding
  `0.0.0.0:8188` — the repo was hardened to `127.0.0.1` + Host guard +
  headers on Nov 28 (#063 `ac13598`) but the unit was never restarted.
  LAN neighbors can reach the funnel content directly today. Owner fix:
  `systemctl --user restart nous-hermes-collab.service` (3s blip under
  `Restart=always`). Recorded, not executed.
- `|| true` failure-masking in `ExecStart` reviewed and accepted
  (a VPN must never block boot; re-auth needs the owner anyway).
- Hygiene (owner console, not this audit): 3 tailnet devices stale
  60–356 days; no action taken here.

## L2 — User (9.0/10)

- No interactive surface (one-shot VPN bring-up); mesh function proven
  by live status + a real public-funnel 200 + tailnet serve round-trips.

## L3 — Engineer (9.5/10)

- 3 committed pins: secret-free bring-up shape, bounded/simple unit
  fields, chroot↔live byte-parity (skips cleanly off-host). No secrets
  in repo or report (tailnet IPs/host hashes redacted to roles).

## L4 — UI Proof (9.0/10)

- No UI and no own HTTP surface (terminal evidence only — status map,
  funnel headers, unit state). Honestly capped, not padded.

## L5 — Readability (9.5/10)

- Report is the exposure map: every listener named with its backend and
  verdict, plus the exact owner restart command.

## Files changed (pushed `a8f369fd` to `NullAITech/zoth-os`, gate PASS)

- `tests/test_zoth_tailscale.py` — new, 3 tests. Unit file itself
  intentionally unmodified.

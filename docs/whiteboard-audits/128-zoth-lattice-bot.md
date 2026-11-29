# #128 `zoth-lattice-bot` — Lattice Bot Host Control Plane + Wardrive

- **Roster:** `#128` · Ecosystem Repo · `bot` · repo `~/NullAITech/zoth-lattice-bot`
  (**no git repo / no remote** — plain directory like `zoth-fast`; working tree
  only, owner must create/attach a repo)
- **Surface audited:** `host/zoth_os_server.py` (web control + BLE keyboard
  bridge, `:8000`), `host/wardrive_host.py` (Kismet/mon0, argv-only subprocess),
  inline UI (escaped survey render), `README-ZOTH-OS.md`
- **Baseline:** `6.60 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `23 / 23` green (`python3 -m pytest tests/ -q`; was 10, added 13)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- **P1 fixed:** server bound `0.0.0.0` while every consumer is loopback →
  default bind is now `127.0.0.1` with `run_server(..., host=)` + `--host` flag
  (LAN/SoftAP mobile control stays possible explicitly). Verified live:
  `ss` shows `127.0.0.1:18099` only.
- **P1 fixed:** `int(Content-Length)` raised uncaught `ValueError` → HTTP 500
  on garbage length; body read unbounded → `_read_body()`: 400 on garbage/
  unreadable/non-UTF-8, bounded-drain-then-**413** on oversize (64 KiB cap +
  connection close). Live: garbage length → 400, 70 KiB body → 413, no 500s.
- **P2 fixed:** `X-Content-Type-Options: nosniff` + `Referrer-Policy:
  no-referrer` on every response (HTML + JSON + errors). No X-Frame-Options
  by fleet rule. `HEAD` remains stock 501 (fleet-accepted, test-pinned).
- `wardrive_host`/`voice_intent`/`telemetry` subprocess use is argv-only
  (scanned — no `shell=True`, no interpolation); Kismet PID lifecycle guarded.

## L2 — User (9.6/10)

- Real control plane, no stubs: field/ramp/tube NDJSON to the board (serial
  or honest offline `serial-offline`), ping/clear, agent list/start/stop/run,
  BLE connect/disconnect + HID keypad, RF survey + wardrive status/audit.
- **P2 fixed (dead UI button):** the web UI POSTs `/api/clear`, but the server
  only served GET → every Clear click 404'd. POST parity added for
  `/api/clear` and `/api/ping`. Live: both POST 200 with correct payloads.
- Agent endpoints now contract-validated: names must match
  `^[A-Za-z0-9_-]{1,64}$` (path, script-tag, space, empty, overlong all → 400),
  `params` must be a JSON object, non-object JSON and `/api/agent/<x>/rm`
  rejected. Board firmware stays the final authority on existence.

## L3 — Engineer (9.7/10)

- 23 pytest tests (kept all 10 existing incl. the 376-line wardrive suite;
  added 13): allowlist matrices (GET + POST run), 5 malformed-body cases incl.
  a raw-socket garbage-`Content-Length` probe, oversize 413, POST parity,
  404/501 pins, header pins, loopback-default signature + `--host` help,
  README↔flag parity, UI brand/escape static pins.
- Survey XSS already handled (`escHtml` on SSID/MAC/Channel/RSSI — attacker
  controlled over the air); error JSON reflects only allowlisted tokens.
- Secret scan clean; no home-path material in API output (MAC/SSID/counters only).

## L4 — UI Proof (9.6/10)

- Real server on ephemeral `:18099`: `lattice-1440/768/390.png` — field deck,
  agent runtime, BLE keypad, survey/wardrive panels render fully,
  **zero console errors** all viewports. 390px stacks (4-col keypad), 768
  5-col, 1440 full grid; no page-level bleed. ESP32/Bluetooth dots honestly
  red/grey with no hardware attached.

## L5 — Readability (9.5/10)

- `README-ZOTH-OS.md` usage now states the loopback default + `--host` escape
  hatch; module docstring usage updated the same way.

## Files changed

- `host/zoth_os_server.py` — loopback default + `--host`; `_read_body()`;
  agent allowlist (GET + POST); POST clear/ping parity; security headers.
- `README-ZOTH-OS.md` — bind documentation.
- `tests/test_server_hardening.py` — new, 13 tests.

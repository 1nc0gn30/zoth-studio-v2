# #112 zoth-cursor-daemon — 9.6/10 PASS (HTTP guard hardening, live unit untouched)

- slug: `zoth-cursor-daemon` · source: `~/NullAITech/zoth-os/config/includes.chroot/usr/local/bin/zoth-cursor-daemon`
  (synced live to `/usr/local/bin/zoth-cursor-daemon`, byte-verified)
- shape: `Type=simple` user unit (`Restart=always`), active with `Result=success`;
  60 FPS KWin/tkinter tracker broadcasting via shm files + UDP 127.0.0.1:9988 +
  HTTP 127.0.0.1:9989. Live unit NEVER restarted — the running process picks up
  the new code on its next (re)start; the file sync is verified.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.6 · L3 9.7 · L4 9.5 · L5 9.5.

## Baseline (v1 read-only, no writes, service never touched)
- 252-line compositor daemon: KWin D-Bus receiver with tkinter fallback,
  watchdog re-loader, atomic tmp+replace shm writes, fixed-argv `qdbus`
  calls, loopback-only HTTP + UDP.
- Gaps: wildcard `Access-Control-Allow-Origin: *`; no Host validation; no
  security headers; default `Server: BaseHTTP/Python` banner; no version
  identifier anywhere; `HTTP_PORT` hardcoded (untestable without touching
  the live `:9989`).
- No tests.

## Remediation (P0/P1/P2 → v2)
- P1 HTTP: Host allowlist (loopback + `.zoth`, 403 JSON otherwise);
  loopback-only CORS echo + `Vary` (no wildcard); XCTO + Referrer-Policy on
  200s and 403s; neutral `Server: ZothCursor`; additive
  `service`/`version: 1.0.0` fields in the JSON body.
- P2 testability: `HTTP_PORT` overridable via `ZOTH_CURSOR_HTTP_PORT`
  (default unchanged) so guards prove out on ephemeral ports.
- Tests: `tests/test_zoth_cursor_daemon.py` — 3 tests: ephemeral-subprocess
  guard matrix (200 + version + int coords, 403 evil-Host, CORS echo/evil,
  headers + neutral banner), `py_compile`, live `Result=success` +
  `ActiveState=active` + live↔repo byte parity. **3 passed**.
- Synced to live `/usr/local/bin/zoth-cursor-daemon` via passwordless sudo
  (`sudo -n install -m 755`, byte-verified after; unit NOT restarted).

## Proof (ephemeral `:19692`, PID-verified via `ss`, then closed)
- `{"service":"zoth-cursor-daemon","version":"1.0.0","x":108,"y":1019,
  "mode":"gold","timestamp":…}` live JSON; evil-Host → 403; `Server:
  ZothCursor` + XCTO + Referrer observed (pytest asserts all three).
- Standing unit untouched: no `systemctl` start/stop/restart of any kind;
  only the script file itself was synced.
- L4 note: headless daemon with no visual surface — verification is the
  transcript + JSON contract above (no GUI exists to screenshot).

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Loopback-only UDP/HTTP; Host/CORS/headers proven on ephemeral port |
| L2 User | 9.6 | Real cursor/mode/timestamp contract; shm+UDP paths untouched |
| L3 Engineer | 9.7 | 3/3 tests green; live↔repo parity; no subprocess/shell surface |
| L4 UI Proof | 9.5 | Transcript proof (headless daemon, no GUI surface exists) |
| L5 Readability | 9.5 | Header comment + version constant; honest restart note |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — daemon HTTP API, no browser surface; JSON only).

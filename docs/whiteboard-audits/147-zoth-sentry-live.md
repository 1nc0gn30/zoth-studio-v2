# #147 `zoth-sentry-live` — Zoth Sentry Tailscale Live View (`:8499`, inactive user)

- **Roster:** `#147` · Service/Daemon · `daemon` · inactive (user) ·
  `zoth-sentry-live.service` (standing unit — never touched, restarted,
  or written to by the audit; `ExecStart=/usr/local/bin/zoth-lock
  --room-sentry --lock-gated ...`, fixes deploy on its next natural start)
- **Surface audited:** the repo source
  `zoth-os/config/includes.chroot/usr/local/bin/zoth-lock` (2762-line
  Python: scrypt walk-away locker + `CameraMotionSentry` + tailscale-only
  MJPEG/control server), byte-identical to live `/usr/local/bin/`
- **Baseline:** `8.00 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.5 / 9.6 / 9.5 / 9.6`) — **`PASS`**
- **Tests:** `8 / 8` green, new `zoth-os/tests/test_zoth_lock.py`
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Access model verified by reading + live probe: binds `127.0.0.1` and
  the Tailscale IP only (never `0.0.0.0`); every route gated by a
  fail-closed CIDR check (`100.64.0.0/10` + `127.0.0.0/8`, unit-pinned
  by test, spoof strings rejected).
- **P1 fixed (fleet parity):** the `_Handler` had no security headers —
  added an `end_headers` override emitting `nosniff` +
  `Referrer-Policy: no-referrer` + CSP `frame-ancestors` allowlist on
  EVERY response (200/403/404/503), replacing `X-Frame-Options` per
  fleet rule. Live-verified on ephemeral `:18099` (PID-verified, killed,
  port confirmed free), including on the 404 path.
- `/captures/` traversal-safe (`Path(unquote).name` + `SENTRY_DIR`
  join + `is_file` + `.jpg/.jpeg/.png` allowlist); POST routes read no
  body (no unbounded read); heal-style subprocess use is list-form.
- Password store already strong: scrypt `N=2**14`, atomic write,
  `0600`, `compare_digest`, 4–128 length bounds, exponential GUI
  backoff (20s doubling per 5 fails), never via CLI args.
- **P3 fixed:** `--room-sentry` printed the raw Signal recipient to
  stdout — now masked. Filenames already sanitized at creation
  (`safe_tag`); audit log dir/file `0700`/`0600`.

## L2 — User (9.5/10)

- CLI surface verified read-only (`--help` matrix); lock/unlock/status/
  preview paths reviewed without engaging a real lock on this box.
  State-changing sentry actions covered by HTTP-level tests, not fired
  at the standing (inactive) unit.

## L3 — Engineer (9.6/10)

- **P0 fixed:** 4 inline `onclick=` in the served live-view HTML →
  `data-action` delegation (zero-`onclick` pinned).
- **P2 fixed:** thumbnail `alt`/label slots interpolated server
  filenames raw into `innerHTML` → `escHtml()` on both text slots
  (URLs were already `encodeURIComponent`).
- 8 committed tests: compile, CLI flags, no-inline-handler + esc pins,
  header/no-XFO pins, scrypt/`0600`/gate/mask pins, sandboxed
  password roundtrip (set/verify/wrong/short), IP-gate matrix
  (tailscale/loopback/`::1`/public/garbage), ephemeral-server HTTP
  proof (200 + headers, 404 + headers, POST disarm toggle).
- No secrets in repo or report (recipient masked, no IPs/MACs pasted).

## L4 — UI Proof (9.5/10)

- Ephemeral `:18099` + headless Chrome (`--headless=new --timeout`,
  old headless hangs forever on the infinite MJPEG — recorded method):
  desktop 1440 + mobile 390 render the live page with real telemetry
  values, all buttons ≥46px, no overflow, **zero console errors**.
  Stream pane black in proof env (no camera frames — expected).

## L5 — Readability (9.6/10)

- Fix sites carry audit comments; report records the headless method
  gotcha and exactly which actions were not fired live.

## Files changed (pushed `a069ef83` to `NullAITech/zoth-os`, gate PASS)

- `config/includes.chroot/usr/local/bin/zoth-lock` — fleet headers,
  delegation + esc, recipient masking.
- `tests/test_zoth_lock.py` — new, 8 tests.

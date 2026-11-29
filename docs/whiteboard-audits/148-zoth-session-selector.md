# #148 `zoth-session-selector` — ZothOS Session Selector (one-shot, UP system)

- **Roster:** `#148` · Service/Daemon · `system` · UP (system) ·
  `zoth-session-selector.service` (one-shot, `active (exited)` since
  boot Nov 25 — never touched, restarted, or written to by the audit)
- **Surface audited:** GRUB-cmdline → SDDM autologin router. The live
  boot file `/usr/local/bin/zoth-session-selector` (12-line bash) is
  NOT in any repo — audited read-only in place; the hardened,
  test-seamed copy is newly tracked at
  `zoth-os/config/includes.chroot/usr/local/bin/zoth-session-selector`
  (ships in the ISO; live sync is an owner decision at next boot)
- **Baseline:** `7.60 / 10` (`NEEDS FIX`) → **Final:** `9.50 / 10`
  (`9.6 / 9.5 / 9.6 / 9.0 / 9.6`) — **`PASS`**
- **Tests:** `7 / 7` green, new `zoth-os/tests/test_zoth_session_selector.py`
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Live unit verified read-only: one-shot, exited 0, no socket, no
  daemon; current live state consistent (`Session=plasmax11.desktop`,
  no `zoth_session` param → full session, correct per logic).
- Live script already disciplined: quoted `$CONF`, `grep -qw` fixed
  string (lookalikes like `litex` provably do not match — pinned by
  test), silent `exit 0` when conf is absent (boot never blocks).
- **P2 fixed (tracked copy):** if `autologin.conf` has no `Session=`
  line (fresh template), the old `sed s///` silently did nothing and
  boot failed open to an unknown default. The tracked copy appends
  `Session=` under `[Autologin]` (or creates the stanza). Plus `set
  -u`, unreadable-cmdline guard, and `ZOTH_SDDM_CONF`/`ZOTH_CMDLINE`
  test seams (inert at boot — env unset).
- Live `/usr/local/bin` file intentionally NOT overwritten: the
  standing boot path changes only by owner decision; report records
  the exact divergence.

## L2 — User (9.5/10)

- Full routing matrix proven in sandbox (lite/full/lookalike/
  missing-key/missing-conf): correct session every time, exit 0
  throughout. The live boot path was not re-fired (would rewrite a
  running login session's conf).

## L3 — Engineer (9.6/10)

- 7 committed tests: `bash -n` + exec bit, live-file preservation
  pin, 5-case routing matrix. No secrets, no network, no injection
  surface (`WANT` is an internal constant, always quoted).

## L4 — UI Proof (9.0/10)

- No HTTP port and no graphical surface exist for a boot one-shot
  (`:18099` proof and screenshots N/A — honestly capped, not padded).
  Proof is the sandboxed routing matrix output (correct `Session=`
  lines), plus the live read-only state check above.

## L5 — Readability (9.6/10)

- Tracked copy documents the routing contract + test seams in its
  header; report states the live-vs-tracked divergence and who decides.

## Files changed (pushed `1c2ec273` to `NullAITech/zoth-os`, gate PASS)

- `config/includes.chroot/usr/local/bin/zoth-session-selector` — new
  tracked hardened copy (live file untouched by design).
- `tests/test_zoth_session_selector.py` — new, 7 tests.

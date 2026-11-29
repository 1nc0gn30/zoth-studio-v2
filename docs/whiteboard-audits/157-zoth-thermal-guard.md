# #157 `zoth-thermal-guard` — Zoth Thermal Guard (`daemon`, UP system)

- **Roster:** `#157` · Service/Daemon · `daemon` · UP (system) ·
  `zoth-thermal-guard.service` (standing unit — never touched, restarted,
  or written to by the audit; code fixes deploy on its next natural restart)
- **Surface audited:** `zoth-os/.../usr/local/bin/zoth-thermal-guard`
  (98-line intel_pstate/RAPL governor), byte-identical to live; live
  state read-only (`sensors`, sysfs, unit)
- **Baseline:** `8.40 / 10` (`NEEDS FIX`) → **Final:** `9.30 / 10`
  (`9.6 / 9.0 / 9.5 / 9.0 / 9.5`) — **`PASS`**
- **Tests:** `5 / 5` green, new `zoth-os/tests/test_zoth_thermal_guard.py`
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Live unit verified read-only: `active (running)` 3 days, governor
  demonstrably working (clamped to 50%, `no_turbo=1`, package 66–70°C).
- **P1 fixed:** sensor failure defaulted BOTH temps to a fake-cool
  `50.0` → a dead `sensors` binary meant "restore to 75%" while blind.
  `get_temps` now returns `None` per unreadable sensor and blind cycles
  hold the last clamp (`continue`, never restore). Subprocess also
  gained `timeout=5`.
- **P2 fixed:** `TEMP_CEILING_PCH` was defined but never used (PCH was
  compared against the package ceiling) → per-sensor hot/cool gates.
- **P2 fixed (found by the new test, real bug):** the PCH regex only
  allowed ONE line between the chip name and the temp, but `sensors`
  puts it TWO lines down — PCH never parsed on this exact hardware
  (always fell back to the default). Regex now spans lines boundedly;
  verified against live output: `(66.0, 67.0)`.
- **P3 fixed:** bare `except:` → `except Exception`; sysfs write
  failures now hit stderr (journal-visible) instead of vanishing.

## L2 — User (9.0/10)

- No interactive surface (3s governor loop); correct behavior observed
  live in sysfs rather than driven.

## L3 — Engineer (9.5/10)

- 5 committed tests: real-shape parse, blind-sensors → `(None, None)`,
  partial-parse retention, static pins (no bare except, PCH ceiling in
  loop, hold-on-blind, timeout), live governor-state sanity (clamp
  range, turbo flag). The dead-regex catch is the suite earning its keep.

## L4 — UI Proof (9.0/10)

- Governor daemon: no UI/HTTP surface (terminal evidence only — unit
  state, `sensors`, sysfs, live parse). Honestly capped.

## L5 — Readability (9.4/10)

- Fix sites carry fail-safe rationale comments; report records the
  exact live readings that motivated each change.

## Files changed (pushed `0ae6af9c` to `NullAITech/zoth-os`, gate PASS)

- `config/includes.chroot/usr/local/bin/zoth-thermal-guard` — fail-safe
  sensors, per-sensor ceilings, working PCH regex, visible write errors.
- `tests/test_zoth_thermal_guard.py` — new, 5 tests.

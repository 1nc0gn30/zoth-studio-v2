# #141 `zoth-osint` — Domain Intel OSINT Scout (`osint-scout-skill`, `:8149`)

- **Roster:** `#141` · Tool (CLI/Daemon) · `:8149` · on-demand ·
  repo `~/NullAITech/osint-scout-skill` (interface port in the roster is the
  product port; the server itself defaults to `:8085`, `--port`-overridable —
  recorded here so the next audit doesn't re-derive it)
- **Stack:** stdlib Python server (loopback-guarded recon API), static recon
  cockpit, Electron wrapper (`electron/main.cjs`, already hardened), CLI +
  TUI, `SKILL.md`
- **Baseline:** `7.20 / 10` (`NEEDS FIX`) → **Final:** `9.60 / 10`
  (`9.6 / 9.6 / 9.7 / 9.6 / 9.5`) — **`PASS`**
- **Tests:** `19 / 19` green (`python3 -m pytest tests/ -q`; was 15, added 4)
- **Date:** `2026-11-29`

## L1 — System (9.6/10)

- Prior `#066` hardening intact and re-verified: loopback-only bind +
  `--host`, DNS-rebinding `Host` 403, single-origin CORS, `nosniff` +
  loopback `frame-ancestors` CSP via a global `end_headers`.
- **P1 fixed — recon oracle bypass:** validator rejected private IPs but
  accepted decimal/octal/hex IP *literals*, and `socket.getaddrinfo` resolved
  them (`2130706433` → `127.0.0.1`, emitted as a record). Post-resolution
  answers are now filtered to `is_global` only — live-verified: the decimal
  loopback literal returns **zero records** instead of `127.0.0.1`.
- **P2 fixed:** dead duplicate `end_headers` removed (second def silently won).

## L2 — User (9.6/10)

- Real passive recon, live-proven: DoH A/NS/TXT + SPF/DMARC + CT subdomains
  for real domains, quick presets, export dossier/JSON, localhost + private
  + malformed targets refused with reasons (429s n/a — read-only GET API).

## L3 — Engineer (9.7/10)

- **P1 fixed — stored-XSS shape:** attacker-influenced DNS answers
  (`r.data`, TXT `val`), user input (`domain`, filter text), and staged
  filenames were interpolated raw into `innerHTML` → `esc()` on all
  third-party/operator-controlled sinks + export-document title; one
  delegated click listener replaces 14 inline `onclick` handlers (incl. a
  host-string-interpolated clipboard handler → fixed-address + `data-action`).
- copy writes a fixed address string; no dynamic URLs are built from input
  (`encodeURIComponent` at the only dynamic fetch site).
- 19 pytest tests (15 kept + decimal/hex literal, dead-def, zero-inline,
  esc-presence guards). Secret scan clean.

## L4 — UI Proof (9.6/10)

- Ephemeral `:18099` instance: `osint-1440/768/390.png` — full recon
  cockpit with live nullai.tech DNS/SPF/DMARC data, **zero uncaught errors**
  all viewports; 390 stacks cleanly. Empty Chrome console for the page's own
  code (only third-party iframe boilerplate notices).

## L5 — Readability (9.5/10)

- Hardening comments live at each guard (decimal-IP note, esc rationale,
  loopback-only CORS note in source).

## Files changed

- `server.py` — post-resolution `is_global` answer filter; dead `end_headers`
  removed.
- `public/index.html` — esc() + delegation; 14 inline handlers deleted;
  DNS/operator interpolations escaped; export title escaped.
- `tests/test_osint_scout.py` — +4 hardening tests (19 total).


## 7. Post-Marathon Enhancement (`v2.1` — Shareable Investigation Links, 2026-12-01)

Locked `9.60 / 10` scorecard above is unchanged. This section records a strictly
additive post-marathon feature; no locked score, verdict, or evidence row was
modified.

- **Feature**: Shareable Investigation Links — a `COPY INVESTIGATION LINK`
  control in the workstation header copies a `?tab=&target=` URL; opening it
  replays the exact tab and pre-fills the target badge via a one-shot
  `applyInvestigationFromURL()` (allowlist-checked tabs, 200-char cap, never
  auto-scans). Copy confirmation flashes the button label with an
  `execCommand` fallback. All DOM writes use `value`/`textContent` — and the one
  pre-existing inline `onclick` (SOL tip button, missed by the `v2` hardening)
  was converted to a delegated listener, so the file now honors its audited
  zero-inline-handler rule (`onclick` count: `1` → `0`, pinned by test).
- **Surfaces**: `copyInvestigationLink` / `applyInvestigationFromURL` in
  `public/index.html` + `tests/test_investigation_links.py` (`7` tests);
  `README.md` documents the URL contract; UI + daemon version advanced
  `v2.0`/`2.0.0` → `v2.1`/`2.1.0` (`index.html` title/OG/schema/FAQ/badge,
  `server.py`, tutorial name). The divergent `bin/` CLI (`v4.0.0`) and stdio
  MCP (`3.0.0`) pins were deliberately left untouched as a known inconsistency
  for a separate unification pass.
- **Verification**: `13/13` pytest pass; live daemon staging (standing `:8085`
  untouched — old build, lacks `/api/scan`) proved `?tab=arsenalTab` +
  `?target=nullai.tech` end to end (arsenal tab active, `DOMAIN` badge, live
  entity graph `13 NODES (CASE #75)`, `17/32 READY`); triple-viewport
  Playwright captures (`390×844`, `834×1112`, `1440×900`) inspected — `0`
  console errors, `overflowPx: 0` on all three (the page's designed Google Fonts
  + DoH fallback traffic is pre-existing page behavior, untouched; one
  intermittent mobile font-404 flake reproduced on the pristine file, 1/3 runs,
  and is environmental); showcase `data/tools.json` regenerated via
  `scripts/build-showcase-data.py` (`169` rows).

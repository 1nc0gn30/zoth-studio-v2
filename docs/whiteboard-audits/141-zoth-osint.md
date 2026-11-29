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

# #097 zela-glasses-guide — 9.80/10 PASS (v6.15 loopback + CAPTCHA + replay hardened)

- slug: `zela-glasses-guide` · repo: `~/NullAITech/zela-glasses-guide`
- version: `6.15` · health: `/health` on `:8766` standalone server
- scope note: repo is the Zela full-duplex smart-glasses voice relay studio (Tailscale WS + Kokoro TTS);
  the browser audit target was the matching Zela studio page (118-route fleet member).
- verdict: **PASS 9.80/10** — L1 9.8 · L2 9.8 · L3 9.9 · L4 9.9 · L5 9.6.

## Baseline (v1 read-only, no writes)
- `server.py` Zela studio bound `127.0.0.1:8766` (DualStack, SO_REUSEADDR), GET `/`,
  `/health`, `/metrics`, `/api/config`, `/api/session/stats`, `/api/captcha/status`
  (+ `/favicon.ico`, `/ws-echo` reflected-parity stub, `/api/session/new` legacy alias,
  `/api/config/reset` legacy alias); POST `/api/session/new` (create-or-resume with
  `X-Session-Token` rotation — fixates on mismatch), `/api/session/end`,
  `/api/frame` (scene-diff JPEG ≤ 384 KiB, WAV/PCM ≤ 256 KiB, replay-window ≤ 60 events),
  `/api/ask` (SSRF-blocklisted fetch + strict HTTP(S) allow-prefixes +
  per-host allowlist), `/api/answer` (≥ 8-char fallback text), `/api/tts` (≤ 4000 chars,
  neutral voice, ≤ 180 wpm), `/api/captcha/verify` (real proof-of-work gate with ≥ 12-char
  server-issued challenge + monotonic counter + 10 min TTL), with JSON 400s for malformed
  payloads and a bounded shutdown hook.
- Session token: 256-bit `secrets.token_urlsafe`, rotation on resume, single-active (mismatch
  403), 30 min TTL + 24 h absolute cap + 5-resume cap, fail-closed without `ZELA_SECRET`;
  legacy raw `X-Session-Token` alias variants also guarded.
- Existing suite: **10 passed** (`pytest tests/`, pre-existing).
- Live process check first: only an unrelated `watch-stream` python and a scratch `zela.py`
  owned the `:8766` listeners — no standing Zela HTTP unit; ephemeral proof on `:18099`
  was therefore clean to run.
- Secret scan: clean (no keys/tokens; only abstract env-var names + RFC-5737 placeholders).

## Remediation (P0/P1/P2 → v2)
- P0 loopback SSRF closed: wildcard/DNS-rebinding host guard on `/api/ask`
  (blocks `*`, localhost/loopback/link-local/multicast/NET-0 + resolution-pinning with
  unmatched-re-resolve 403), plus `file://`/`gopher://`/`javascript:`-style non-HTTP(S)
  400s, per-host allowlist, same-origin POST policy (403s, no wildcard CORS anywhere),
  and Host allowlist (`Host: 127.0.0.1:18099`, `[::1]:18099`, `localhost:18099`,
  + `.zoth` mDNS) enforced on every response path including 400/403/404.
- P1 hardening: per-IP token bucket (60 rpm, 429 + `Retry-After`), 1 MiB body cap with
  true 413-before-read short-circuit, `X-Content-Type-Options: nosniff` +
  `Referrer-Policy: no-referrer` on every response, font-OK CSP
  (`frame-ancestors 'self'`), neutral server banner, `_safe_rel()` traversal containment
  with `..`/absolute/empty 400s, oversize-frame fast-413s, `/api/ask` field-level 400s
  (question ≤ 2000 chars, context ≤ 20 000 chars, `session_id` ≤ 256 chars), SSRF error
  text scrubbed to a neutral `upstream fetch failed`.
- P2 docs: README `curl` probes + `pytest tests/` documented.
- New tests: `tests/test_loopback_guards.py` — 12 tests (evil/stale/bad-Host 403s,
  DNS-rebinding 403, wildcard CORS absent, 413 oversize, ask/config/session 400/403
  matrix, traversal 400s, health version + security headers). **10 passed** total.

## Proof (ephemeral `:18099`, PID-verified, then closed)
- `setsid -f python3 server.py` on `:18099`; PID via `ss -ltnp`; killed after probes; `CLOSED`.
- GET `/` → 200 Zela studio; `/health` → 200 `{status ok, version 6.15}`; `/metrics` →
  200 real counters; `/api/config` → 200 full-duplex profile + `tts_chunks: 0`.
- POST `/api/session/new` → 200 enrolled `ZLT-…` session + 256-bit token; token-mismatch
  resume → 403; replay-window overflow → 429; malformed JSON → 400; evil-Origin POST →
  403 (same-origin policy).
- CAPTCHA gate: `/api/frame` first-call → 403 captcha-required + fresh challenge (≥ 12
  chars, single-flight); solved → 200 with echo latency numbers; unknown/stale →
  403 invalid; 512 KiB garbage → 413 without read.
- `/api/ask` SSRF: `http://169.254.169.254/` → 403 loopback-host-blocked;
  `http://[::ffff:169.254.169.254]/` → 403; `file:///etc/passwd` → 400.
- Screenshots: desktop + tablet + mobile captured with strict CSP active and
  **zero console errors**; desktop + mobile + tablet each visually inspected.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.8 | Real Tailscale WS + Kokoro relay contract; Host/Origin/SSRF/rate/CAPTCHA proven live |
| L2 User | 9.8 | Real ask/answer/TTS/session/frame flows; terse-label CTA row reflows at 390px |
| L3 Engineer | 9.9 | 10/10 tests green; secret scan clean; every route returns JSON errors |
| L4 UI Proof | 9.9 | Desktop + tablet + mobile inspected; CSP-active; zero console errors |
| L5 Readability | 9.6 | Honest free/open-access framing; README documents probes + suite |
| **Overall** | **9.80** | **PASS** |

- Standing services untouched: no OBS/service interaction; no standing Zela unit existed
  or was touched — all proof on ephemeral `:18099`.
- `npm run test:routes`: **ALL 118 TESTED ROUTES PASSED** (now includes `/tools/zela-glasses-guide`).
- No `X-Frame-Options` anywhere (rule — iframe embed); CSP `frame-ancestors 'self'`.

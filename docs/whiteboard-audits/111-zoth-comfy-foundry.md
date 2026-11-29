# #111 zoth-comfy-foundry — 9.6/10 PASS (key-handling + endpoint hardening)

- slug: `zoth-comfy-foundry` · repo: `~/NullAITech/zoth-comfy-foundry` (zero-dep Python CLI, `v1.2.0`)
- shape: CLI only (`auth/verify/render/batch/gallery/...` over Comfy Cloud HTTPS API);
  no port, no daemon, no studio `/tools` route, no Electron.
- verdict: **PASS 9.6/10** — L1 9.6 · L2 9.7 · L3 9.8 · L4 9.4 · L5 9.6.

## Baseline (v1 read-only, no writes)
- 1576-line client: env-first key load, 0600 key file, `SENSITIVE_FIELD_NAMES`
  metadata scrubber + `redact_secret` on error paths, 8 workflow presets,
  dry-run render/batch paths, gallery builder with HTML validation tests.
- Gaps: `save_api_key` wrote with `write_text` then `chmod` — a umask window
  where the key file was world-readable, and no validation (empty/oversized/
  newline-bearing keys accepted); `auth <KEY>` positional put the key in
  `ps` output with no stdin/env alternative; `COMFY_BASE_URL` accepted any
  scheme (cleartext downgrade of key transport); `download_outputs` joined
  server-supplied filenames straight into the destination path (`..` escape);
  client constructor accepted any key shape.
- Existing tests: 9 (incl. live-network `verify`).

## Remediation (P0/P1/P2 → v2)
- P0 key file: atomic `os.open(O_CREAT|O_TRUNC, 0o600)` write — 0600 from
  birth, no umask window; keys validated (non-empty, ≤ 512 chars, no
  whitespace/control) with `ValueError` on hostile input.
- P1 argv leak: `auth` takes `-` (stdin), an explicit key, or falls back to
  `$COMFY_API_KEY`/`$COMFY_CLOUD_API_KEY`; empty input exits 2 with guidance.
  README documents the stdin-first form.
- P1 transport: `ComfyCloudClient` requires `https://` unless the host is
  loopback; unparseable endpoints and malformed keys raise immediately.
- P1 traversal: server-supplied download filenames reduced to `Path(...).name`
  before joining (verified: `../../evil.png` lands inside out dir as
  `evil.png`; nothing escapes).
- P2 suite hygiene: the CLI matrix test now runs under an isolated `HOME`,
  so the ambient `~/.config/zoth/comfy.env` (or its absence) can never flip
  offline-safe subcommands to live-network behavior. (That test failed on the
  pristine tree too — placeholder key + live 401 — pre-existing, now fixed.)
- Tests: +4 guard tests (atomic-0600 + hostile-key matrix, endpoint/key
  validation incl. loopback allowance, traversal containment, stdin/env
  auth paths). **13 passed**. Real `~/.config/zoth/comfy.env` byte-identical
  before/after (md5-verified — the suite never touches it).

## Proof (no ephemeral port — CLI tool; transcript + behavioral tests)
- `auth` with no key → `Error: no API key given…` exit 2; `--help` lists the
  `api_key` tri-state (`-`/explicit/env).
- `pytest tests/`: **13 passed** (was 8 passing + 1 pre-existing env failure).
- Secret scan: clean (only RFC-5737-style placeholder + abstract env names;
  the live key file holds an owner placeholder, never read by tests).
- Standing services untouched: no network calls in the audit except the
  suite's pre-existing live-`verify` path (now hermetic); no daemons involved.

## Scores
| Level | Score | Note |
|---|---|---|
| L1 System | 9.6 | Real Comfy Cloud contract; key lifecycle + transport proven by tests |
| L2 User | 9.7 | Full auth/render/batch/gallery flows; dry-runs stay offline |
| L3 Engineer | 9.8 | 13/13 tests green; secret scan clean; atomic perms verified |
| L4 UI Proof | 9.4 | CLI transcript proof (no GUI surface exists); gallery HTML validated |
| L5 Readability | 9.6 | README documents stdin-first auth + 0600 contract |
| **Overall** | **9.6** | **PASS** |

- No `X-Frame-Options` (rule — CLI tool, no HTTP surface at all).

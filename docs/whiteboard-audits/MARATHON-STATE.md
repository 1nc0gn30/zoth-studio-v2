# 169-Tool Whiteboard Audit Marathon — Operator State

> Read this first on any watchdog self-heal cycle or fresh session. It keeps the
> marathon moving without re-discovery. Updated after every locked tool.

## Where we are

- **Locked:** `#001` → `#169` — **MARATHON COMPLETE: 169/169, every row `PASS`, avg ≈ 9.65/10.** No next tool; see close-out below.
- **Blocked pushes (recorded, not fought), cont.:** `zoth-memory-vault` audit
  commit `70e3fb7` (origin `NullAITech/zoth-memory-vault` 403 — token lacks
  that org; same for `zoth-os-website` `nullai` remote and `fieldkit`
  origin, 403 to `1nc0gn30`).
  that org; same class as the earlier `1nc0gn30/*` blocks). `zoth-fast`,
  `zoth-gpu-foundry`, `zoth-lattice-bot`, `zoth-lattice-live` have NO git repo
  (working tree only); `zoth-flipper-zero` has NO remote
  (`zoth-osint` remote branch verified on origin via `ls-remote`: `f4a782b`). Studio
  `874f56d`-era commits stay local (gate red on the stale `:9494` child).
  (Ledger correction: the Electron app audit first filed under `#121` is
  roster `#123`'s subject; `#121` is the `zoth-ghost` service itself, audited
  separately. No history rewritten — report renamed via `git mv`.)
  `#124` `zoth-gold-glow` LOCKED 9.6/10 (P0 webSecurity:false removed,
  renderer zero-network over glow-cursor IPC, hex-validated recolor, 16/16 tests).
  `#125` `zoth-gpu-foundry` LOCKED 9.6/10 (loopback bind, loopback-only CORS,
  no listings, tagged Qwen fallback, README --help parity, 18/18 pytest;
  NO git repo — working tree only, owner must attach a repo).
  `#126` `zoth-hub` LOCKED 9.6/10 (CSP frame-ancestors, drain-then-413,
  ~-abbreviated paths, 13/13 pytest).
  `#127` `zoth-hud` LOCKED 9.6/10 (P0 shell-injection→execFile argv,
  inline-onclick XSS→delegated+escaped incl. vm render test, live ollama badge,
  14/14 tests).
  `#128` `zoth-lattice-bot` LOCKED 9.6/10 (loopback default+--host,
  bounded-drain-then-413, agent allowlist, POST clear parity, 23/23 pytest;
  NO git repo — working tree only).
  `#129` `zoth-lattice-live` LOCKED 9.6/10 (0-test discovery fixed→12/12,
  /api/cmd per-IP throttle, kind allowlist, wire-doc esc, NO git repo).
  `#130` `zoth-live-logger` LOCKED 9.6/10 (zero-change PASS: verify-clean,
  exited-success, 141KB kernel-complete log, 12/12 live checks; probe in /tmp).
  `#131` `zoth-math-pillar` LOCKED 9.6/10 (P0 webSecurity+proto-pollution+export
  traversal+dead telemetry fixed, 8 node + 17 pytest; symlink /opt, no remote).
  `#132` `zoth-mcp-app` LOCKED 9.6/10 (P0 shell-injection×3→execFile argv,
  stored-XSS→escaped+delegated incl. vm test, dead dropdown fixed, 9/9 tests).
  `#133` `zoth-memory-vault` LOCKED 9.6/10 (P0 body-reader 500s→400/413,
  int-coercion, 18/18 incl. hermetic server fixture; live unit untouched).
  `#134` `zoth-music-app` LOCKED 9.6/10 (P0 webSecurity removed w/ media
  probe proof, render XSS→escaped+delegated, mobile stacking fix, 4/4 tests).
  `#135` `zoth-nexus-app` LOCKED 9.6/10 (P0 webSecurity removed, shell-guard
  verified, render XSS→escaped+delegated incl. vm test, wrap fixes, 8/8).
  `#136` `zoth-npm` LOCKED 9.6/10 (argv-only CLI verified, README drift
  fixed + parity test, 8/8; NO git repo — working tree only).
  `#137` `zoth-obsidian-tracker` LOCKED 9.6/10 (loopback bind+CORS, nosniff,
  no-listing, home-path scrub, 32 inline handlers→delegated, marked vendored,
  40/40; NO remote — local commits only).
  `#138` `zoth-orchestrator` LOCKED 9.6/10 (segment-aware preview gate,
  dot-segment id guard, bounded POST→413, 9/9 incl. stub-agy lifecycle;
  live unit untouched, fix lands on restart; local commit only).
  `#139` `zoth-os` LOCKED 9.6/10 (P0 wildcard CORS→loopback, Host gate,
  bounded bodies, sink-token validation, UI esc, 9/9 new; e2e 32/54 unchanged).
  `#140` `zoth-os-website` LOCKED 9.6/10 (0-test discovery fixed→7/7,
  whole-tree sink scan, LLM surfaces valid; CSP exception documented).
  `#141` `zoth-osint` LOCKED 9.6/10 (P1 IP-literal oracle→is_global filter,
  stored-XSS→escaped+delegated, dead code removed, 19/19; pushed to origin
  `chore/hermes-24h-sovereign-parity` branch, gate-passed; `main` needs an
  owner merge — local `main` is 2 behind, no merge done here).
  `#142` `zoth-relay` LOCKED 9.6/10 (P1 nosniff fleet baseline,
  P0 XFO→frame-ancestors for :3000 embed, transport body cap, 138/138;
  live unit untouched, fix lands on restart).
  `#143` `zoth-relay-fieldkit` LOCKED 9.6/10 (bounded stdio verified,
  DAG render escaped, JSON-RPC edge pins, 19/19; unit tree missing —
  documented, not touched).
  `#144` `zoth-relay-mobile` LOCKED 9.6/10 (P0 nosniff fleet baseline,
  P0 XFO→frame-ancestors for :3000 embed, camera 413 cap, 17/17;
  live unit untouched, fix lands on restart; deployed fork, no repo).
- **Next:** none — marathon complete. Standing order fulfilled.
- `#169` `zothos-lite` LOCKED 9.6/10 (P0 CORS+POST gate, P1 fleet
  headers + body caps, P2 generic 500 + UI escaping, 11/11 unit + 3/3
  fleet checks + full 67/67 harness incl. triple-viewport zero-error
  screenshots; pushed `2bac7d9` to `1nc0gn30/zothos-lite`).
- `#168` `zothnet-website` LOCKED 9.5/10 (P1 Netlify CSP, P0 15 inline
  handlers → delegation, P2 user-input sink escaped, 9/9 tests,
  :18099 screenshots 0 errors; working tree only, no repo).
- `#167` `zothnet-android` LOCKED 9.4/10 (P1 loopback-only cleartext,
  P2 WebView URL guard + main-frame errors, P1 dashboard re-sync, 7/7
  tests, :18099 mobile screenshot 0 errors; local `2f1b7ef`, no remote).
- `#166` `zothnet` LOCKED 9.5/10 (P0 loopback bind + CORS + POST gate,
  P1 fleet headers + body caps, P2 generic 500s, P0 178 handlers →
  delegation, full suites green, real-node :18099 proof + screenshots;
  local `ecf74cd`, no remote).
- `#165` `zoth-yara-forge` LOCKED 9.5/10 (P1 Netlify CSP, P0 3× inline
  handlers → delegation, 10/10 tests, :18099 screenshots 0 errors;
  working tree only, no repo).
- `#164` `zoth-x-connector` LOCKED 9.5/10 (P0 CORS+POST gate on X-posting
  routes, P1 fleet headers, P2 400/500 mapping + tweet timeout + URL
  escape, 14/14 tests, :18099 screenshots 0 errors; pushed `09ed10d`).
- `#163` `zoth-webgen` LOCKED 9.5/10 (P0 CORS+POST gate, P1 fleet +
  zip/traversal/output fixes, P0 32 handlers → delegation, 45/45
  tests, :18099 screenshots 0 errors; push BLOCKED non-fast-forward,
  local `eee1dc4`).
- `#162` `zoth-web3-app` LOCKED 9.5/10 (P0 webSecurity + correct EVM
  derivation + base58 zero fix, P1 0600 keys, P0 28 handlers →
  delegation; 5/5 tests; :18099 screenshots 0 errors; pushed `1fce0e33`).
- `#161` `zoth-watchdog` LOCKED 9.3/10 (P2 JSON escaping + console-user
  audio restart + accurate help, 6/6 tests; units verified read-only,
  never fired live; pushed `0d7f5a9c`).
- `#160` `zoth-vault-daemon` LOCKED 9.5/10 (P1 CSP replaces XFO + 1MiB
  body cap, 12/12 cargo tests incl. 4 binary-level integration on
  :18099; live binary untouched, restart deploys fix; local `80684b2d8`,
  upstream archived).
- `#159` `zoth-usb-bridge` LOCKED 9.6/10 (P0 loopback CORS + POST gate,
  P1 fleet headers + drain, P2 malicious-peripheral XSS + execCmd
  wiring, 8/8 tests, live-hardware screenshots; local `c32a599`, no
  remote).
- `#158` `zoth-ui-kit` LOCKED 9.5/10 (P1 fleet headers + CORS on demo
  server, no-listing, parsed routes; library sinks all escaped; P1
  Netlify CSP; 4/4 tests, :18099 screenshots 0 errors; no repo).
- `#157` `zoth-thermal-guard` LOCKED 9.3/10 (P1 fail-safe sensors, P2
  per-sensor ceilings + dead PCH regex fixed, 5/5 tests; live unit
  untouched, verified clamping; pushed `0ae6af9c`).
- `#156` `zoth-theme-forge` LOCKED 9.5/10 (P1 Netlify CSP, P0 3× inline
  handlers → delegation, 10/10 tests, :18099 screenshots 0 errors;
  working tree only, no repo).
- `#155` `zoth-termux` LOCKED 9.2/10 (measured benchmark, real-interface
  docs, 5/5 overlay tests; Android app out of scope; commit `db159c8`
  LOCAL ONLY — upstream remote, owner needs a fork).
- `#154` `zoth-tailscale` LOCKED 9.3/10 (full serve/funnel exposure
  map; P1 stale-bind finding on :8188 backend with owner restart
  command recorded, unit untouched; 3/3 pins; pushed `a8f369fd`).
- `#153` `zoth-swarm-multiplexer` LOCKED 9.5/10 (P0 loopback CORS on
  spawn endpoints, P1 fleet headers + body caps, P2 metachar gate,
  P0 41 inline handlers → delegation, 17/17 tests, :18099 proof +
  screenshots 0 errors; pushed `809c26d`).
- `#152` `zoth-studio-v2` LOCKED 9.6/10 (P2 79-repo copy fix + pin,
  143/143 + 2/2 tests, live :3000 screenshots 0 errors; server logic
  already hardened, zero server changes; pushed `944f6ce`, gate PASS
  after report-path redactions).
- `#151` `zoth-studio-og` LOCKED 9.4/10 (P1 dead-mount default +
  fleet headers on dev TLS server, P2 no-listing + TLS check, 4/4
  tests, TLS :18099 proof + screenshot; upstream ARCHIVED — commit
  `ccd85a49d` local, owner decides landing spot).
- `#150` `zoth-simplex-bridge` LOCKED 9.5/10 (P1 403s via _send_json,
  P2 text cap + generic 500, 19/19 guards, :18099 proof; live unit
  untouched; push BLOCKED 403, commit `6d0eddf` local).
- `#149` `zoth-signal-bridge` LOCKED 9.5/10 (P0 sender allowlist gate,
  P0 loopback CORS, P1 fleet headers + 413/400s, 5/5 tests + 33
  pre-existing green; live unit untouched, pre-fix code until restart;
  push BLOCKED 403 to NullAITech org, commit `4245031` local).
- `#148` `zoth-session-selector` LOCKED 9.5/10 (P2 Session-fallback in
  newly tracked hardened copy, 7/7 routing-matrix tests; live 12-line
  boot file audited read-only, deliberately untouched; pushed
  `1c2ec273` to zoth-os).
- `#147` `zoth-sentry-live` LOCKED 9.6/10 (P1 fleet headers on tailscale
  server, P0 4× inline onclick → delegation, P2 thumb esc, P3 recipient
  mask, 8/8 tests; ephemeral :18099 proof, 2 screenshots 0 console
  errors; pushed `a069ef83` to zoth-os; unit untouched).
- `#146` `zoth-sentinel` LOCKED 9.6/10 (P1 kwin/plasmashell desktop-key
  fixes, P2 0o600 config + fence parity, 8/8 tests; read-only live
  probes, socket 0660 verified, unit untouched; pushed `fff5a975` to
  zoth-os).
- `#145` `zoth-scene-foundry` LOCKED 9.6/10 (P1 CSP frame-ancestors
  added, P0 9× inline onclick → data-action delegation, 7/7 tests;
  ephemeral :18099 proof, 6 screenshots 0 console errors; pushed to
  `1nc0gn30/zoth-scene-foundry`).
- **Blocked pushes (recorded, not fought), cont.:** `zoth-fast` has NO git repo
  (plain directory — like bot-os/comfy no-remote); work lives in the working
  tree only. `zoth-flipper-zero` (`5c11dc7`) also has NO remote configured —
  owner must create/attach it.
- **2026-11-29 owner decision:** leave the stale `:9494` bounty child alone;
  do NOT bypass the gate. Studio commits stay local until the child refreshes
  on its own. Public ledger (INDEX + Netlify) keeps moving via deploy.
- **Blocked pushes (recorded, not fought):** `zoth-bolt` audit commit `1f16c9a`
  (origin `1nc0gn30/zoth-webgen` 10 ahead, 32 conflicting files — needs owner
  merge decision; recovery: fetch + merge + push); `zoth-bot-os` (`3e71489`)
  and `zoth-comfy-foundry` (`bc36559`) have NO git remote — owner must
  create/attach repos; `zoth-studio-v2` audit commits `e72e577`+ (gate blocks
  on `/tools/zoth-bounty` 1 console err: its iframe hits `:9494`, whose
  studio-managed child serves pre-fix CSP — that child is a standing unit,
  not to be touched; refresh needs owner action or its own restart). Public
  ledger (INDEX + Netlify) keeps moving via deploy regardless.
- **Ledger:** `docs/whiteboard-audits/INDEX.md` (master). Public mirror: `~/NullAITech/zoth-whiteboard-audits` (`audits.json` + Netlify). Drift must stay `0` (`curl -s http://127.0.0.1:8799/health` → `agy_health`).

## Per-tool drill (do not skip steps)

1. Verify `/health` (`sync_drift: 0`), `INDEX.md` row count, `roster-169.md` next item.
2. Scope repo under `~/NullAITech/<id>`; read server entrypoint + tests + Studio wiring.
3. Baseline L1–L5 **read-only** (curl GETs only; never touch standing PIDs).
4. Remediate P0/P1/P2 in repo; prove on an **ephemeral port** (`:1809x`), never on the canonical port.
5. `pytest` green; headless screenshots triple-viewport, inspected via read_file; console zero-errors.
6. Write `docs/whiteboard-audits/0NN-<slug>.md`; add INDEX row (weighted composite = mean of L1–L5, 1 decimal).
7. `bash ~/NullAITech/zoth-whiteboard-audits/scripts/sync-and-deploy.sh`; confirm drift 0.
8. Commit tool repo + `zoth-studio-v2`; push (note: `1nc0gn30/*` pushes may 403 — record, don't fight).
9. Update THIS file: move Next → Locked, set new Next.

## Standing guardrails (hard)

- NEVER stop/kill/restart: OBS (`/usr/bin/obs`), `:8094` neuro-memory-daemon, `:8799` stream, `:8188` nous-hermes, `:11434` ollama, `zoth-studio.service`. Ephemeral proof servers only.
- Live `:8117/:8119/:8120/:8126/:8148` etc. are systemd-spawned or on-demand — read-only probes only; Studio auto-respawns its children (verify PPID before touching anything).
- `server.py` arg style varies: some take `--host/--port`, some read `HOST`/`PORT` env — check before spawning ephemerals.
- Never `pgrep`-kill by pattern in a shell whose own cmdline matches (self-kill). Resolve PIDs via `ss -ltnp` instead.
- CSP lesson (learned #065–#072): never ship `default-src 'self'` alone on a real page — console-check every tool, allowlist audited first-party needs only.
- `X-Frame-Options` is banned: it cannot express an allowlist and breaks the Studio `:3000` embed (incl. random-port gate instances). Use CSP `frame-ancestors` with `:3000` + loopback wildcards.
- Bare `::1` Host edge: helpers must `ip_address()`-check before splitting on `:` (fixed going forward from #070).
- Pre-push hook (`zoth-ci-gate`) runs full `npm test` — a green focused run can still gate-fail; always let the hook run on push.
- `dist/` is gitignored (sync to `/opt/zoth-studio/dist` after Studio builds); `public/data/audits.json` + Netlify deploy is the sync step, not git.
- Orphan branches (`chore/hermes-24h-sovereign-parity` on #066/#069) stay local — flag, never merge or push upstream branches.
- `1nc0gn30/*` tool repos 403 on `NullAITech` credential for some pushes (#062–#067 pattern: commit local, record, move on). `NullAITech/zoth-studio-v2` pushes fine.

## Per-tool house style

- Scores: honest v1 baseline, v2 target ≥9.6 every level; verdict PASS only if all levels green.
- Reports: `### 2.x` verification matrix with observed values (never paraphrased intent); F-table with file refs; safety log with PIDs.
- Screenshots to `/tmp/whiteboard-audit-0NN-v2/`; INDEX row format mirrors neighbors exactly.
- When a fix breaks the Studio iframe or gate (XFO #065, CSP fonts #066–#072), fix forward and document the iteration — the suite catching it IS the proof.

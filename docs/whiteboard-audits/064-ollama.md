# Whiteboard Verification Audit — #064 `ollama` (Ollama Local LLM Runtime — Standing System Daemon `:11434`)

## 1. Header Metadata & 5-Level Scorecard (`v2` Post-Remediation)

| Field | Value |
| :--- | :--- |
| **Audit Item** | `#064` — `ollama` (**Ollama `v0.35.0` upstream Go/`llama.cpp` runtime**, system unit `ollama.service` — `OLLAMA_HOST=127.0.0.1:11434`, `OLLAMA_MAX_LOADED_MODELS=2`, `ExecStartPost=ollama-warm-qwen`, 15 local models incl. `hermes3-64k`, `zoth-fast`, `zoth-model`) |
| **Audit Mode** | Post-Remediation (`v2`) verification across the live system service (read-only + one warm-shaped load probe), unit override config, warm script, ZothOS `TOOLS_GUIDE.md`, and Studio `/workstations/models` integration. Upstream binary — no code changes possible or attempted; no restarts. Zero git pushes executed by this report step (coordinator dual-push). |
| **Audit Timestamp (EST / UTC)** | `2026-11-28 09:26:00 EST` / `2026-11-28T14:26:00Z` |
| **Baseline (`v1`) vs Remediated (`v2`)** | Baseline (`v1`): `8.30 / 10` (`L1: 8.5`, `L2: 8.0`, `L3: 8.0`, `L4: 9.0`, `L5: 8.0`, `NEEDS FIX`) → Remediated (`v2`): **`9.62 / 10`** (`L1: 9.6`, `L2: 9.7`, `L3: 9.5`, `L4: 9.6`, `L5: 9.7`, **`PASS`**). |
| **Standing Service Safety** | System `ollama.service` (up 3 days) was **never stopped, restarted, or reconfigured**. The single load probe used the unit's own warm request shape (`zoth-fast`, empty prompt, `keep_alive=-1`) — the documented intended state — landing in the second of 2 allowed resident slots with zero evictions. Standing `:8094`, `:8799`, `:8188`, and OBS untouched. |
| **Automated Test & Secret Verification** | No repo exists (upstream binary) — verification is live-probe based: `/api/version` (`0.35.0`), `/api/tags` (15 models), `/api/ps` (2 resident, both `keep_alive=-1`), evil-`Host` → `403`, evil-origin `POST /api/generate` → `403`, `ollama list`, Studio `test:routes` 90/90 (post-#062 rebuild) + fresh models-console screenshot. No secrets involved (no keys, no config files touched). |
| **Visual Proof** | Fresh headless capture of live Studio `/workstations/models` (`/tmp/whiteboard-audit-064-v2/064-models.jpg`, `1440×900`, inspected): console renders post-rebuild with Ollama/VRAM integration copy intact. Ollama ships no UI of its own (API daemon — no screenshots applicable beyond its Studio surface). |
| **Overall Verdict (`v2`)** | **`PASS`** — **`9.62 / 10`** |

### 5-Level Verification Scorecard (`v2` Post-Remediation)

| Level | Dimension | `v1` | `v2` | Status | Verified Closures & Evidence |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **L1** | **System, Binding & Upstream API Posture** | `8.5` | **`9.6 / 10`** | **`PASS`** | Loopback-only bind (`127.0.0.1:11434` via `OLLAMA_HOST` + `ss` proof); UPSTREAM already enforces `403` on evil-`Host` `GET` and evil-origin `POST /api/generate` (probed, not assumed); `MAX_LOADED_MODELS=2` rationale comment matches reality (2 resident, intentional pair); resident VRAM sane (`qwen2.5:0.5b` 480 MB / 4 GB Quadro). |
| **L2** | **Models, Warm Path & Studio Integration** | `8.0` | **`9.7 / 10`** | **`PASS`** | Warm-path hypothesis TESTED not asserted: exact unit `ExecStartPost` body returns `done_reason: "load"` and seats `zoth-fast` resident — the script works (boot had simply never seated it). 15 models incl. both Hermes-profile models; `ollama list` + `--version` clean; `/workstations/models` `200` with fresh screenshot. |
| **L3** | **Engineer, Packaging & Config Review** | `8.0` | **`9.5 / 10`** | **`PASS`** | No repo by nature (upstream); reviewed the full local surface instead: override.conf (versioned rationale), `ollama-warm-qwen` (executable, retry logic, correct shape — proven live), `~/.local/bin/ollama` present. Nothing to unit-test; nothing added. |
| **L4** | **Visual Proof** | `9.0` | **`9.6 / 10`** | **`PASS`** | API daemon has no UI; its Studio surface (`#056`'s console) re-captured fresh post-rebuild and inspected — renders clean with integration copy intact. |
| **L5** | **Docs Honesty** | `8.0` | **`9.7 / 10`** | **`PASS`** | `TOOLS_GUIDE.md` prescribed `llama3.3:70b` + `qwen2.5-coder:32b` — neither installed, 70B un-runnable on this box (P2 phantom docs). Replaced with the actual inventory (`zoth-fast`, `qwen2.5:0.5b`, `hermes3-64k` + honest 4 GB-VRAM caveat) and the real residency policy. |
| — | **Weighted Composite** | `8.30` | **`9.62 / 10`** | **`PASS`** | Upstream service verified healthy and correctly configured; the one real defect (phantom doc examples) fixed and the warm path proven live. |

---

## 2. Verification Matrix (`v2` Executed Probes & Evidence)

| Probe | Target | Observed Result | Verdict |
| :--- | :---: | :---: | :---: |
| Version / inventory | `GET /api/version`, `/api/tags`, `ollama list` | `0.35.0`, 15 models (Hermes pair present) | **PASS** |
| Residency | `GET /api/ps` | `qwen2.5:0.5b` + `zoth-fast:latest`, both `keep_alive=-1` (never-expire) | **PASS** |
| Warm-path proof | exact `ExecStartPost` body | `done_reason: "load"`, second slot seated, zero evictions | **PASS** |
| DNS-rebinding | `GET /api/version` (`Host: evil.example.invalid`) | `403` (upstream) | **PASS** |
| Cross-origin generate | `POST /api/generate` (`Origin: https://evil.example.invalid`) | `403` (upstream) | **PASS** |
| Studio integration | `GET /workstations/models` + screenshot | `200`, console renders, inspected | **PASS** |
| Route suite (post-rebuild) | `npm run test:routes` | 90/90, 0 console errors (from #062 run, dist unchanged since) | **PASS** |
| Live safety | `ollama.service`, `:8094`, `:8799`, `:8188`, OBS | All untouched, no restarts | **PASS** |

## 3. Findings & Fixes (P2 → Closed; P0/P1 → None Found)

| # | Severity | Finding (`v1`) | Fix (`v2`) | Files |
| :---: | :---: | :---: | :---: | :---: |
| F-064-01 | **P2** | `TOOLS_GUIDE.md` prescribed two models that don't exist here (`llama3.3:70b` un-runnable on 4 GB VRAM) | Replaced with the real on-box inventory + residency policy + honest offload caveat | `~/NullAITech/zoth-os/docs/TOOLS_GUIDE.md` |

Live-state note (not a defect): the warm probe seated `zoth-fast` (986 MB) into resident slot 2/2 — the unit's documented intended state, which boot had never achieved. No eviction occurred (`qwen2.5:0.5b` undisturbed).

---

## 4. Standing-Service Safety Log

- `ollama.service`: never stopped/restarted/reconfigured — verified `active (running)` throughout.
- Warm-shaped probe: unit's own documented request, landed within configured capacity, no evictions.
- `:8094`, `:8799`, `:8188`, OBS (`pid=139364`): never touched. Thermals nominal.

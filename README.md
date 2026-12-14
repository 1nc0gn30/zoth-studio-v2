<div align="center">

<img src="public/assets/zoth-studio-v2-hero.svg" alt="Zoth Studio v2 — Local-First Sovereign Agent Workstation & 87-Tool Registry" width="100%" />

<br />

# Zoth Studio v2

**Local-First Sovereign Agent Workstation, Loopback Supervisor & 87-Tool Repository Index**

[![Tools](https://img.shields.io/badge/Arsenal-87%20Verified%20Tools-101828?style=flat-square)](#core-subsystems--flagship-repositories)
[![Workstations](https://img.shields.io/badge/Workstations-45%20Suites-0F766E?style=flat-square)](#architecture--system-topology)
[![Routes](https://img.shields.io/badge/Prerender-178%20Static%20Routes-B45309?style=flat-square)](#verification--ci-gates)
[![License: MIT](https://img.shields.io/badge/License-MIT-15803D?style=flat-square)](LICENSE)

[Live Directory](https://zoth.nullai.tech) &nbsp;&middot;&nbsp; [Releases (v2.2.0)](https://github.com/NullAITech/zoth-studio-v2/releases/tag/v2.2.0) &nbsp;&middot;&nbsp; [Quickstart](#30-second-quickstart) &nbsp;&middot;&nbsp; [Subsystems](#core-subsystems--flagship-repositories) &nbsp;&middot;&nbsp; [ZothOS](https://github.com/NullAITech/zoth-os)

</div>

---

<table>
  <tr>
    <td align="center" width="25%"><strong>87</strong><br /><sub>Registered Tools (43 Browser/WebGPU · 44 CLI/Daemon/Hybrid)</sub></td>
    <td align="center" width="25%"><strong>45</strong><br /><sub>Workstation Suites</sub></td>
    <td align="center" width="25%"><strong>178</strong><br /><sub>Prerendered HTML Routes</sub></td>
    <td align="center" width="25%"><strong>127.0.0.1</strong><br /><sub>Zero-Telemetry Loopback</sub></td>
  </tr>
</table>

## What Zoth Studio v2 Is

Zoth Studio v2 operates in two cleanly separated modes with zero simulated widgets and zero cloud telemetry:

1. **Public Architectural Index (`https://zoth.nullai.tech`)** — Static, prerendered dossiers for all **87 registered tools** (`43` in-browser/WebGPU + `44` local CLI/daemon/hybrid across `85` unique GitHub repositories; `86` published + `1` local-sandbox `zothnet`) and **45 workstation suites** across **178 static HTML routes**, complete with exact `git clone` commands, `85` collision-free loopback ports, CLI/MCP invocations, JSON-LD Schema.org graphs, and downloadable desktop bundles.
2. **Local Loopback Supervisor (`127.0.0.1:3000`)** — Runs on ZothOS, Linux, macOS, or Windows to coordinate real local sockets, CLI binaries, PTY swarms, STDP memory (`:8094`), Vaelor DAG L1 (`:8140`), Swarm Multiplexer (`:8141`), ZothOS-Lite (`:8145`), Zoth Bot OS (`:8190`), Zoth AutoBot (`:8192`), and Zoth Civilization (`:9393`) across collision-free loopback ports (`:5173`–`:9995`).

---

## 30-Second Quickstart

```bash
git clone https://github.com/NullAITech/zoth-studio-v2.git
cd zoth-studio-v2
npm install
npm run build        # Vite 5 bundle + 178 static HTML routes + sitemap.xml
node server/serve.mjs --port 3000
# Open http://127.0.0.1:3000
```

Run the full verification & secret-scan suite before pushing:

```bash
npm test             # Registry gate, math/crypto ground-truth, deep-links & 125-route audit
bash tools/scan-secrets.sh
```

---

## Architecture & System Topology

```mermaid
flowchart LR
    subgraph UI["Zoth Studio v2 (React 19 · Vite 5 · Dual-Theme)"]
        Dir["87-Tool Registry<br/>(/tools & /arsenal)"]
        Dossier["45 Workstation Dossiers<br/>(/workstations/*)"]
        Intro["U+2800 Braille + Bayer 8x8<br/>Two-Shutter Aperture"]
    end

    subgraph Host["Local Loopback Host (127.0.0.1 Only)"]
        Srv["server/serve.mjs (:3000)<br/>Origin & Traversal Guarded"]
        Daemons["Core Daemons<br/>Memory :8094 · Bridge :8102 · Adytum :8135<br/>Vaelor :8140 · Swarm :8141 · AutoBot :8192 · Civ :9393"]
        CLIs["Standalone Repos & ZothOS CLIs<br/>~/NullAITech/* · /usr/local/bin/*"]
    end

    subgraph Build["Static AEO / SEO Output"]
        Pre["scripts/prerender.mjs<br/>178 Static HTML + JSON-LD"]
        Feeds["/api/tools.json · /api/workstations.json<br/>/llms.txt · /sitemap.xml"]
    end

    Dir --> Dossier
    Dossier --> Srv
    Srv --> Daemons
    Srv --> CLIs
    UI --> Pre --> Feeds
```

---

## Core Subsystems & Flagship Repositories

| Route | Subsystem | Port | Repository | Role |
| :--- | :--- | :--- | :--- | :--- |
| `/swarm` | **Swarm Multiplexer** | `:8141` | [`NullAITech/zoth-swarm-multiplexer`](https://github.com/NullAITech/zoth-swarm-multiplexer) | 21-PTY terminal multiplexer, swappable CLI harnesses & SSE telemetry |
| `/memory` | **Neuro-Memory Daemon** | `:8094` | [`NullAITech/neuro-memory-daemon`](https://github.com/NullAITech/neuro-memory-daemon) | STDP synaptic plasticity store, vector recall & Obsidian sync |
| `/hexstrike` | **HexStrike AI Terminal** | `:8138` | [`NullAITech/NullAI-HexStrike-AI-Terminal`](https://github.com/NullAITech/NullAI-HexStrike-AI-Terminal) | Defensive security auditing, CVE checks & MCP recon workflows |
| `/adytum` | **Adytum Planner** | `:8135` | [`NullAITech/adytum-alchemist-ai-workflow`](https://github.com/NullAITech/adytum-alchemist-ai-workflow) | 22-stage architecture planning gate & specification compiler |
| `/webgen` | **Zoth WebGen & Bolt** | `:8092` | [`NullAITech/zoth-webgen`](https://github.com/NullAITech/zoth-webgen) | Static site builder, AEO schema generator & local full-stack scaffold |
| `/zoth-os` | **ZothOS v3.4 & Lite v1.2** | `:8137` | [`NullAITech/zoth-os`](https://github.com/NullAITech/zoth-os) | Debian 13 KDE Plasma 6.3 workstation ISO & amnesic RAM-only OS |
| `/bridges` | **Sovereign Signal Bridge** | `:8102` | [`NullAITech/sovereign-agent-bridge`](https://github.com/NullAITech/sovereign-agent-bridge) | Encrypted WebSocket IPC, SimpleX mesh & `zoth-relay` (`:8765`) |
| `/voice` | **Voice Call & Likeness Desk** | `:8114` | [`1nc0gn30/agent-voice-call`](https://github.com/1nc0gn30/agent-voice-call) | Local Kokoro ONNX neural TTS, full-duplex audio & avatar sync |
| `/vaelor` | **Vaelor L1 Lattice** | `:8140` | [`NullAITech/zoth-os`](https://github.com/NullAITech/zoth-os) | Feeless account-lattice DAG ledger, PoUW compute & 17 MCP tools |
| `/consensus` | **Byzantine Quorum Guard** | `:8106` | [`1nc0gn30/agent-policy-auditor`](https://github.com/1nc0gn30/agent-policy-auditor) | Proposer/Skeptic/Auditor quorum & OWASP LLM policy verification |
| `/agora` | **Zoth Civilization v3.0** | `:9393` | [`1nc0gn30/zoth-civilization`](https://github.com/1nc0gn30/zoth-civilization) | Multi-agent autonomous society simulation with Hermes/Flash support |
| `/tools/zoth-bot-os` | **Zoth Bot OS v2.1.0** | `:8190` | [`1nc0gn30/zoth-bot-os`](https://github.com/1nc0gn30/zoth-bot-os) | Mobile-first PWA, Android APK & desktop multi-agent command deck |
| `/tools/zoth-autobot` · `/autobot` | **Zoth AutoBot v4.2.0** | `:8192` | [`1nc0gn30/zoth-autobot`](https://github.com/1nc0gn30/zoth-autobot) | Context-window governor, native AGY/Hermes/Muse auto-router, Bot Fleet Studio, Workspace Auto-Harvest, corpus backfill, 60fps showreel & 18 stdio MCP tools |

---

## Desktop Releases (`v2.2.0`)

Verified prebuilt packages are published on [**GitHub Releases (`v2.2.0`)**](https://github.com/NullAITech/zoth-studio-v2/releases/tag/v2.2.0) alongside [`SHA256SUMS.txt`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/SHA256SUMS.txt).

| Platform | Format | Download |
| :--- | :--- | :--- |
| **Linux (`x86_64`)** | AppImage | [`Zoth_Studio-v2.2.0-x86_64.AppImage`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/Zoth_Studio-v2.2.0-x86_64.AppImage) |
| **Linux (`x86_64`)** | Self-Extracting Installer | [`zoth-studio-v2.2.0-linux-x86_64.run`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/zoth-studio-v2.2.0-linux-x86_64.run) |
| **Linux (`x86_64`)** | Native ELF64 Binary | [`zoth-studio-linux-x86_64`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/zoth-studio-linux-x86_64) |
| **macOS (`Universal`)** | App Bundle (`.zip`) | [`Zoth_Studio-v2.2.0-macOS-universal.zip`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/Zoth_Studio-v2.2.0-macOS-universal.zip) |
| **macOS (`arm64`)** | Native Mach-O Binary | [`ZothStudio-macos-arm64`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/ZothStudio-macos-arm64) |
| **Windows (`x86_64`)** | Setup Installer (`.exe`) | [`Zoth_Studio-v2.2.0-windows-x86_64-setup.exe`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/Zoth_Studio-v2.2.0-windows-x86_64-setup.exe) |
| **Windows (`x86_64`)** | Native PE64 Binary | [`ZothStudio-windows-x86_64.exe`](https://github.com/NullAITech/zoth-studio-v2/releases/download/v2.2.0/ZothStudio-windows-x86_64.exe) |

---

## Verification & CI Gates

<details>
<summary><strong>Inspect the 4-stage CI pipeline & repository layout</strong></summary>

1. **Registry Integrity (`scripts/registry-check.py`)** — Validates parity across `public/api/tools.json` (`87` tools), `public/api/workstations.json` (`45` workstations), and `src/data/toolsData.js` with `85` unique loopback ports and `0` port collisions.
2. **Engine & Deep-Link Suites (`scripts/test-*-engine.mjs`, `scripts/test-aeo-vocabulary.mjs`, `scripts/test-zothnet-mixnet-engine.mjs`)** — Deterministic unit tests covering Schema.org vocabulary linting, ZothNet Sphinx mixnet circuits, Shannon entropy, RFC 7519 WebCrypto JWT verification, WCAG contrast, PWA installability, and deep-link mirror byte-parity.
3. **Loopback Server Security (`scripts/test-serve.mjs`)** — Asserts path-traversal blocking, cross-origin launch rejection (`403`), and `X-Content-Type-Options: nosniff`.
4. **125-Route Headless Hydration (`scripts/test-routes.mjs`)** — Verifies prerendered HTML shells & live React hydration with `0` console errors, plus Gitleaks secret scanning (`tools/scan-secrets.sh`).

```text
zoth-studio-v2/
├── public/api/           # Canonical tools.json (87) & workstations.json (45)
├── public/sitemap.xml    # Synchronized 178-route sitemap + llms.txt
├── scripts/              # prerender.mjs, registry-check.py & unit/deep-link test suites
├── server/               # serve.mjs loopback supervisor (:3000)
├── src/components/tools/ # Interactive God-Mode tool workstations
├── src/motion/           # U+2800 Braille + Bayer 8x8 two-shutter IntroDirector
├── src/utils/            # Pure client-side engines (AEO, crypto, WCAG, mixnet, deep-links)
└── tools/scan-secrets.sh # Pre-push Gitleaks secret gate
```

</details>

---

## Open-Access Policy & Attribution

Every repository, CLI tool, and workstation in the Zoth Studio ecosystem is **100% free and open-source** under MIT — zero paywalls, zero license gates, zero telemetry.  
Optional patronage: [Buy Us a Coffee](https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X).

Engineered by **Neal Frazier Tech** ([@1nc0gn30](https://github.com/1nc0gn30)) &bull; **NullAI Platform** ([nullai.tech](https://nullai.tech)) &bull; Mirrors: [NullAITech/zoth-studio-v2](https://github.com/NullAITech/zoth-studio-v2) &middot; [1nc0gn30/zoth-studio-v2](https://github.com/1nc0gn30/zoth-studio-v2).

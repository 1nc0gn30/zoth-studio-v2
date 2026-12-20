/**
 * Zoth Studio v2 Central Site & SEO/AEO/AX Configuration
 * Used for runtime metadata, structured JSON-LD schemas, and prerendered static indexing.
 */

import { microTools } from '../data/toolsData.js';
import { workstations } from '../data/workstations.js';
import { mathPillars } from '../data/mathPillars.js';
import { FAQS_DATA } from '../data/faqsData.js';

export const siteConfig = {
  name: 'Zoth',
  legalName: 'Neal Frazier Tech • NullAI Platform',
  url: 'https://zoth.nullai.tech',
  tagline: 'Build with AI on your own machine — by NullAI',
  description: `Zoth is NullAI's local-first AI workspace for building projects with tools, agents, memory, and devices on your own hardware. Start in a browser, continue on your computer, boot a dedicated workstation (ZothOS), or carry a temporary USB session (ZothOS Lite).`,
  author: 'Neal Frazier Tech (@1nc0gn30) • NullAI Platform',
  twitterHandle: '@1nc0gn30',
  githubUrl: 'https://github.com/NullAITech/zoth-studio-v2',
  themeColor: '#08080B',
  accentColor: '#D4AF37',
  ogImage: 'https://zoth.nullai.tech/brand/zoth-og.png',
  logoImage: 'https://zoth.nullai.tech/brand/zoth-icon-512.png',
  keywords: [
    'Zoth',
    'NullAI',
    'local-first AI workspace',
    'sovereign AI',
    'ZothOS',
    'ZothOS Lite',
    'ZothNet',
    'Zoth Studio',
    'FieldKit',
    '1nc0gn30',
    'Neal Frazier Tech'
  ],
  routes: {
    '/': {
      title: 'Zoth — Build with AI on your own machine | by NullAI',
      description: 'Start a project in your browser. Add local tools, agents, memory, and devices on your own hardware. Built by NullAI.',
      keywords: 'Zoth, NullAI, local-first AI workspace, ZothOS, ZothOS Lite, ZothNet, Zoth Studio, 1nc0gn30',
      type: 'website',
    },
    '/projects': {
      title: 'Projects — Zoth Workspace',
      description: 'Create and manage local-first projects in your browser, check theme contrast, generate PWA manifests, and export portable .zoth-project.json bundles.',
      keywords: 'Zoth projects, browser workspace, contrast guard, PWA manifest, portable project bundle',
      type: 'website',
    },
    '/get': {
      title: 'Get Zoth — Computer, Workstation & Temporary USB',
      description: 'Run Zoth on your existing computer, boot a dedicated ZothOS workstation, or start a RAM-only ZothOS Lite temporary USB session.',
      keywords: 'Get Zoth, download Zoth, ZothOS ISO, ZothOS Lite USB, npx @nullaitech/zoth',
      type: 'website',
    },
    '/devices': {
      title: 'Devices & Network — Zoth',
      description: 'Manage opt-in networking (ZothNet, Relay), dedicated and portable environments, mobile companions, spatial desktop, and FieldKit.',
      keywords: 'Zoth devices, ZothNet, Spatial Desk, FieldKit, Pixel Cast, opt-in mesh network',
      type: 'website',
    },
    '/brand': {
      title: 'Official Brand Kit — Zoth by NullAI',
      description: 'Download the official Zoth aperture-Z logo lockups, app icons, OpenGraph banner, color palette, and brand usage guidelines.',
      keywords: 'Zoth logo, Zoth brand kit, SVG logo, NullAI, aperture Z',
      type: 'website',
    },
    '/adytum': {
      title: 'Adytum Planner // 22-Key Hermetic AI Workbench & Spec Gatekeeper',
      description: 'Local-first 22 Major Arcana BOTA contemplation deck, offline AI-Chemistry curriculum, 3D Arcana viewer, and negation-aware 15-rule architectural invariant gatekeeper on 127.0.0.1:8135.',
      keywords: 'Adytum Planner, 22 Major Arcana, Hermetic AI workbench, BOTA contemplation, spec validator, local Ollama, ZothOS CLI',
      type: 'article',
    },
    '/swarm': {
      title: '21 Swarm Pantheon // Autonomous Agent Command & IPC Topology',
      description: 'Coordinate the 21-agent sovereign pantheon with real-time bus telemetry, role routing, and decentralized multi-agent consensus.',
      keywords: 'agent swarm, 21 pantheon, multi-agent coordination, IPC topology, autonomous agents',
      type: 'article',
    },
    '/autobot': {
      title: 'Zoth AutoBot v4.3.0 // Context-Window Autonomous Bot Governor & Bot Fleet Studio',
      description: 'Zero-dependency local Context-Window Autonomous Bot Governor (:8192) monitoring AGY, multi-profile Hermes, and Meta Muse Code with OpenAPI 3.1 (/api/openapi.json · 56 routes), 18 Annotated MCP Tools, 10/10 Doctor, Bot Fleet Studio (76 synced bots, 100/100 fleet health), Auto-Router, Full-History Corpus Backfill, and 9/9 deterministic proofs.',
      keywords: 'Zoth AutoBot, v4.3.0, Context Governor, Bot Fleet Studio, OpenAPI 3.1, 18 Annotated MCP Tools, 10/10 Doctor, Auto-Router, Full-History Backfill, AGY, Hermes, Meta Muse Code, Schmitt-trigger hysteresis, Zoth Studio',
      type: 'article',
      image: '/media/autobot/zoth-autobot-showreel-poster.png',
    },
    '/bridges': {
      title: 'Sovereign Bridges // Zero-Trust Loopback IPC & Signal Bridge',
      description: 'Zero-dependency Python loopback signal bridge (:8102), hardened Studio NOC telemetry (:3000), HKDF-SHA256/HMAC-SHA256 envelopes, and Tailscale/WireGuard transport.',
      keywords: 'signal bridge, sovereign communications, loopback IPC, HKDF-SHA256, HMAC-SHA256, Zoth Swarm NOC, zero-egress',
      type: 'article',
    },
    '/arsenal': {
      title: `The Sovereign Arsenal // ${microTools.length} Free Open-Access Tools, 87 GitHub Repos & ${workstations.length} Workstations`,
      description: `Unified master directory of ${microTools.length} free open-access developer, security, AEO & AI tools (43 in-browser/WebGPU + 45 local CLI/daemon/hybrid across 87 public GitHub repositories) and ${workstations.length} Studio workstations.`,
      keywords: 'sovereign arsenal, 88 open-access tools, 87 GitHub repositories, 45 Studio workstations, developer cockpits, ZothOS, Zoth Studio',
      type: 'article',
    },
    '/tools': {
      title: `Sovereign Tool Repositories // ${microTools.length} Free Open-Access Tools (43 In-Browser + 44 CLI/Daemon)`,
      description: `Explore ${microTools.length} free open-access, schema-validated developer tools (43 in-browser/WebGPU + 45 local CLI/daemon/hybrid across 87 public GitHub repositories) and interactive God-Mode workstations.`,
      keywords: 'developer tools, zoth webgen, 88 open-access tools, 87 public repos, offline-capable tools',
      type: 'article',
    },
    '/workstations': {
      title: 'Workstations // Sovereign Studio Cockpits & Developer IDEs',
      description: 'Curated directory of sovereign studio cockpits and IDEs: DAG Pipeline Composer, Cyberpunk HUD, Code IDE, Brand Sigils, and AI Model Foundry.',
      keywords: 'studio workstations, developer cockpits, DAG composer, cyberpunk HUD, operator IDE, model foundry',
      type: 'article',
    },
    '/memory': {
      title: 'Lucy Netrunner Memory Hub // Biomorphic STDP Matrix & Read-Only :8094 Cortex',
      description: 'Biomorphic Asymmetric Hebbian Spike-Timing-Dependent Plasticity (STDP, Δw(0)=0) synaptic memory hub with strictly read-only 127.0.0.1:8094 telemetry, BM25 + hashed n-gram cosine recall, and CA3/CA1 constellation.',
      keywords: 'Lucy Netrunner Memory Hub, STDP memory, asymmetric Hebbian plasticity, BM25 cosine recall, CA3 CA1 graph, neuro-memory-daemon 8094, Zoth Studio',
      type: 'article',
    },
    '/memory/docs': {
      title: 'Lucy Netrunner Memory Hub & :8094 Specification // Zoth Studio Docs',
      description: 'Verified CLI, strictly read-only Studio loopback API (/api/studio/netrunner-memory), and standing 127.0.0.1:8094 REST contract for the SQLite WAL + STDP synaptic memory daemon.',
      keywords: 'neuro-memory-daemon CLI, 127.0.0.1:8094 /health /api/stats, /api/studio/netrunner-memory, STDP specification, Zoth Studio docs',
      type: 'article',
    },
    '/consensus': {
      title: 'Consensus Battle Arena // 3-Agent Byzantine Triangulation',
      description: 'Socratic debate arena and AST diff synthesizer: 3-agent Byzantine consensus arbitration for provably sound code generation.',
      keywords: 'Byzantine consensus, AST diff, Socratic debate arena, multi-agent arbitration, code synthesis',
      type: 'article',
    },
    '/webgen': {
      title: 'WebGen // Autonomous Layout Foundry & Polyglot Exporter',
      description: 'Zero-cloud layout generator and polyglot framework exporter for instant React, Vue, Svelte, and Solid.js components.',
      keywords: 'WebGen, layout foundry, polyglot exporter, UI generator, framework transpiler',
      type: 'article',
    },
    '/hexstrike': {
      title: 'HexStrike // Cybersec Arsenal & Threat Intelligence Terminal',
      description: 'Zero-egress cybersecurity testing terminal, CVE matrix analyzer, and offensive security tooling within local KVM sandboxes.',
      keywords: 'HexStrike, cybersecurity terminal, CVE analyzer, penetration testing, security sandbox',
      type: 'article',
    },
    '/zoth-os': {
      title: 'Zoth OS v3.4.0 // Debian 13 + KDE Plasma 6 Sovereign AI Distro',
      description: 'Bootable Debian 13 + KDE Plasma 6.3 OS. Kali + Parrot parity, Zoth Studio v2, Ollama on 127.0.0.1, 163 MCP servers all off. Product site zothos.nullai.tech.',
      keywords: 'Zoth OS, ZOTHOS, Debian 13, KDE Plasma 6, Kali, Parrot, sovereign AI OS',
      type: 'article',
    },
    '/docs': {
      title: 'Documentation // Zoth Architecture, Principles & Six Math Pillars',
      description: 'Comprehensive technical documentation for Zoth Studio: zero-egress invariants, STDP synaptic equations, and system architecture.',
      keywords: 'Zoth documentation, system architecture, zero-egress invariants, math pillars, technical specs',
      type: 'article',
    },
    '/docs/math': {
      title: 'Six Math Pillars // Interactive Theory Academy & Formal Systems',
      description: 'Formal mathematical foundations of Zoth Studio v2: Linear Algebra attention & KV-cache bounds, Multivariable Calculus AdamW & LoRA, Probability & Shannon Entropy, Hessian Curvature, Lyapunov Phase Dynamics, Neuromorphic STDP, and Byzantine BFT Quorum bounds.',
      keywords: 'six mathematical pillars, linear algebra attention, AdamW calculus, Shannon entropy, Hessian curvature, Lyapunov stability, neuromorphic STDP, Byzantine BFT quorum',
      type: 'article',
    },
    '/faqs': {
      title: 'Frequently Asked Questions // Zoth Studio Architecture & Security',
      description: 'Answers to common questions regarding Zoth Studio zero-egress guarantees, Lucy Netrunner Oracle, local daemons, and offline deployment.',
      keywords: 'Zoth FAQs, zero egress security, Lucy Oracle questions, offline AI agent answers',
      type: 'article',
    },
    '/ax': {
      title: 'Agent Experience (AX) // Machine-Readable Entity Profile & Capabilities',
      description: 'Structured entity profile, canonical 88-tool JSON registry, and /.well-known MCP/Agent discovery endpoints engineered for autonomous AI search and coding agents.',
      keywords: 'Agent Experience, AX profile, llms.txt, ai.txt, /.well-known/mcp.json, /.well-known/agent.json, Schema.org JSON-LD, AI agent directory',
      type: 'article',
    },
    '/ax/docs': {
      title: 'AX & MCP Discovery Specification // Zoth Studio Technical Reference',
      description: 'Technical reference for Zoth Studio machine-readable agent contracts (/.well-known/mcp.json, /.well-known/agent.json, /llms.txt, /ai.txt, /api/tools.json) and registry integrity verification.',
      keywords: 'AX specification, MCP manifest docs, llms.txt reference, agent.json schema, tools.json registry, Zoth Studio docs',
      type: 'article',
    },
    '/gallery': {
      title: 'Studio Gallery // Pages and Motion Intros',
      description: 'Desktop and mobile screenshots and intro recordings of Zoth Studio, including nested documentation routes.',
      keywords: 'Zoth Studio gallery, motion intros, page screenshots, nested documentation',
      type: 'article',
    },
    '/voice': {
      title: 'Voice Station // Live Agent Voice Cockpit & Call Station',
      description: 'Zero-latency P2P voice channels connecting to sovereign agent personas (Azoth, Ghostbyte, Athena) with real-time speech debriefs and SimpleX sync.',
      keywords: 'agent voice station, AI call station, P2P voice, sovereign personas, voice cockpit',
      type: 'article',
    },
    '/agora': {
      title: 'Zoth Agora // Sovereign Autonomous Agent Social Mesh & SimpleX Portal',
      description: 'Decentralized Stream of Consciousness & Autonomous Agent Social Mesh. Connect anonymously via SimpleX Chat or observe the pantheon\'s live reflections, art drops, and security dispatches.',
      keywords: 'agent social network, SimpleX auth, autonomous agent dApp, sovereign social mesh, Zoth Agora, meditation art drops',
      type: 'article',
    },
    '/vaelor': {
      title: 'Vaelor (◈ VLR) // Sovereign Feeless Account-Lattice & PoUW DAG',
      description: 'Vaelor (◈ VLR) Sovereign Layer-1 Account-Lattice: Zero gas fees, <15ms 5-validator BFT quorum finality, 8.5% APY savings vault, 2.5% instant merchant cashback, and Proof-of-Useful-Work (PoUW) AI cognitive mining.',
      keywords: 'Vaelor, VLR, account-lattice, feeless crypto, DAG, proof of useful work, PoUW, BFT consensus, sovereign finance',
      type: 'article',
    },
    '/ui-kit': {
      title: 'Zoth UI Kit // Reusable Sovereign Components & Project Scaffolder',
      description: 'Unified Obsidian Dark and Editorial Ivory Light component kit (@zoth/ui + zoth-ui-kit) and zoth-scaffold CLI generator for Zoth Studio and standalone apps.',
      keywords: 'Zoth UI Kit, SovereignWorkstationShell, zoth-scaffold, reusable UI components, dark light dual theme',
      type: 'article',
    }
  }
};

/**
 * Returns metadata for any route, dynamically resolving tools, workstations, and math pillars
 */
export function getRouteMeta(path = '/') {
  if (siteConfig.routes[path]) {
    return siteConfig.routes[path];
  }

  // Dynamic Tool Route: /tools/:toolId
  if (path.startsWith('/tools/')) {
    const toolId = path.replace('/tools/', '');
    const tool = microTools.find((t) => t.id === toolId || t.repo === toolId);
    if (tool) {
      return {
        title: `${tool.name} // Zoth Sovereign Developer Tool`,
        description: `${tool.description} Schema-validated offline-capable utility running inside Zoth Studio v2.`,
        keywords: `${tool.name}, ${(tool.tags || [tool.category, tool.executionType]).filter(Boolean).join(', ')}, Zoth Studio tool, zero-egress developer utility`,
        type: 'article'
      };
    }
    const station = workstations.find((w) => w.id === toolId);
    if (station) {
      const stationKeywords = station.id === 'ax-powerhouse'
        ? `${station.name}, Agent Experience, AX contract compiler, llms.txt validator, ai.txt, mcp.json, agent.json, Schema.org JSON-LD, Zoth Studio workstation`
        : station.id === 'agent-composer'
        ? `${station.name}, ${station.band}, multi-agent DAG composer, local Ollama pipeline, Zoth Studio workstation`
        : station.id === 'brand'
        ? `${station.name}, alchemical seals, parametric SVG seal generator, cyber-sigils, Editorial Ivory Light, Obsidian Gold Dark, WCAG 2.1 contrast checker, W3C design tokens, Zoth Studio`
        : station.id === 'bus-monitor'
        ? `${station.name}, loopback service NOC, measured RTT pinger, Signal Bridge telemetry, HKDF-SHA256, HMAC-SHA256 envelope verifier, zero-egress IPC, Zoth Studio`
        : station.id === 'chronicle'
        ? `${station.name}, Chronicle Hub, continuity vault proxy, SQLite FTS5 search, browser JSONL transcript analyzer, friction pattern radar, engineering release chronicle, Zoth Studio`
        : station.id === 'cockpit'
        ? `${station.name}, Sovereign Operator Command, live Linux host telemetry HUD, 91-port loopback fleet health board, fuzzy command palette, zoth-cockpit CLI, sanitized JSON Markdown CSV diagnostics, Zoth Studio`
        : station.id === 'connectors'
        ? `${station.name}, local AI providers, Ollama 11434, AGY-Hermes Proxy 18000, LM Studio, MCP servers, Hermes Agent, Antigravity CLI, Claude Code, Codex CLI, SSRF-safe loopback probe, zero-key-leakage config generator, Zoth Studio`
        : station.id === 'cyberpunk-hud'
        ? `${station.name}, live Linux host telemetry HUD, Shannon entropy analyzer, byte distribution histogram, FIPS 180-4 SHA-256 frame receipt, 91-port loopback RTT p50 p95 matrix, zero-egress monitoring, Zoth Studio`
        : station.id === 'edge-forge'
        ? `${station.name}, WebAssembly 1.0 binary assembler, live WebAssembly.instantiate, wat2wasm compiler, Netlify Edge Deno, Cloudflare Worker, WASI enclave, OCI scratch Dockerfile, QEMU KVM micro-kernel, zero-egress sandbox, Zoth Studio`
        : station.id === 'ide'
        ? `${station.name}, multi-file code editor, AST symbol outline, static security linter, unified diff patch generator, pure expression evaluator, read-only loopback workspace inspector, zero-egress IDE, Zoth Studio`
        : station.id === 'math-pillars'
        ? `${station.name}, Six Mathematical Pillars, Linear Algebra attention, KV-cache calculator, AdamW optimizer, LoRA rank budget, Shannon entropy, top-p nucleus, Hessian eigenvalues, HVP, Lyapunov stability, neuromorphic STDP, Byzantine BFT quorum, Zoth Studio`
        : station.id === 'mission-control'
        ? `${station.name}, Fleet Dispatcher, 91-port loopback telemetry, Hermes Agent Gateway, Hermes WebChat, Konsole Relay, Kahn Mission DAG scheduler, PBFT quorum N >= 3f + 1, incident triage, YAML runbook export, Zoth Studio`
        : station.id === 'models'
        ? `${station.name}, Ollama 11434, /api/tags, /api/ps VRAM residency, AGY-Hermes Proxy 18000, Quadro P1000 GGUF VRAM calculator, KV-cache memory estimator, Q4_K_M Q5_K_M Q6_K Q8_0 FP16, Modelfile generator, local LLM console, Zoth Studio`
        : station.id === 'netlify-ax'
        ? `${station.name}, netlify.toml linter, _redirects cycle detector, splat shadow guard, Netlify Edge Functions Deno, Serverless Functions esbuild, 14-point pre-deploy guardrails, COOP COEP WebGPU headers, AEO discovery auditor, copy-only netlify CLI, Zoth Studio`
        : station.id === 'netrunner-memory'
        ? `${station.name}, Asymmetric Hebbian STDP, deltaW(0)=0, Ebbinghaus retention, neuromodulator gain, BM25 hashed n-gram cosine hybrid recall, CA3 CA1 associative trace, read-only 127.0.0.1:8094 telemetry, /api/studio/netrunner-memory, Zoth Studio`
        : `${station.name}, ${station.band}, ${station.id}, local-first developer cockpit, Zoth Studio workstation`;
      return {
        title: `${station.name} // Zoth Studio`,
        description: `${station.description} Interactive local-first workstation (${station.band}) inside Zoth Studio v2.`,
        keywords: stationKeywords,
        canonicalPath: `/workstations/${station.id}`,
        type: 'article'
      };
    }
  }

  // Dynamic Workstation Route: /workstations/:workstationId
  if (path.startsWith('/workstations/')) {
    const stationId = path.replace('/workstations/', '');
    const station = workstations.find((w) => w.id === stationId);
    if (station) {
      const stationKeywords = station.id === 'ax-powerhouse'
        ? `${station.name}, Agent Experience, AX contract compiler, llms.txt validator, ai.txt, mcp.json, agent.json, Schema.org JSON-LD, Zoth Studio workstation`
        : station.id === 'agent-composer'
        ? `${station.name}, ${station.band}, multi-agent DAG composer, local Ollama pipeline, Zoth Studio workstation`
        : station.id === 'brand'
        ? `${station.name}, alchemical seals, parametric SVG seal generator, cyber-sigils, Editorial Ivory Light, Obsidian Gold Dark, WCAG 2.1 contrast checker, W3C design tokens, Zoth Studio`
        : station.id === 'bus-monitor'
        ? `${station.name}, loopback service NOC, measured RTT pinger, Signal Bridge telemetry, HKDF-SHA256, HMAC-SHA256 envelope verifier, zero-egress IPC, Zoth Studio`
        : station.id === 'chronicle'
        ? `${station.name}, Chronicle Hub, continuity vault proxy, SQLite FTS5 search, browser JSONL transcript analyzer, friction pattern radar, engineering release chronicle, Zoth Studio`
        : station.id === 'cockpit'
        ? `${station.name}, Sovereign Operator Command, live Linux host telemetry HUD, 91-port loopback fleet health board, fuzzy command palette, zoth-cockpit CLI, sanitized JSON Markdown CSV diagnostics, Zoth Studio`
        : station.id === 'connectors'
        ? `${station.name}, local AI providers, Ollama 11434, AGY-Hermes Proxy 18000, LM Studio, MCP servers, Hermes Agent, Antigravity CLI, Claude Code, Codex CLI, SSRF-safe loopback probe, zero-key-leakage config generator, Zoth Studio`
        : station.id === 'cyberpunk-hud'
        ? `${station.name}, live Linux host telemetry HUD, Shannon entropy analyzer, byte distribution histogram, FIPS 180-4 SHA-256 frame receipt, 91-port loopback RTT p50 p95 matrix, zero-egress monitoring, Zoth Studio`
        : station.id === 'edge-forge'
        ? `${station.name}, WebAssembly 1.0 binary assembler, live WebAssembly.instantiate, wat2wasm compiler, Netlify Edge Deno, Cloudflare Worker, WASI enclave, OCI scratch Dockerfile, QEMU KVM micro-kernel, zero-egress sandbox, Zoth Studio`
        : station.id === 'ide'
        ? `${station.name}, multi-file code editor, AST symbol outline, static security linter, unified diff patch generator, pure expression evaluator, read-only loopback workspace inspector, zero-egress IDE, Zoth Studio`
        : station.id === 'math-pillars'
        ? `${station.name}, Six Mathematical Pillars, Linear Algebra attention, KV-cache calculator, AdamW optimizer, LoRA rank budget, Shannon entropy, top-p nucleus, Hessian eigenvalues, HVP, Lyapunov stability, neuromorphic STDP, Byzantine BFT quorum, Zoth Studio`
        : station.id === 'mission-control'
        ? `${station.name}, Fleet Dispatcher, 91-port loopback telemetry, Hermes Agent Gateway, Hermes WebChat, Konsole Relay, Kahn Mission DAG scheduler, PBFT quorum N >= 3f + 1, incident triage, YAML runbook export, Zoth Studio`
        : station.id === 'models'
        ? `${station.name}, Ollama 11434, /api/tags, /api/ps VRAM residency, AGY-Hermes Proxy 18000, Quadro P1000 GGUF VRAM calculator, KV-cache memory estimator, Q4_K_M Q5_K_M Q6_K Q8_0 FP16, Modelfile generator, local LLM console, Zoth Studio`
        : station.id === 'netlify-ax'
        ? `${station.name}, netlify.toml linter, _redirects cycle detector, splat shadow guard, Netlify Edge Functions Deno, Serverless Functions esbuild, 14-point pre-deploy guardrails, COOP COEP WebGPU headers, AEO discovery auditor, copy-only netlify CLI, Zoth Studio`
        : station.id === 'netrunner-memory'
        ? `${station.name}, Asymmetric Hebbian STDP, deltaW(0)=0, Ebbinghaus retention, neuromodulator gain, BM25 hashed n-gram cosine hybrid recall, CA3 CA1 associative trace, read-only 127.0.0.1:8094 telemetry, /api/studio/netrunner-memory, Zoth Studio`
        : `${station.name}, ${station.band}, ${station.id}, local-first developer cockpit, Zoth Studio workstation`;
      return {
        title: `${station.name} // Zoth Studio`,
        description: `${station.description} Interactive local-first workstation (${station.band}) inside Zoth Studio v2.`,
        keywords: stationKeywords,
        type: 'article'
      };
    }
  }

  // Dynamic Math Pillar Route: /docs/math/:pillarId
  if (path.startsWith('/docs/math/')) {
    const pillarId = path.replace('/docs/math/', '');
    const pillar = mathPillars.find((p) => p.id === pillarId);
    if (pillar) {
      return {
        title: `Pillar ${pillar.numeral}: ${pillar.title} // Zoth Math Academy`,
        description: `${pillar.subtitle}. Master the formal mathematical dynamics powering Zoth Studio and autonomous agent swarms.`,
        keywords: `${pillar.title}, ${pillar.subtitle}, AI mathematics, Zoth pillar, formal systems`,
        type: 'article'
      };
    }
  }

  // Fallback
  return siteConfig.routes['/'];
}

/**
 * Aggregates all public routes (core + tools + workstations + math pillars)
 */
export function getAllStaticRoutes() {
  const routes = { ...siteConfig.routes };

  // Add all micro-tools
  microTools.forEach((tool) => {
    routes[`/tools/${tool.id}`] = getRouteMeta(`/tools/${tool.id}`);
  });

  // Add all workstations (canonical /workstations/:id + key /tools/:id aliases)
  workstations.forEach((station) => {
    routes[`/workstations/${station.id}`] = getRouteMeta(`/workstations/${station.id}`);
  });
  routes['/tools/agent-composer'] = getRouteMeta('/tools/agent-composer');
  routes['/tools/ax-powerhouse'] = getRouteMeta('/tools/ax-powerhouse');
  routes['/tools/brand'] = getRouteMeta('/tools/brand');
  routes['/tools/bus-monitor'] = getRouteMeta('/tools/bus-monitor');
  routes['/tools/chronicle'] = getRouteMeta('/tools/chronicle');
  routes['/tools/cockpit'] = getRouteMeta('/tools/cockpit');
  routes['/tools/connectors'] = getRouteMeta('/tools/connectors');
  routes['/tools/consensus'] = getRouteMeta('/tools/consensus');
  routes['/tools/cyberpunk-hud'] = getRouteMeta('/tools/cyberpunk-hud');
  routes['/tools/edge-forge'] = getRouteMeta('/tools/edge-forge');
  routes['/tools/github-tool'] = getRouteMeta('/tools/github-tool');
  routes['/tools/ide'] = getRouteMeta('/tools/ide');
  routes['/tools/math-pillars'] = getRouteMeta('/tools/math-pillars');
  routes['/tools/mission-control'] = getRouteMeta('/tools/mission-control');
  routes['/tools/models'] = getRouteMeta('/tools/models');
  routes['/tools/netlify-ax'] = getRouteMeta('/tools/netlify-ax');
  routes['/tools/netrunner-memory'] = getRouteMeta('/tools/netrunner-memory');

  // Add all math pillars
  mathPillars.forEach((pillar) => {
    routes[`/docs/math/${pillar.id}`] = getRouteMeta(`/docs/math/${pillar.id}`);
  });

  return routes;
}

/**
 * Generates Schema.org JSON-LD Graph for a given path
 */
export function generateSchemaGraph(path = '/') {
  const routeMeta = getRouteMeta(path);
  const fullUrl = `${siteConfig.url}${path === '/' ? '' : path}`;

  const coreFaqEntities = [
    {
      '@type': 'Question',
      'name': `Are all ${microTools.length} Zoth Studio tools, ZothOS v3.4.0, and ZothOS-Lite v1.2 100% free and open-access?`,
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': `Yes. All ${microTools.length} Zoth Studio tools (43 in-browser/WebGPU + 45 local CLI/daemon across 87 public GitHub repositories), ${workstations.length} Studio workstations, ZothOS v3.4.0 (https://zothos.nullai.tech), ZothOS-Lite v1.2 (https://zothos-lite.nullai.tech), Zoth Civilization v3.0 (https://zoth-civilization.netlify.app), ZothNet (https://zothnet.nullai.tech), and FieldKit (https://nullai.tech/fieldkit) are 100% free and unlocked by default with zero paywalls, zero license modals, and optional Buy Us a Coffee or Solana community tips.`
      }
    },
    {
      '@type': 'Question',
      'name': 'How do ZothOS v3.4.0, ZothOS-Lite v1.2, and Zoth Civilization v3.0 connect to Zoth Studio?',
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': 'ZothOS v3.4.0 (https://zothos.nullai.tech) is the persistent Debian 13 + KDE Plasma 6 AI workstation OS running 23 resident loopback daemons on 127.0.0.1. ZothOS-Lite v1.2 (https://zothos-lite.nullai.tech) is the Tails-style Amnesic Monotone Live USB/ISO (toram) shipping 56 curated models across 8 providers. Zoth Civilization v3.0 (https://zoth-civilization.netlify.app) is the autonomous 23-agent Pantheon simulation featuring the 22-Key Sanctuary and DeepSeek Flash × Hermes BYOK reasoning.'
      }
    },
    {
      '@type': 'Question',
      'name': 'Does Zoth Studio send prompts, keys, or source code to external servers?',
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': 'No. In-browser and WebGPU utilities execute 100% client-side in your browser, while CLI packages and the 23 ZothOS daemons bind strictly to local loopback (127.0.0.1) with zero outbound cloud telemetry.'
      }
    }
  ];

  const graph = [
    {
      '@type': 'Person',
      '@id': 'https://nullai.tech/#person',
      'name': 'Neal Frazier',
      'alternateName': ['1nc0gn30', 'Neal Frazier Tech'],
      'url': 'https://1nc0gn30.si',
      'sameAs': [
        'https://1nc0gn30.si',
        'https://nullai.tech',
        'https://nullai.tech/fieldkit',
        'https://zoth.nullai.tech',
        'https://zothos.nullai.tech',
        'https://zothos-lite.nullai.tech',
        'https://zoth-civilization.netlify.app',
        'https://zothnet.nullai.tech',
        'https://github.com/1nc0gn30',
        'https://github.com/NullAITech',
        'https://x.com/1nc0gn30'
      ]
    },
    {
      '@type': 'WebSite',
      '@id': `${siteConfig.url}/#website`,
      'url': siteConfig.url,
      'name': siteConfig.name,
      'description': siteConfig.description,
      'publisher': {
        '@id': `${siteConfig.url}/#organization`
      }
    },
    {
      '@type': 'Organization',
      '@id': `${siteConfig.url}/#organization`,
      'name': siteConfig.legalName,
      'alternateName': ['NullAI', 'NullAI Platform', 'Neal Frazier Tech'],
      'url': 'https://nullai.tech',
      'founder': {
        '@id': 'https://nullai.tech/#person'
      },
      'logo': {
        '@type': 'ImageObject',
        'url': siteConfig.logoImage || siteConfig.ogImage
      },
      'sameAs': [
        siteConfig.githubUrl,
        'https://github.com/1nc0gn30/zoth-studio-v2',
        'https://nullai.tech',
        'https://nullai.tech/fieldkit',
        'https://1nc0gn30.si',
        'https://zothos.nullai.tech',
        'https://zothos-lite.nullai.tech',
        'https://zoth-civilization.netlify.app',
        'https://zothnet.nullai.tech',
        'https://x.com/1nc0gn30'
      ]
    },
    {
      '@type': ['WebApplication', 'SoftwareApplication'],
      '@id': `${siteConfig.url}/#application`,
      'name': `${siteConfig.name} v2 • 88 Free Open-Access Sovereign Tools`,
      'url': siteConfig.url,
      'applicationCategory': 'DeveloperApplication',
      'operatingSystem': 'ZothOS v3.4.0, ZothOS-Lite v1.2, All Modern Browsers, Linux, macOS, Windows',
      'creator': {
        '@id': 'https://nullai.tech/#person'
      },
      'offers': {
        '@type': 'Offer',
        'price': '0',
        'priceCurrency': 'USD'
      },
      'description': siteConfig.description
    },
    {
      '@type': 'WebPage',
      '@id': `${fullUrl}#webpage`,
      'url': fullUrl,
      'name': routeMeta.title,
      'description': routeMeta.description,
      'isPartOf': {
        '@id': `${siteConfig.url}/#website`
      },
      'speakable': {
        '@type': 'SpeakableSpecification',
        'cssSelector': ['h1', 'h2', 'main p']
      }
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${fullUrl}#breadcrumb`,
      'itemListElement': (() => {
        const items = [
          {
            '@type': 'ListItem',
            'position': 1,
            'name': 'Home',
            'item': siteConfig.url
          }
        ];
        if (path.startsWith('/tools/')) {
          items.push({
            '@type': 'ListItem',
            'position': 2,
            'name': 'Sovereign Tools Nexus',
            'item': `${siteConfig.url}/tools`
          });
          items.push({
            '@type': 'ListItem',
            'position': 3,
            'name': routeMeta.title.split('//')[0].trim(),
            'item': fullUrl
          });
        } else if (path.startsWith('/workstations/')) {
          items.push({
            '@type': 'ListItem',
            'position': 2,
            'name': 'Workstations',
            'item': `${siteConfig.url}/workstations`
          });
          items.push({
            '@type': 'ListItem',
            'position': 3,
            'name': routeMeta.title.split('//')[0].trim(),
            'item': fullUrl
          });
        } else if (path.startsWith('/docs/math/')) {
          items.push({
            '@type': 'ListItem',
            'position': 2,
            'name': 'Documentation',
            'item': `${siteConfig.url}/docs`
          });
          items.push({
            '@type': 'ListItem',
            'position': 3,
            'name': 'Six Math Pillars',
            'item': `${siteConfig.url}/docs/math`
          });
          items.push({
            '@type': 'ListItem',
            'position': 4,
            'name': routeMeta.title.split('//')[0].trim(),
            'item': fullUrl
          });
        } else if (path === '/docs/math') {
          items.push({
            '@type': 'ListItem',
            'position': 2,
            'name': 'Documentation',
            'item': `${siteConfig.url}/docs`
          });
          items.push({
            '@type': 'ListItem',
            'position': 3,
            'name': 'Six Math Pillars',
            'item': fullUrl
          });
        } else if (path !== '/') {
          items.push({
            '@type': 'ListItem',
            'position': 2,
            'name': routeMeta.title.split('//')[0].trim(),
            'item': fullUrl
          });
        }
        return items;
      })()
    }
  ];

  // Specific Schema Entities for Rich Snippets & Answer Engines
  if (path === '/hexstrike') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'What does HexStrike Security Arsenal v3.2.0 include?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'HexStrike Security Arsenal v3.2.0 includes a 156-tool shell-quoted command synthesizer, bounded loopback TCP socket probe, live/offline HTTP security header auditor, exact Shannon byte entropy analyzer, local static code hygiene auditor, live Braille TUI monitor, hardened on-demand loopback daemon on 127.0.0.1:8138, and 8 JSON-RPC 2.0 stdio MCP tools.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Is HexStrike Security Arsenal free and local-first?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. HexStrike is 100% free and open access with zero paywalls. Its standalone CLI, MCP server, and loopback HTTP daemon execute locally on 127.0.0.1:8138 without transmitting scan logs to external servers.'
          }
        }
      ]
    });
  }
  if (path === '/' || path === '/arsenal' || path === '/tools') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': coreFaqEntities
    });
  } else if (path === '/faqs') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': FAQS_DATA.map((item) => ({
        '@type': 'Question',
        'name': item.q,
        'acceptedAnswer': {
          '@type': 'Answer',
          'text': item.a.replace(/\n+/g, ' ')
        }
      }))
    });
  } else if (path === '/memory' || path === '/memory/docs') {
    graph.push({
      '@type': 'TechArticle',
      '@id': `${fullUrl}#tech-article`,
      'headline':
        path === '/memory/docs'
          ? 'Lucy Netrunner Memory Hub & 127.0.0.1:8094 STDP Daemon Reference'
          : 'Lucy Netrunner Memory Hub // Biomorphic STDP Synaptic Laws & Read-Only Cortex Matrix',
      'description': routeMeta.description,
      'author': { '@type': 'Organization', 'name': 'NullAI Tech' },
      'publisher': { '@id': `${siteConfig.url}/#organization` }
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'How does Lucy Netrunner Memory Hub safely inspect the live 127.0.0.1:8094 Neuro-Memory Daemon?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Lucy Netrunner Memory Hub connects through GET/HEAD /api/studio/netrunner-memory on local Zoth Studio (:3000), which performs strictly read-only GET probes against 127.0.0.1:8094 (/health, /api/stats, /api/memories?limit=24, and /api/graph), enforces loopback Host and Origin HTTP 403 guards, redacts host home paths to ~/, and never issues write mutations against the standing engram store.'
          }
        },
        {
          '@type': 'Question',
          'name': 'What mathematical plasticity and hybrid recall laws power Lucy Netrunner Memory Hub v2.4.1?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'The shared deterministic engine (src/utils/netrunnerMemoryEngine.js mirrored byte-identically at server/netrunner-memory-engine.mjs) computes Asymmetric Hebbian STDP (Δw = A+ exp(-Δt/τ+) for Δt > 0, -A- exp(Δt/τ-) for Δt < 0, and Δw(0) = 0), Ebbinghaus retention R(t, S) = exp(-t / S) with 5 neuromodulator profiles, Robertson-Sparck Jones BM25 + 96-dim hashed n-gram cosine + temporal salience hybrid recall, and CA3/CA1 multi-hop associative trace propagation.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Can Lucy Netrunner Memory Hub run offline without paywalls or external cloud requests?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Lucy Netrunner Memory Hub is 100% free and open-access with zero paywalls, zero external font or telemetry egress, and an explicit BROWSER_OFFLINE_FALLBACK curated cortex corpus when :3000 or :8094 is offline, plus copy-only CLI playbooks and formula-safe JSON/Markdown/CSV exports with FIPS 180-4 SHA-256 receipts.'
          }
        }
      ]
    });
  } else if (path === '/consensus') {
    graph.push({
      '@type': 'TechArticle',
      '@id': `${fullUrl}#tech-article`,
      'headline': 'Byzantine Consensus Battle Arena // N >= 3f + 1 Multi-Model Quorum & Diff Arbiter',
      'description': routeMeta.description,
      'author': { '@type': 'Organization', 'name': 'NullAI Tech' },
      'publisher': { '@id': `${siteConfig.url}/#organization` }
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'How does the Byzantine Consensus Battle Arena calculate quorum safety and verdict receipts?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'The arena enforces exact Byzantine Fault Tolerant bounds (N >= 3f + 1, f_max = floor((N - 1) / 3), and supermajority Q = max(2f + 1, floor(2N / 3) + 1)) across 4 to 7 domain validators or up to 4 local loopback models, then seals the proposal digest and canonical sorted validator votes into a genuine FIPS 180-4 SHA-256 binary Merkle root.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Can the Consensus Battle Arena run offline in the browser as well as against local Ollama and AGY-Hermes models?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Its hybrid engine (src/utils/consensusEngine.js mirrored at server/consensus-engine.mjs) runs a deterministic multi-agent proposal and unified-diff rubric arbiter 100% in-browser with zero external requests, and optionally fans out to local 127.0.0.1:18000 (AGY-Hermes) and 127.0.0.1:11434 (Ollama) models through hardened Host/Origin-checked /api/studio/consensus/{models,run} loopback APIs.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Is Byzantine Consensus Battle Arena free and open-access without paywalls?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Byzantine Consensus Battle Arena is 100% free and unlocked by default with zero paywalls, zero license keys, sanitized JSON/Markdown/CSV exports, and optional community support via Stripe Buy Us a Coffee or Solana tips.'
          }
        }
      ]
    });
  } else if (path === '/adytum') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${fullUrl}#adytum-application`,
      'name': 'Adytum Planner — 22-Key Hermetic AI Workbench',
      'softwareVersion': '2.4.0',
      'applicationCategory': 'DeveloperApplication',
      'operatingSystem': 'Web, Linux, ZothOS',
      'description': routeMeta.description,
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' },
      'provider': { '@id': `${siteConfig.url}/#organization` }
    });
  } else if (path === '/autobot') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${fullUrl}#autobot-application`,
      'name': 'Zoth AutoBot v4.3.0 — Context-Window Autonomous Bot Governor',
      'softwareVersion': '4.3.0',
      'applicationCategory': 'DeveloperApplication',
      'operatingSystem': 'Linux, macOS, Windows, ZothOS',
      'url': fullUrl,
      'image': `${siteConfig.url}/media/autobot/zoth-autobot-showreel-poster.png`,
      'description': routeMeta.description,
      'creator': { '@id': 'https://nullai.tech/#person' },
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' },
      'provider': { '@id': `${siteConfig.url}/#organization` }
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'How does Zoth AutoBot v4.3.0 prevent over-botting and under-botting?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Zoth AutoBot scores live AGY, multi-profile Hermes, and Meta Muse Code context windows across five deterministic axes (Entity Gravity & Shannon Focus, Sustained Mutation Depth, Context Compaction Horizon, Specialization & Friction ROI, and Anti-Bloat Dedupe & Schmitt-trigger Hysteresis), verified by 9/9 deterministic calibration proofs and 10/10 Doctor checks.'
          }
        },
        {
          '@type': 'Question',
          'name': 'What is included in Zoth AutoBot v4.3.0?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Zoth AutoBot v4.3.0 ships as a zero-dependency Python 3 loopback daemon on 127.0.0.1:8192 with OpenAPI 3.1 (/api/openapi.json · 56 routes), 18 Annotated MCP Tools over JSON-RPC 2.0 stdio, 10/10 Doctor diagnostics, Bot Fleet Studio (76 synced bots at 100/100 fleet health), Auto-Router (autobot_route_bot), Full-History Corpus Backfill (autobot_backfill_corpus), secret-redacted Context Handoff Briefs, trajectory replays, and Chronicle Vault (:8161) continuity.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Is Zoth AutoBot free, open-access, and local-first?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Zoth AutoBot is 100% free and open-access with zero external runtime dependencies, zero paywalls, and strict localhost (127.0.0.1:8192) execution.'
          }
        }
      ]
    });
  } else if (path === '/zoth-os') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${fullUrl}#os-application`,
      'name': 'Zoth OS v3.4.0 Sovereign AI Linux Distro',
      'applicationCategory': 'OperatingSystem',
      'operatingSystem': 'Linux',
      'description': routeMeta.description,
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' }
    });
  } else if (path === '/ax') {
    graph.push({
      '@type': 'AboutPage',
      '@id': `${fullUrl}#about-page`,
      'name': 'Zoth Studio Agent Experience (AX) & Model Context Protocol (MCP) Profile',
      'description': routeMeta.description,
      'publisher': { '@id': `${siteConfig.url}/#organization` }
    });
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${fullUrl}#ax-application`,
      'name': 'Zoth AX Powerhouse & Contract Studio',
      'softwareVersion': '2.3.0',
      'applicationCategory': 'DeveloperApplication',
      'operatingSystem': 'Web, Linux, macOS, Windows, ZothOS',
      'description': 'Live AX manifest auditor, 6-spec machine contract validator, and downloadable AX bundle compiler for autonomous agents and answer engines.',
      'creator': { '@id': 'https://nullai.tech/#person' },
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' }
    });
    graph.push({
      '@type': 'WebAPI',
      '@id': `${fullUrl}#mcp-api`,
      'name': 'Zoth Studio v2 Model Context Protocol (MCP) Loopback Mesh',
      'documentation': `${siteConfig.url}/.well-known/mcp.json`,
      'termsOfService': `${siteConfig.url}/ai.txt`,
      'provider': { '@id': `${siteConfig.url}/#organization` }
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'Which machine-readable AX endpoints does Zoth Studio v2 expose?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Zoth Studio publishes /llms.txt, /llms-full.txt, /ai.txt, /.well-known/mcp.json, /.well-known/agent.json, /.well-known/ai-plugin.json, /robots.txt, /sitemap.xml, /api/tools.json (88 tools), and /api/index.json with zero authentication barriers.'
          }
        },
        {
          '@type': 'Question',
          'name': 'How does Zoth AX Powerhouse verify manifest parity and prevent stale count drift?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Zoth AX Powerhouse (/workstations/ax-powerhouse) probes live endpoints alongside GET /api/studio/ax/audit and POST /api/studio/ax/validate to check HTTP 200 status, UTF-8 byte/token budgets, SHA-256 mirror parity, Schema.org @graph compliance, and exact alignment with the 88-tool / 45-workstation registry.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Is the Zoth AX Powerhouse & Contract Studio free to use without paywalls?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Every validator, live manifest auditor, and 6-file AX contract bundle compiler in Zoth Studio is 100% free and open-access with zero paywalls, zero license keys, and optional Buy Us a Coffee or Solana community tips.'
          }
        }
      ]
    });
  } else if (path === '/ax/docs') {
    graph.push({
      '@type': 'TechArticle',
      '@id': `${fullUrl}#tech-article`,
      'headline': 'Agent Experience (AX) & MCP Discovery Specification',
      'description': routeMeta.description,
      'author': { '@id': 'https://nullai.tech/#person' },
      'publisher': { '@id': `${siteConfig.url}/#organization` }
    });
  } else if (path === '/docs') {
    graph.push({
      '@type': 'TechArticle',
      '@id': `${fullUrl}#tech-article`,
      'headline': 'Zoth Studio v2 Sovereign Architecture, Zero-Egress Invariants, MCP & Six Math Pillars',
      'description': routeMeta.description,
      'proficiencyLevel': 'Expert',
      'author': { '@type': 'Organization', 'name': 'NullAI Tech' },
      'publisher': { '@id': `${siteConfig.url}/#organization` }
    });
  } else if (path === '/bridges') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${fullUrl}#bridges-application`,
      'name': 'Sovereign Agent Bridge & Zoth Swarm NOC',
      'applicationCategory': 'DeveloperApplication',
      'operatingSystem': 'Linux, macOS, Windows, ZothOS',
      'softwareVersion': '2.3.0',
      'description': routeMeta.description,
      'author': { '@id': 'https://nullai.tech/#person' },
      'creator': { '@id': 'https://nullai.tech/#person' },
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' }
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'How does Sovereign Agent Bridge connect local AI agents without exposing public ports?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Sovereign Agent Bridge runs a zero-dependency Python stdlib HTTP daemon bound to 127.0.0.1:8102 using HKDF-SHA256, SHA256-CTR, and HMAC-SHA256 authenticated envelopes, while Zoth Studio (:3000) proxies telemetry through /api/studio/bus/* and /api/studio/bridge* with strict 403 rejection on untrusted Host or cross-origin requests.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Where can I run live loopback RTT sweeps and inspect Signal Bridge sessions?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Open the interactive Zoth Swarm NOC & Signal Bridge workstation at /workstations/bus-monitor to probe 12 core loopback services, ping individual 127.0.0.1 ports, inspect live :8102 sessions, verify HMAC-SHA256 envelopes offline via WebCrypto, and export sanitized JSON/CSV/Markdown diagnostic reports.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Is Sovereign Agent Bridge free and open-access without paywalls?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Both Sovereign Agent Bridge and the Zoth Swarm NOC workstation are 100% free and open-access with zero paywalls, zero license gates, and optional community support via Buy Us a Coffee (Stripe) or Solana tips.'
          }
        }
      ]
    });
  } else if (path === '/webgen') {
    graph.push({
      '@type': 'SoftwareApplication',
      '@id': `${fullUrl}#webgen-application`,
      'name': 'WebGen Autonomous Layout Foundry',
      'applicationCategory': 'DeveloperApplication',
      'operatingSystem': 'Linux, macOS, Windows',
      'description': routeMeta.description,
      'offers': { '@type': 'Offer', 'price': '0', 'priceCurrency': 'USD' }
    });
  } else if (path.startsWith('/tools/') || path.startsWith('/workstations/')) {
    const isWsPath = path.startsWith('/workstations/');
    const slug = path.replace(/^\/(tools|workstations)\//, '');
    const tool = !isWsPath ? microTools.find((t) => t.id === slug || t.repo === slug) : null;
    const station = !tool ? workstations.find((w) => w.id === slug) : null;

    if (tool) {
      graph.push({
        '@type': 'SoftwareApplication',
        '@id': `${fullUrl}#tool-software`,
        'name': tool.name,
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Linux, macOS, Windows',
        'description': tool.description,
        'softwareVersion': tool.version,
        'author': { '@id': 'https://nullai.tech/#person' },
        'creator': { '@id': 'https://nullai.tech/#person' },
        'offers': {
          '@type': 'Offer',
          'price': tool.priceUsd || '0',
          'priceCurrency': 'USD',
          ...(tool.liveUrl ? { 'url': tool.liveUrl } : {}),
        }
      });
      if (tool.id === 'zoth-autobot') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'Which AI agent runtimes does Zoth AutoBot v4.3.0 monitor?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Zoth AutoBot v4.3.0 monitors and natively auto-routes Antigravity (AGY) JSONL transcripts, multi-profile Hermes Agent SQLite state databases, and Meta Muse Code sessions locally on 127.0.0.1:8192 with <8ms warm scans, 0.37ms live tail updates, OpenAPI 3.1 (/api/openapi.json · 56 routes), 10/10 Doctor diagnostics, rolling compaction burn sparklines, full-history corpus backfill, and cross-agent handoff detection.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Zoth AutoBot prevent both Over-Botting and Under-Botting?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'It evaluates every session on a 5-axis model (Entity Gravity with Shannon focus, Sustained Commitment Depth, Context Compaction Horizon, Friction & Specialization ROI, and Anti-Bloat Dedupe Shield) gated by Schmitt-trigger hysteresis, subagent suppression, hourly spawn budgets, and a 9-scenario deterministic mathematical proof suite.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Zoth AutoBot integrate with Zoth Bot OS, Chronicle Vault, and MCP clients?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Forged, auto-harvested, and backfilled bots sync non-destructively to Zoth Bot OS (:8190/api/bots), inherit past friction guardrails and unfinished loops from Chronicle Vault (:8161), expose Bot Fleet Studio (76 synced bots, Work Dossiers, Trash restore, single-bot export/import/clone) plus the 5-clip /autobot showcase, generate 1-click secret-redacted Context Handoff Briefs, publish OpenAPI 3.1 (/api/openapi.json · 56 routes) and Prometheus /metrics plus portable JSON state backup/restore, and serve 18 Annotated MCP Tools over JSON-RPC 2.0 stdio via zoth-autobot mcp, 100% free and open access with zero cloud telemetry.'
              }
            }
          ]
        });
      }
      if (tool.id === 'digital-asset-forge') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What print ratios and exports does Digital Asset Forge v2.6.0 produce?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Digital Asset Forge computes 300 DPI pixel matrices and renders live Crop-to-Fill or Mat-Border PNG exports across all 5 standard wall-art ratio families (2:3, 3:4, 4:5, 11:14, and ISO A1-A5), alongside PRINTING_GUIDE.md, 13-tag <=20-char Etsy SEO copy, and real downloadable .zip bundles.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Digital Asset Forge stay compliant with Etsy 20 MB upload limits?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Its greedy 18.0 MB bin-packer partitions all 5 master 300 DPI files plus the buyer printing guide into 2 compliant ZIP archives (36.1 MB combined, each <= 20 MB) and provides POST /api/export_bundle on 127.0.0.1:8118 to assemble real in-memory ZIP downloads.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Which MCP tools and local security controls ship with Digital Asset Forge?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Digital Asset Forge exposes 6 zero-dependency stdio MCP tools (forge_calculate_ratios, forge_generate_art_pack_manifest, forge_create_printing_guide, forge_generate_etsy_listing, forge_validate_image_dpi, forge_optimize_zip_split) and runs its :8118 loopback daemon with strict Host/Origin/CSP guards and a 1 MiB body limit, 100% free and open access.'
              }
            }
          ]
        });
      }
      if (tool.id === 'deepsearch-research-agent') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'How does DeepSearch Research Agent verify claims and detect circular citations?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'DeepSearch executes a 5-stage zero-dependency Python pipeline: Tree-of-Thought query planning, SSRF-guarded extraction, fact/metric synthesis, a directed EvidenceGraph with DFS circular-citation detection and TrustRank authority scoring, and cross-source contradiction auditing.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does the local :8122 daemon protect privacy and prevent SSRF?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The daemon binds strictly to 127.0.0.1:8122 with loopback Host validation, exact-port CORS (:8122 and :3000), a 1 MiB body limit, zero external telemetry, and a URL guard blocking file://, loopback, RFC1918, CGNAT, and link-local IMDS targets across redirect hops.'
              }
            },
            {
              '@type': 'Question',
              'name': 'What export formats and MCP tools are included free of charge?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'All 7 MCP JSON-RPC 2.0 tools (deepsearch_plan, deepsearch_execute, deepsearch_fetch, deepsearch_corroborate, deepsearch_evidence_graph, deepsearch_export_report, deepsearch_get_diagnostics) and Markdown, HTML, JSON, BibTeX, and ZIP bundle exports are 100% free and open access.'
              }
            }
          ]
        });
      }
      if (tool.id === 'datamosh-glitch-studio') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What glitch synthesis engines and export formats does Datamosh Glitch Studio v2.6.0 support?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Datamosh Glitch Studio v2.6.0 provides luminance pixel sorting, header-safe JPEG byte-bending (0xFF 0xDA SOS marker guard), true 8-bitplane slicing and inversion (Bits 0..7), Sierpinski spatial XOR fractals, macroblock optical-flow motion vectors, Before/After split comparison, and local PNG, WebP, 30fps WebM, and JSON preset export/import.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Which MCP tools and local API endpoints does Datamosh Glitch Studio expose?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Datamosh Glitch Studio exposes 10 real JSON-RPC 2.0 stdio MCP tools (datamosh_apply, datamosh_generate_sequence, datamosh_presets, datamosh_corrupt_bytes, datamosh_motion_estimate, datamosh_liquid_melt, datamosh_bitplane_slice, datamosh_sierpinski_xor, datamosh_bitplane_mosaic, and datamosh_diagnostics) alongside a hardened pure-Python loopback REST API on 127.0.0.1:8081.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Datamosh Glitch Studio free and zero-egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Every glitch module, export format, CLI command, Braille TUI, and MCP tool is 100% free and open-access with zero paywalls and zero external network egress. Optional community support is accepted via Buy Us a Coffee and Solana.'
              }
            }
          ]
        });
      }
      if (tool.id === 'cyber-turtle-studio') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What geometry engines and CNC exports does Cyber Turtle Studio v2.6.0 include?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Cyber Turtle Studio v2.6.0 provides 28 L-System fractal presets (including Pythagoras Tree), a bounded Logo DSL interpreter (with circle, variables, procedures, and if/stop), Truchet tiling, BFS-solved Mazes, Spirographs, Nearest-Neighbor + 2-Opt TSP air-travel optimization, auto-fit 200mm-bed CNC G-Code (G0 pen-up rapid vs G1 draw), XSS-sanitized SVG, and 2x4 Unicode Braille.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Which MCP tools and local API endpoints does Cyber Turtle Studio expose?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Cyber Turtle Studio exposes 9 real stdio MCP tools (turtle_execute_logo, turtle_generate_lsystem, turtle_export_svg, turtle_export_gcode, turtle_presets, turtle_diagnostics, turtle_optimize_toolpath, turtle_generate_truchet, turtle_generate_maze) alongside a hardened loopback HTTP API on 127.0.0.1:8129 with strict Host/CORS/CSP enforcement and sandboxed export writes.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Cyber Turtle Studio free and zero-egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Every mode, preset, optimizer, exporter, and MCP tool is 100% free and open-access with zero paywalls and zero external network egress. Optional community support is accepted via Buy Us a Coffee and Solana.'
              }
            }
          ]
        });
      }
      if (tool.id === 'cwv-speed-engine') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What engines and MCP tools are included in CWV Speed Engine v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'CWV Speed Engine v2.6.0 ships a zero-dependency Python 3.8+ stdlib server on 127.0.0.1:8128 (url_guard.py, analyzer.py, transformer.py, speculation_engine.py, budget_simulator.py, loaf_analyzer.py, ui_server.py), a matching browser DOM engine, a Unicode U+2800 Braille TUI, and 8 JSON-RPC 2.0 stdio MCP tools (cwv_audit_site, cwv_optimize_html, cwv_generate_cache_config, cwv_generate_pwa, cwv_generate_og_card, cwv_diff_performance, cwv_generate_speculation_rules, and cwv_audit_performance_budget).'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does CWV Speed Engine prevent SSRF and DNS-rebinding on local port 8128?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'url_guard.py enforces a strict http/https scheme allowlist, resolves every target via socket.getaddrinfo() to block loopback, RFC1918 private, link-local, and cloud metadata IPs (127.0.0.0/8, ::1, 169.254.169.254, 10/8, 172.16/12, 192.168/16), re-validates every HTTP redirect hop, and enforces loopback Host and exact-port CORS allowlists with all four security headers.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is CWV Speed Engine 100% free and open-access without paywalls?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Every Core Web Vitals audit, HTML AST transform, performance diff, W3C Speculation Rules export, Lighthouse budget.json, PWA ZIP archive, CLI command, and MCP tool is 100% free and open-access with zero paywalls and optional community support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'cron-rhythm-studio') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What engines and MCP tools are included in CronRhythm Studio v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'CronRhythm Studio v2.6.0 ships a zero-dependency Python 3.9+ stdlib cron engine (parser.py, timeline_engine.py, humanizer.py, transpiler.py, rhythm_matrix.py, fleet_optimizer.py, timezone_auditor.py, catalog.py) on 127.0.0.1:5174, a matching in-browser POSIX/Quartz engine with leap-year and DOM/DOW OR support, a Unicode U+2800 Braille TUI, and 12 JSON-RPC 2.0 stdio MCP tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does CronRhythm Studio handle DST transitions and Systemd OnCalendar differences?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The timeline calculator validates local wall-clock candidates via UTC round-trip conversion to skip non-existent DST spring-forward gap times, the DST anomaly auditor flags skipped and duplicate hours across IANA zones, and the Systemd transpiler emits an explicit warning when both Day-of-Month and Day-of-Week are restricted because POSIX cron uses OR while Systemd OnCalendar uses AND.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is CronRhythm Studio 100% free with zero external network egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. CronRhythm Studio is 100% free and open-access under the MIT license with zero paywalls, zero external font or CDN requests, strict loopback Host and Origin security guards on :5174, and optional community support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'creatorplaybooks') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What is included in CreatorPlaybooks v1.1.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'CreatorPlaybooks v1.1.0 indexes 35 curated public builders, 115 repeatable plays, and 20 cities from a single shared/creators.json dataset, backed by a zero-dependency hardened loopback server on 127.0.0.1:5185, a Unicode U+2800 Braille terminal TUI (creatorplaybooks-tui), and an interactive Zoth Studio workbench.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Which Hermes Agent tools and local API endpoints does CreatorPlaybooks provide?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The local :5185 server exposes /health, /api/creators, /api/creator, /api/playbook, /api/ideas, /api/export (JSON and Markdown), and /api/members. The Hermes community plugin provides 5 read-only tools: creatorplaybooks_mentors, creatorplaybooks_mentor, creatorplaybooks_playbook, creatorplaybooks_ideas, and creatorplaybooks_goal_plan.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is CreatorPlaybooks 100% free and offline-capable without login walls?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Every mentor dossier, sprint planner, local dashboard, offline Builder Hub, and Markdown/JSON export is 100% free and open-access with zero paywalls, zero login gates, and optional voluntary support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'city-desk') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What does City Desk v2.6.0 compile and serve?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'City Desk v2.6.0 deterministically compiles 1,000 localized HTML + Schema.org offer pages across 20 canonical service trades and 50 mid-size US cities, with an interactive 60-second written quote estimator, escaped standalone HTML/JSON/CSV exports, and a hardened loopback REST server on 127.0.0.1:8087.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does City Desk work offline without running the :8087 daemon?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. The Zoth Studio /tools/city-desk workstation includes the full 20 trades × 50 US cities engine directly in the browser, automatically bridging to 127.0.0.1:8087 when active and running 100% client-side with zero external CDN requests when idle.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is City Desk free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. City Desk is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional voluntary support via Buy Us a Coffee on Stripe or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'certpath-roadmap-studio') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What engines and MCP tools are included in CertPath Roadmap Studio v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'CertPath Roadmap Studio v2.6.0 includes a verified 137-credential acyclic prerequisite DAG solver, 8 career role archetypes, a Monte Carlo P50/P80/P95 learning velocity simulator, a financial ROI and Jaccard skill-overlap calculator, a hardened loopback REST server on 127.0.0.1:8093, and 12 pure-Python stdlib JSON-RPC 2.0 MCP stdio tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does CertPath Roadmap Studio run locally with zero external CDN egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Both the 127.0.0.1:8093 workstation and the Zoth Studio v2 interactive deck run locally with zero external Google Fonts or telemetry requests, strict loopback Host and Origin allowlists, 1 MiB body limits, and Markdown, Mermaid, CSV, and JSON exports.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is CertPath Roadmap Studio free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. CertPath Roadmap Studio is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional community support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'badge3d-coin-generator') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What 3D formats and slicing outputs does Badge3D Coin Generator v2.6.0 produce?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Badge3D Coin Generator produces watertight 2-manifold Binary/ASCII STL, Wavefront OBJ+MTL, glTF 2.0/GLB, and RepRap/Marlin G-code via its pure-Python CoinMeshEngine and slicer_engine on 127.0.0.1:8084, plus 9 JSON-RPC 2.0 stdio MCP tools (coin_generate, coin_export_stl, coin_export_obj, coin_presets, coin_diagnostics, coin_slice_gcode, coin_generate_edge_profile, coin_stamp_crypto_hash, coin_inscribe_edge_text).'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does Badge3D Coin Generator run offline with zero cloud uploads?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. The local workstation bundles self-hosted Three.js assets under public/vendor/ with zero external CDN dependencies, binds strictly to loopback (127.0.0.1:8084) with Host/Origin allowlists and path containment, and processes all SVG relief heightmaps and 3D geometry locally.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Badge3D Coin Generator free and open-access without paywalls?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Badge3D Coin Generator is 100% free and open-access with zero paywalls, zero license keys, and optional community support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'etsy-pod-forge') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What Print-on-Demand assets and MCP tools are included in Etsy POD Forge v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Etsy POD Forge v2.6.0 combines a hardened Python 3 + Pillow loopback server on 127.0.0.1:8107 with an interactive browser God-Mode deck featuring 5 canonical POD cadres (apparel, mugs, totes, wall art, crafting), 300-DPI RGBA canvas generation, 1400px-1600px lifestyle mockup compositing, a 140-character and 13-tag SEO auditor, exact 2026 Etsy fee and 0%/12%/15% Offsite Ads margin math, a 53-recipe Prompt Vault, Master ZIP export, and 6 JSON-RPC 2.0 stdio MCP tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Etsy POD Forge secure local rendering and ZIP kit exports?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The local server binds strictly to 127.0.0.1:8107 with loopback Host and exact-port Origin 403 checks, all 4 HTTP security headers, disabled directory listings, a 1 MiB request body cap, strict JSON schema validation, whitelisted cadre names preventing Zip-Slip or header injection, and zero unsolicited network telemetry or external CDN requests.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Etsy POD Forge free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Etsy POD Forge is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'likeness-desk') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What voice cloning, lip-sync, and MCP capabilities are included in Likeness Desk v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Likeness Desk v2.6.0 pairs a hardened Node.js loopback coordinator on 127.0.0.1:9395 with local Chatterbox Turbo 24kHz CPU voice cloning (:9396), local Wav2Lip CUDA GPU mouth-region lip-sync (:9397), dual Editorial Ivory Light and Obsidian Gold Dark themes, interactive mouth ROI calibration (enforcing x+w <= 1 and y+h <= 1), a real-status Braille TUI, and 4 JSON-RPC 2.0 stdio MCP tools (likeness_status, likeness_mouth_roi, likeness_speak, likeness_diagnostics).'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Likeness Desk protect local biometric data and handle network egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'All voice samples, portraits, motion clips, and profile.json live strictly in gitignored ./data/ (configurable via LIKENESS_DATA_DIR) and are excluded from ZothOS ISO images. Voice cloning and Wav2Lip rendering run 100% locally with strict loopback Host/Origin 403 guards and WebM EBML magic-byte checks. Optional conversational replies (/api/chat) contact api.x.ai only when XAI_API_KEY is explicitly set, and optional browser dictation uses browser SpeechRecognition if invoked.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Likeness Desk free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Likeness Desk is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional voluntary support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'jwt-inspector-guard') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What cryptographic engines and MCP tools are included in JWT Inspector Guard v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'JWT Inspector Guard v2.6.0 combines a hardened Python 3 standard-library loopback server on 127.0.0.1:8124 with a browser Web Crypto God-Mode workstation. It supports HS256/HS384/HS512 and RS256/ES256 JWK signature verification, fail-closed alg:none rejection, a 1,954-word HMAC dictionary cracker, RFC 9449 ECDSA P-256 DPoP proof signing and verification, RFC 7517 JWKS rotation audits, empirical timing side-channel benchmarks, and 11 JSON-RPC 2.0 stdio MCP tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does JWT Inspector Guard protect tokens and local loopback security?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'All decoding, verification, cracking, and DPoP signing execute locally with zero cloud uploads and zero external CDN requests. The :8124 server enforces strict loopback Host and exact-port Origin 403 allowlists, 1 MiB request body caps (413), all 4 HTTP security headers with loopback CSP, and XSS-safe DOM text rendering.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is JWT Inspector Guard free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. JWT Inspector Guard is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional community support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'hexstrike-arsenal') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What defensive engines and MCP tools are included in HexStrike Security Arsenal v3.2.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'HexStrike Security Arsenal v3.2.0 pairs a hardened Python 3 standard-library loopback daemon on 127.0.0.1:8138 with a pure-JS Studio God-Mode defensive cockpit. It indexes 156 security tools with shell-quoted command synthesis, performs loopback-enforced TCP socket probes (max 64 ports), grades live loopback or pasted HTTP security headers honestly, calculates exact Shannon byte entropy (0.0-8.0 bits/byte), audits local code for shell/eval/innerHTML/secret sinks, and exposes 8 JSON-RPC 2.0 stdio MCP tools (hexstrike_list_tools, hexstrike_generate_cmd, hexstrike_port_scan, hexstrike_target_intel, hexstrike_generate_report, hexstrike_audit_headers, hexstrike_shannon_entropy, hexstrike_audit_repo).'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does HexStrike prevent OS command injection, SSRF, path traversal, and DNS rebinding?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The :8138 daemon enforces strict loopback Host allowlisting (400 on DNS-rebinding hosts), loopback-only CORS (403 on cross-origin POST/OPTIONS), 64 KiB POST caps (413), CSP and security headers, Path.is_relative_to() containment, and loopback-only default scanning. Backend modules eliminate create_subprocess_shell in favor of allowlisted create_subprocess_exec argument lists, HTML-escape all reports, and block RFC1918/IMDS SSRF targets.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is HexStrike Security Arsenal free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. HexStrike Security Arsenal is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'ghidra-mcp-bridge') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What binary formats and MCP tools are included in GhidraMCP Bridge v3.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GhidraMCP Bridge v3.6.0 pairs a hardened Python 3 standard-library loopback daemon on 127.0.0.1:8131 with a pure-JS Studio God-Mode binary workstation. It parses ELF32/ELF64, PE32/PE32+, Mach-O 32/64-bit, and WASM headers and sections, calculates per-section Shannon entropy (flagging >= 7.0 bits/byte as PACKED / ENCRYPTED), generates bounded 16-byte hex dumps, integrates Radare2, GNU Binutils, and NSA Ghidra Headless, and exposes 8 JSON-RPC 2.0 MCP tools over both HTTP (/api/mcp) and CLI stdio (ghidra-mcp-bridge mcp).'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does GhidraMCP Bridge prevent command injection, arbitrary file reads, and cross-origin abuse?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The :8131 daemon enforces strict loopback Host and exact-port CORS Origin 403 validation (with Vary: Origin and zero wildcard ACAO), emits all 4 HTTP security headers, disables /assets/ directory listings (403), caps POST payloads at 1 MiB (413), validates all symbol and address arguments against ^[A-Za-z0-9_.@:$+-]{1,128}$ before invoking r2/objdump/Ghidra, and verifies executable binary magic bytes (ELF/PE/Mach-O/WASM) so plaintext or config files are rejected.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is GhidraMCP Bridge free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. GhidraMCP Binary Reverse Engineering Bridge is 100% free and open-access under the MIT license with zero paywalls, zero external font/CDN egress, and optional support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'gelato-connector') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What engines and MCP tools are included in Gelato Connector v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Gelato Connector v2.6.0 pairs a hardened Python 3.10+ standard-library loopback daemon on 127.0.0.1:8116 with a pure-JS Studio God-Mode deck covering 7 curated print products with real Gelato Order API v4 productUid values, 10 bundled local production hubs (US, CA, UK/GB, DE, FR, IT, ES, NL, AU, JP), an FX-safe multi-currency margin engine, a 300-DPI and DTG bleed auditor, an SSRF-guarded Order API v4 draft payload builder, and 6 JSON-RPC 2.0 stdio MCP tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Gelato Connector prevent cross-currency margin distortion and SSRF attacks?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Destination hub shipping costs (including JPY, EUR, GBP, CAD, and AUD) are converted into the chosen calculation currency before computing COGS, profit, and cross-border freight savings. The :8116 daemon enforces loopback Host and exact-port Origin 403 checks, disables /assets/ directory listings, emits all 4 HTTP security headers, defaults orderType to draft, and rejects file://, http://, localhost, private RFC1918, and 169.254.169.254 IMDS artwork URLs across both REST and MCP.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Gelato Connector free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Gelato Connector is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'mcp-lens') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What capabilities and MCP tools are included in MCP Lens v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'MCP Lens v2.6.0 is a zero-dependency Python 3.10+ stdio/SSE traffic sniffer, BPE token weight auditor, lossless JSON Schema minifier, hardened Dual-Theme Web Cockpit on 127.0.0.1:8109, Unicode U+2800 Braille TUI, and native stdio JSON-RPC 2.0 MCP server (mcp-lens mcp) exposing 6 tools: mcp_audit_schema_tokens, mcp_minify_schema, mcp_parse_frame, mcp_get_traffic, mcp_replay_tool, and mcp_diagnostics.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does MCP Lens protect local agent traffic and eliminate external egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'MCP Lens binds to 127.0.0.1:8109 with strict loopback Host validation, exact-port Origin 403 enforcement across GET/POST/OPTIONS, all four HTTP security headers plus strict loopback CSP, a 1 MiB POST body cap, disabled directory listings, zero external CDN requests, and zero innerHTML DOM sinks.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is MCP Lens free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. MCP Lens is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'neuro-memory-daemon') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'How does Neuro-Memory Daemon v2.9.0 store and recall agent memories locally?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Neuro-Memory Daemon runs pure standard-library Python 3.9+ with SQLite WAL persistence (~/.neuro-memory/), 3-factor Spike-Timing-Dependent Plasticity (STDP), Hippocampal CA3/CA1 associative pattern completion, Ebbinghaus retention decay, and a 21-tool MCP server over stdio and loopback HTTP 127.0.0.1:8094.'
              }
            },
            {
              '@type': 'Question',
              'name': 'What loopback security and zero-egress controls protect the :8094 workstation?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The HTTP server enforces strict loopback Host and exact-port Origin HTTP 403 validation across GET, HEAD, POST, PUT, DELETE, and OPTIONS, emits X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and strict loopback CSP headers, caps POST bodies at 1 MiB (HTTP 413), validates JSON and query parameters (HTTP 400 / JSON-RPC -32700), confines Obsidian note/wiki/canvas writes via realpath checks, and makes zero external font or CDN requests.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Neuro-Memory Daemon free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Neuro-Memory Daemon is 100% free and open-access under the Apache-2.0 license with zero paywalls or license gates. Optional support is available via Stripe Buy Us a Coffee or Solana community tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'etsy-connector') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What engines and MCP tools are included in Etsy Connector v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Etsy Connector v2.6.0 pairs a hardened Python 3 standard-library loopback server on 127.0.0.1:8108 with an interactive browser God-Mode deck featuring a 13-tag and 140-character SEO auditor, an Etsy fee and break-even calculator covering 0%, 12% (>=$10k/yr), and 15% (<$10k/yr) Offsite Ads tiers, Printify REST API v1 and Gelato Ecommerce API v4 POD payload builders, RFC 7636 OAuth 2.0 PKCE S256, and 8 JSON-RPC 2.0 stdio MCP tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Etsy Connector protect shop credentials and live Etsy API writes?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'All local API mutations enforce strict loopback Host and exact-port Origin 403 checks, a 1 MiB body cap, and owner-only 0600 credential storage in ~/.etsy_connector_config.json. Live draft creation, shop updates, and image/file uploads run in dry-run mode by default unless confirm=true or ETSY_ALLOW_LIVE_WRITES=1 is explicitly supplied.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Etsy Connector free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Etsy Connector is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'envguard-secrets-vault') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What cryptography and security engines are included in EnvGuard Secrets Vault v2.6.0?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'EnvGuard Secrets Vault v2.6.0 pairs a pure-Python stdlib backend on 127.0.0.1:8088 with an interoperable in-browser Web Crypto engine using PBKDF2-HMAC-SHA256 (600,000 default iterations, strictly bounded [100,000, 2,000,000]) + NIST FIPS 197 AES-256-CTR (128-bit counter) + HMAC-SHA256 Encrypt-then-MAC, GF(256) Shamir secret sharing with SHA-256 share checksum verification, a TTL rotation sentinel, and 11 JSON-RPC 2.0 stdio MCP tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does EnvGuard Secrets Vault ever upload .env files or API keys to the cloud?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'No. All secret scanning, vault encryption, Shamir quorum splitting, and rotation audits execute strictly locally in your browser or on the hardened 127.0.0.1:8088 loopback daemon with strict Host/Origin allowlists, 1 MiB body limits, and zero HTTP filesystem path exposure.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is EnvGuard Secrets Vault free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. EnvGuard Secrets Vault is 100% free and open-access under the MIT license with zero paywalls, zero license keys, and optional support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (tool.id === 'azoth-local-agent') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What does AZOTH Local Archon Agent v3.1.0 include?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'AZOTH Local Archon Agent runs a hardened FastAPI cockpit on 127.0.0.1:8136 with multi-engine routing (Ollama, Hermes, AGY, Codex, Grok CLI, Claude, Gemini), SSRF-guarded Playwright browser control, DuckyScript automation studio, stateful Python workspace REPL, and 36 JSON-RPC 2.0 MCP stdio tools.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does AZOTH Local Archon Agent protect local execution endpoints?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'It enforces a pure ASGI LoopbackSecurityMiddleware with strict loopback Host and Origin allowlists, per-boot CSPRNG X-Azoth-Token gating on all privileged execution and mutation routes, a 1 MiB body limit, is_relative_to() workspace containment, and public HTTP/HTTPS SSRF guards.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is AZOTH Local Archon Agent free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. AZOTH Local Archon Agent is 100% free and open-access with zero paywalls, zero license keys, and optional community support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
    } else if (station) {
      graph.push({
        '@type': 'SoftwareApplication',
        '@id': `${fullUrl}#workstation-software`,
        'name': station.name,
        'applicationCategory': 'DeveloperApplication',
        'operatingSystem': 'Web, Linux, macOS, Windows, ZothOS',
        'softwareVersion': station.version || '2.3.0',
        'description': station.description || `Interactive workstation for ${station.name} (${station.band}) inside Zoth Studio v2.`,
        'author': { '@id': 'https://nullai.tech/#person' },
        'creator': { '@id': 'https://nullai.tech/#person' },
        'offers': {
          '@type': 'Offer',
          'price': '0',
          'priceCurrency': 'USD'
        }
      });

      if (station.id === 'ax-powerhouse') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What can I audit, validate, and compile in Zoth AX Powerhouse & Contract Studio?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Zoth AX Powerhouse probes live Studio discovery manifests (/llms.txt, /ai.txt, /.well-known/mcp.json, /.well-known/agent.json, /robots.txt, /sitemap.xml, /api/tools.json, /api/index.json), validates all 6 AX contract specs (llms.txt, ai.txt, robots.txt, mcp.json, agent.json, and Schema.org JSON-LD @graph), and compiles downloadable synchronized 6-file AX bundles.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does Zoth AX Powerhouse send my private schemas or contract drafts to external servers?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'No. All 6 AX validators and bundle compilation execute 100% client-side in your browser via src/utils/axContractEngine.js, with optional CSRF-protected loopback verification on 127.0.0.1:3000 via GET /api/studio/ax/audit and POST /api/studio/ax/validate.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Zoth AX Powerhouse free and unlocked for commercial or personal sites?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Zoth AX Powerhouse & Contract Studio is 100% free and open-access with zero paywalls, zero gated exports, and optional community support via Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'agent-composer') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'How does the Multi-Agent DAG Composer execute multi-step pipelines?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The DAG Composer validates acyclicity with DFS cycle detection, groups independent stages into parallel execution waves using Kahn topological sorting, interpolates {{input}} and {{nodeId.output}} templates, and dispatches each step to real loopback providers (Ollama :11434, AGY-Hermes :18000, Azoth :8136, Neuro-Memory :8094) or deterministic local JavaScript transforms.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Do my prompts, DAG topologies, or local model outputs leave my machine?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'No. Pipeline state persists locally in browser localStorage and live execution endpoints bind strictly to 127.0.0.1 loopback with cross-origin CSRF protection. You can also export any DAG as portable JSON, YAML, or a standalone stdlib Python 3 script.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is the Multi-Agent DAG Composer free and unlocked without a paywall?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Multi-Agent DAG Composer & Pipeline Foundry is 100% free and open-access with zero paywalls, zero license keys, and optional community support via Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'brand') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What vector seals, studio emblems, and token formats can I export from the Zoth Brand Assets Kit?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'You can customize and download 6 parametric XML-escaped SVG alchemical seals and cyber-sigils (plus 1024px PNG raster exports), download verified Light and Dark GhostByte emblems and OpenGraph artwork, audit Editorial Ivory and Obsidian Gold WCAG 2.1 contrast ratios, and export CSS custom properties, W3C Design Tokens JSON, Tailwind presets, and attribution snippets.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does the Brand Assets & Alchemical Seals Forge run offline with zero external requests?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. All SVG synthesis, hex validation, XML escaping, WCAG 2.1 contrast math, and 1024px PNG canvas rasterization run 100% client-side in your browser via src/utils/brandAssetEngine.js with self-hosted WOFF2 typography and zero external font or API egress.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is the Zoth Studio Brand Assets & Alchemical Seals Kit 100% free and open-access?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Every SVG seal, 1024px PNG export, studio emblem download, and design-token bundle is 100% free and unlocked by default with zero paywalls or license gates, supported optionally by Buy Us a Coffee (Stripe) or Solana community tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'bus-monitor') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What loopback services and telemetry does Zoth Swarm NOC & Signal Bridge v2.3.0 monitor?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Zoth Swarm NOC & Signal Bridge runs real concurrent loopback TCP and HTTP probes via GET /api/studio/bus/telemetry across 12 core ZothOS services (:3000 Studio, :8094 Neuro-Memory, :8102 Signal Bridge, :5225 SimpleX CLI, :8787 Vault, :11434 Ollama, :18000 AGY-Hermes, :8110 Budget Sentinel, :8114 Voice Call, :8135 Adytum/Netrunner, :8136 AZOTH Agent, and :8989 Swarm Coordinator), measures real p50/p95 RTT, inspects live :8102 agent sessions, and detects Unix domain sockets under /run/zoth.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does the Bus Monitor prevent SSRF, DNS rebinding, and external data leaks?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'POST /api/studio/bus/ping restricts probes strictly to 127.0.0.1 unprivileged ports (1024..65535) and rejects any external host or metadata IP with HTTP 400. All /api/studio/* GET and POST endpoints enforce strict loopback Host header allowlists (returning 403 on untrusted hosts) and Origin checks on writes, while HMAC-SHA256 envelope signing runs 100% client-side in WebCrypto with zero external requests.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Zoth Swarm NOC & Signal Bridge free and open-access without paywalls?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Every loopback sweep, targeted port ping, WebCrypto HMAC-SHA256 envelope verification, and JSON/CSV/Markdown diagnostic report export is 100% free and open-access with zero paywalls, supported optionally via Stripe Buy Us a Coffee or Solana community tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'chronicle') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What does Zoth Chronicle Hub & Engineering Horizon v2.3.0 provide online and offline?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'When running locally alongside zoth-memory-vault (:8161), Chronicle Hub proxies live SQLite FTS5 archive search, continuity recall, friction pattern radar, and sanitized unfinished loops through Studio loopback (/api/studio/chronicle/{summary,recall,search}). When offline or hosted statically, it provides a 100% in-browser JSONL/JSON/Markdown session transcript analyzer, full-text filter, friction marker extractor, verified Studio v2.0–v2.3.0 release chronicle, and sanitized JSON/Markdown/CSV exports.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Chronicle Hub protect local privacy, home paths, and loopback APIs?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'All Studio proxy endpoints enforce strict loopback Host header validation (returning 403 on DNS-rebinding hosts) and Origin checks on POST calls, automatically redact literal host home paths to ~/ before rendering or exporting, and neutralize spreadsheet formula injection on CSV exports with zero external telemetry.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Zoth Chronicle Hub free and open-access without paywalls or license locks?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Zoth Chronicle Hub & Engineering Horizon is 100% free and open-access with zero paywalls, zero gated exports, and optional community support via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'cockpit') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What does The Cockpit (Sovereign Operator Command v2.3.0) monitor locally and offline?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'When connected to Zoth Studio on 127.0.0.1:3000, The Cockpit aggregates live host CPU %, 1m/5m/15m load averages, RAM MiB, root disk GiB, /sys/class/thermal temperatures, optional NVIDIA GPU stats, core enclave daemons (:8094, :8102, :8787, :11434, :18000, :8161), and an 91-port loopback fleet health matrix via GET /api/studio/cockpit. When accessed remotely or statically, it degrades honestly to a browser hardware inspector alongside the full 85-tool / 45-workstation fuzzy Command Palette and diagnostic exporter.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does The Cockpit prevent DNS-rebinding exfiltration and external telemetry leaks?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GET /api/studio/cockpit, /api/studio/host, and /api/studio/fleet enforce strict loopback Host header allowlists (returning HTTP 403 on untrusted hosts), automatically redact literal home directory paths to ~/ before serialization, neutralize CSV spreadsheet formula injection, and execute with zero external CDN or analytics requests.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is The Cockpit 100% free and open-access without paywalls?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. The Cockpit workstation and its companion ZothOS CLI (/usr/local/bin/zoth-cockpit) are 100% free and unlocked by default with zero paywalls or license modals, supported voluntarily via Buy Us a Coffee on Stripe or Solana tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'connectors') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What AI providers, CLI harnesses, and MCP bridges does Zoth Connectors Hub probe?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Zoth Connectors Hub probes local AI inference gateways (AGY-Hermes Proxy :18000, Ollama :11434, LM Studio :1234, vLLM :8000) with measured latency and model counts, checks CLI agent binary presence (hermes, agy, claude, codex, gemini, opencode), monitors core Zoth loopback bridges (:8094, :8102, :8787, :8161, :5173, :8136, :8109, FieldKit stdio), and lists sanitized local MCP servers via GET /api/studio/connectors.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Connectors Hub prevent SSRF, DNS-rebinding, and plaintext API key leaks?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GET /api/studio/connectors enforces loopback Host header validation (HTTP 403 on untrusted hosts), while POST /api/studio/connectors/probe enforces loopback Host and Origin checks plus strict SSRF validation permitting only 127.0.0.1 unprivileged ports 1024..65535 (HTTP 400 on external, RFC1918, or metadata hosts). Zero plaintext API keys are stored in localStorage or emitted in API/DOM output; all generated MCP JSON, .env, Hermes YAML, and Codex TOML configs strictly emit ${ENV_VAR} placeholders and redact home paths to ~/.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Connectors Hub free and open-access with offline config generation?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Connectors Hub is 100% free and unlocked by default with zero paywalls or license modals. When opened statically without the local :3000 server, it switches cleanly to an honest offline browser fallback while keeping all MCP JSON, .env, Hermes YAML, Codex TOML, and sanitized JSON/Markdown/CSV generators fully functional, supported optionally via Stripe Buy Us a Coffee or Solana community tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'consensus') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'How does the Byzantine Consensus Battle Arena calculate quorum safety and SHA-256 Merkle receipts?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Byzantine Consensus Battle Arena enforces exact BFT quorum math (N >= 3f + 1, f_max = floor((N - 1) / 3), Q = max(2f + 1, floor(2N / 3) + 1)) across 4 to 7 domain validators or up to 4 local loopback models, returning QUORUM_REACHED, BYZANTINE_SPLIT, or FAULT_THRESHOLD_EXCEEDED and sealing every round into a verifiable FIPS 180-4 SHA-256 binary Merkle receipt.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Consensus Battle Arena protect local model gateways against SSRF and DNS rebinding?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GET /api/studio/consensus/models and POST /api/studio/consensus/run enforce strict loopback Host and Origin header validation (returning HTTP 403 on untrusted hosts or cross-origin requests), cap request bodies at 64 KB, reject external URLs or arbitrary hosts with HTTP 400, restrict model dispatch exclusively to 127.0.0.1:18000 (AGY-Hermes) and 127.0.0.1:11434 (Ollama) with <= 12s timeouts, redact home paths to ~/, and neutralize CSV formula injection.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Byzantine Consensus Battle Arena free and open-access offline and online?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Byzantine Consensus Battle Arena is 100% free and unlocked by default with zero paywalls or license locks. Its deterministic in-browser multi-agent diff arbiter, SHA-256 Merkle verifier, and sanitized JSON/Markdown/CSV exports work completely offline, supported voluntarily via Stripe Buy Us a Coffee or Solana community tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'cyberpunk-hud') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What live telemetry and Shannon entropy analysis does Cyberpunk Telemetry HUD Cockpit provide?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'When connected to Zoth Studio on 127.0.0.1:3000 via GET /api/studio/cyberpunk-hud, Cyberpunk Telemetry HUD Cockpit aggregates live host CPU %, 1m/5m/15m loadavg, RAM, root disk, /sys/class/thermal zones, NVIDIA GPU, PipeWire audio, core enclave daemons, and 91-port loopback latency percentiles (p50/p95/max), while computing exact Shannon entropy (H = -sum p_i log2 p_i in bits/byte) and deterministic FIPS 180-4 SHA-256 frame receipts.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Cyberpunk Telemetry HUD Cockpit prevent DNS-rebinding leaks and external network egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GET and HEAD /api/studio/cyberpunk-hud enforce strict loopback Host header allowlists (returning HTTP 403 on untrusted hosts), automatically redact local home directory paths to ~/ before serialization, neutralize CSV spreadsheet formula injection, and execute with zero external CDN, font, or analytics network requests.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Cyberpunk Telemetry HUD Cockpit 100% free and functional offline?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Cyberpunk Telemetry HUD Cockpit is 100% free and open-access with zero paywalls or license modals. When opened statically without the local :3000 server, it switches honestly to BROWSER_OFFLINE_FALLBACK using real browser runtime metrics while keeping the interactive Shannon entropy analyzer, SHA-256 frame receipt generator, and sanitized JSON/Markdown/CSV exporters fully functional, supported optionally via Stripe Buy Us a Coffee or Solana community tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'edge-forge') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'Does Zoth Edge Forge assemble and execute real WebAssembly 1.0 binaries in the browser?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Zoth Edge Forge includes a pure zero-dependency WebAssembly 1.0 binary assembler that emits spec-compliant \\0asm modules (add_i32, fib_i32, checksum_xor, clamped_scale), parses Type/Function/Export/Code sections with exact offsets and FIPS 180-4 SHA-256 digests, runs live WebAssembly.instantiate() right in the browser, and downloads real .wasm binaries.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Edge Forge secure local host toolchain probing and WAT compilation?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GET/HEAD /api/studio/edge-forge and /api/edge/telemetry enforce strict loopback Host allowlists (HTTP 403 on untrusted hosts), while POST /api/studio/edge-forge/compile enforces loopback Host and Origin checks (HTTP 403 cross-origin), a 64 KB body limit (HTTP 413), shell-free execFileSync invocation of local wat2wasm inside an isolated temporary directory, home-path redaction to ~/, and CSV formula neutralization.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Zoth Edge Forge 100% free and functional offline without local compilers?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Zoth Edge Forge is 100% free and open-access with zero paywalls or license locks. When opened statically without the local :3000 server, it switches honestly to BROWSER_OFFLINE_FALLBACK while keeping WebAssembly binary synthesis, live execution, Netlify/Cloudflare/WASI/OCI/KVM artifact generation, request dry-run simulation, and sanitized JSON/Markdown/CSV exports completely usable, supported optionally via Stripe Buy Us a Coffee or Solana community tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'github-tool') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What does Zoth GitHub Studio audit across local dual-org repositories and offline browser inputs?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Zoth GitHub Studio inspects local git, gh, gpg, and ssh toolchains alongside ~/NullAITech/ repositories over loopback 127.0.0.1:3000 (checking NullAITech + 1nc0gn30 dual-org remote parity, detached HEAD, dirty files, ahead/behind drift, and embedded credential leaks), and runs 100% client-side analyzers for pasted git status/remote output, Conventional Commits semver release notes, GitHub Actions CI-gate workflow linting, and SSH/GPG commit-signing playbooks.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does Zoth GitHub Studio ever read GH_TOKEN, ~/.config/gh/hosts.yml, or SSH private keys?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'No. GET/HEAD /api/studio/github and POST /api/studio/github/audit strictly enforce loopback Host and Origin checks (HTTP 403 on untrusted hosts or cross-origin requests), 64 KB body caps (HTTP 413), strict repository slug allowlists without path traversal, shell-free execFileSync calls with token-stripped environments, zero reads of GH_TOKEN, ~/.config/gh/hosts.yml, ~/.git-credentials, or ~/.ssh/id_* private keys, and mandatory ~/ plus token-shape redaction.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Zoth GitHub Studio 100% free and usable offline on static deployments?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Zoth GitHub Studio is 100% free and unlocked by default with zero paywalls or license modals. When opened statically without the local :3000 daemon, it switches honestly to BROWSER_OFFLINE_FALLBACK while keeping offline git status/remote auditing, Conventional Commit release synthesis, GitHub Actions workflow security linting, SSH/GPG .gitconfig generation, and formula-safe JSON/Markdown/CSV exports fully usable, supported optionally via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }

      if (station.id === 'ide') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What code analysis, diffing, and evaluation capabilities does Sovereign Operator IDE & Code Foundry include?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Sovereign Operator IDE & Code Foundry pairs a multi-file browser code editor with a zero-dependency multi-language AST and symbol outline extractor (JavaScript, JSX, TypeScript, Python, Rust, JSON, YAML, Markdown), a deterministic static security and hygiene linter, an LCS unified diff and .patch workbench, a safe recursive-descent pure-expression evaluator with zero eval() or new Function(), and read-only loopback :3000 host toolchain and ~/NullAITech/ file inspection.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does the loopback IDE API prevent path traversal, symlink escapes, secret-file reads, and DNS rebinding?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GET/HEAD /api/studio/ide and POST /api/studio/ide/inspect enforce strict loopback Host and Origin header validation (HTTP 403 on untrusted hosts or cross-origin requests), 64 KB request body and file read caps (HTTP 413), strict repository slug validation, fs.realpathSync containment checks blocking .. traversal and symlink escapes, a mandatory secret-file denylist (.env*, *.pem, *.key, id_rsa*, id_ed25519*, hosts.yml, .git-credentials, *.db), zero disk writes or code execution on the host, and automatic ~/ home-path and token-shape redaction.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Sovereign Operator IDE & Code Foundry 100% free and functional offline with zero external CDN requests?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Sovereign Operator IDE & Code Foundry is 100% free and unlocked by default with zero paywalls, zero license modals, and zero external CDN or font requests. When opened statically without the local :3000 server, it switches honestly to BROWSER_OFFLINE_FALLBACK while keeping multi-file editing, AST outlining, static security linting, unified diffing, pure-expression evaluation, and formula-safe JSON/Markdown/CSV/patch exports fully functional, supported optionally via Stripe Buy Us a Coffee or Solana community tips.'
              }
            }
          ]
        });
      }
      if (station.id === 'math-pillars') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'Which mathematical domains and solvers are included in Six Mathematical Pillars Academy?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Six Mathematical Pillars Academy runs deterministic zero-egress solvers for all six pillars plus Byzantine BFT Quorum bounds: Linear Algebra (dot product, cosine similarity, scaled dot-product attention, KV-cache footprint), Multivariable Calculus (decoupled AdamW trajectories, L2 gradient clipping, LoRA parameter budgets), Probability & Information Theory (log-sum-exp softmax, top-p nucleus cutoff, Shannon entropy, perplexity, KL divergence), Hessian & Loss Manifolds (2x2 eigenvalues, condition number, definiteness, matrix-free HVP), Lyapunov & Phase Dynamics (clamped exponential divergence, OLS exponent estimation, coherence index), Neuromorphic STDP (causal LTP, anti-causal LTD, neutral Δw(0)=0, bounded [0,1] traces), and Byzantine BFT Quorum (N >= 3f + 1, Q = 2f + 1).'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Six Mathematical Pillars Academy guarantee numerical determinism and zero cloud egress?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'All calculations execute deterministically via the pure zero-dependency mathPillarsEngine module mirrored byte-identically between browser and loopback Studio API (/api/studio/math-pillars and /api/studio/math-pillars/evaluate) with zero eval(), zero new Function(), zero Math.random(), strict finite-number guards, SHA-256 verification receipts, and formula-safe JSON, Markdown, CSV, and LaTeX exports.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Six Mathematical Pillars Academy 100% free and usable offline?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Six Mathematical Pillars Academy and the Theory Academy (/docs/math) are 100% free, open-access, and unlocked by default with zero paywalls, zero license modals, and zero external CDN requests. Optional community support is available via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (station.id === 'mission-control') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What live loopback telemetry and planning tools does Zoth Mission Control & Fleet Dispatcher v2.5.1 provide?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Zoth Mission Control & Fleet Dispatcher aggregates live 91-port loopback fleet health and p50/p95 RTT latency (/api/studio/fleet), core daemon status and KVM readiness (/api/studio/status), read-only Hermes Agent Gateway and WebChat observability (/api/studio/hermes/status), and Konsole Relay posture (/api/studio/konsole-relay) through GET /api/studio/mission-control, paired with a deterministic Kahn Mission DAG wave scheduler, PBFT quorum verifier (N >= 3f + 1), incident triage board, and formula-safe JSON/Markdown/CSV/YAML exports.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does Mission Control protect running daemons and block DNS rebinding or cross-origin requests?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'GET/HEAD /api/studio/mission-control and POST /api/studio/mission-control/plan are strictly read-only and non-destructive, enforce loopback Host and Origin header validation (returning HTTP 403 on untrusted hosts or cross-origin requests), cap POST payloads at 64 KB (HTTP 413), redact literal host home paths to ~/ and strip token shapes, and never disturb running daemons.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Zoth Mission Control & Fleet Dispatcher 100% free and usable offline without a local daemon?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Zoth Mission Control is 100% free and open-access with zero paywalls, zero blur locks, and zero external CDN requests. When opened statically without local :3000 access, it switches honestly to BROWSER_OFFLINE_FALLBACK while keeping Mission DAG wave planning, cycle detection, PBFT quorum checks, and SHA-256 verified JSON/Markdown/CSV/YAML exports fully functional in-browser, supported optionally via Stripe Buy Us a Coffee or Solana tips.'
              }
            }
          ]
        });
      }
      if (station.id === 'models') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'Which local model runtimes and VRAM metrics does Local Models Console v2.4.1 inspect?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Local Models Console aggregates strictly read-only loopback probes across Ollama (127.0.0.1:11434 /api/tags and /api/ps VRAM residency), AGY-Hermes Proxy (127.0.0.1:18000 /v1/models), optional LM Studio (:1234), vLLM (:8000), and llama.cpp (:8080) servers, plus read-only nvidia-smi GPU VRAM telemetry via GET /api/studio/models without ever triggering automatic model pulls or loads.'
              }
            },
            {
              '@type': 'Question',
              'name': 'How does the GGUF Weight + KV-Cache VRAM Fit Calculator size models for a Quadro P1000 or custom GPU?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The deterministic modelsConsoleEngine (mirrored byte-identically between browser and POST /api/studio/models/estimate) computes GGUF weight memory from parameter count and bits-per-weight (Q4_K_M, Q5_K_M, Q6_K, Q8_0, FP16), GQA/MHA KV-cache memory (2 * layers * kvHeads * headDim * contextLen * kvBytes), and CUDA/GGML runtime overhead to emit FITS_VRAM, PARTIAL_CPU_OFFLOAD, or EXCEEDS_BUDGET verdicts, recommended GPU layers, and maximum context length.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Local Models Console 100% free, open-access, and safe to use offline?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Local Models Console is 100% free and open-access with zero paywalls, zero blur locks, and zero external egress. When opened statically without local :3000 access, it displays an explicit BROWSER_OFFLINE_FALLBACK curated snapshot while keeping the GGUF/KV-cache VRAM calculator, copy-only CLI/Modelfile/curl synthesizer, and SHA-256 verified JSON/Markdown/CSV exports working locally in-browser.'
              }
            }
          ]
        });
      }
      if (station.id === 'netlify-ax') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'What Netlify configuration and Edge Function checks does Zoth Netlify AX Console v2.4.1 perform?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Zoth Netlify AX & Serverless Edge Console parses netlify.toml, _redirects, and _headers to detect circular redirect loops, self-redirects, rules shadowed by earlier /* splats, invalid status codes, missing SPA rewrites, unpinned NODE_VERSION, missing security or WebGPU COOP/COEP headers, AEO discovery gaps, and plaintext secret patterns across a 14-point pre-deployment guardrail audit paired with an Edge and Serverless request router simulator.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Does Zoth Netlify AX Console read ~/.config/netlify credentials or run live remote deploys?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'No. Both GET/HEAD /api/studio/netlify-ax and POST /api/studio/netlify-ax/audit are strictly read-only, enforce loopback Host and Origin HTTP 403 guards and a 64 KB POST body cap (HTTP 413), never read ~/.config/netlify/config.json, .env* files, or NETLIFY_AUTH_TOKEN, and only synthesize safe copy-only CLI commands (such as netlify build --dry and netlify dev) without triggering remote mutations.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Zoth Netlify AX & Serverless Edge Console 100% free and usable offline?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Zoth Netlify AX Console is 100% free and open-access with zero paywalls, zero blur locks, and zero external egress. When opened without local :3000 loopback access, it enters BROWSER_OFFLINE_FALLBACK with the bundled Zoth Studio v2 netlify.toml snapshot while keeping the parser, redirect loop detector, request router simulator, 14-point guardrail auditor, and SHA-256 verified JSON/Markdown/CSV/TOML exports fully functional in-browser.'
              }
            }
          ]
        });
      }
      if (station.id === 'netrunner-memory') {
        graph.push({
          '@type': 'FAQPage',
          '@id': `${fullUrl}#faq`,
          'mainEntity': [
            {
              '@type': 'Question',
              'name': 'How does Lucy Netrunner Memory Hub v2.4.1 inspect the standing 127.0.0.1:8094 daemon without mutating live engrams?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Lucy Netrunner Memory Hub calls GET/HEAD /api/studio/netrunner-memory on local Zoth Studio (:3000), which executes strictly read-only GET probes to 127.0.0.1:8094 (/health, /api/stats, /api/memories?limit=24, and /api/graph), enforces loopback Host and Origin HTTP 403 guards, redacts host home directories to ~/, and never issues POST, PUT, or DELETE mutations to :8094.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Which STDP, retention, and hybrid recall algorithms run inside Lucy Netrunner Memory Hub?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'The zero-dependency netrunnerMemoryEngine (mirrored byte-identically between browser and POST /api/studio/netrunner-memory/evaluate with a 64 KB / HTTP 413 body limit) implements Asymmetric Hebbian STDP (Δw(0) = 0), Ebbinghaus retention R(t, S) = exp(-t / S) with 5 neuromodulator gain presets, Robertson-Sparck Jones BM25 + 96-dim hashed n-gram cosine similarity + temporal salience recall, and CA3/CA1 multi-hop associative trace propagation.'
              }
            },
            {
              '@type': 'Question',
              'name': 'Is Lucy Netrunner Memory Hub 100% free, zero-egress, and usable offline?',
              'acceptedAnswer': {
                '@type': 'Answer',
                'text': 'Yes. Lucy Netrunner Memory Hub is 100% free and open-access with zero paywalls, zero external font or CDN egress, dual Editorial Ivory Light and Obsidian Gold Dark themes, honest BROWSER_OFFLINE_FALLBACK operation when :3000 or :8094 is offline, copy-only CLI playbooks, and formula-safe JSON/Markdown/CSV exports with FIPS 180-4 SHA-256 receipts.'
              }
            }
          ]
        });
      }
    }
  } else if (path === '/swarm') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'How does the Pantheon Swarm Multiplexer (:8141) coordinate multi-agent tasks locally?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Pantheon Swarm Multiplexer decomposes engineering objectives into a typed Directed Acyclic Graph (DAG), dispatches isolated git worktrees to role-specialized local workers across Nous Research Hermes Agent, DeepSeek-Flash, or local Ollama models on 127.0.0.1:8141, and gates merges behind automated test and secret-scanner verifiers with zero cloud telemetry.'
          }
        },
        {
          '@type': 'Question',
          'name': 'How does /swarm relate to Zoth Mission Control (/workstations/mission-control) and Zoth Civilization?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': '/swarm documents the standalone 21-agent Pantheon Swarm Multiplexer (:8141) and its companion Zoth Egregore and Zoth Civilization projects, while /workstations/mission-control provides the live 91-port fleet supervisor, Hermes Gateway/WebChat observability, Konsole Relay monitor, and deterministic Mission DAG runbook planner over loopback :3000.'
          }
        },
        {
          '@type': 'Question',
          'name': 'Are Pantheon Swarm Multiplexer and all 85 Zoth Studio tools free and open-access?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Pantheon Swarm Multiplexer and all 85 Zoth Studio CLI and MCP tools are 100% free and open-access with zero paywalls or license gates, supported optionally via Stripe Buy Us a Coffee or Solana community tips.'
          }
        }
      ]
    });
  } else if (path === '/docs/math') {
    graph.push({
      '@type': 'LearningResource',
      '@id': `${fullUrl}#learning-resource`,
      'name': 'Six Mathematical Pillars Theory Academy',
      'description': routeMeta.description,
      'educationalLevel': 'Beginner to Advanced',
      'learningResourceType': 'Interactive Mathematical Reference & Proof Academy',
      'isAccessibleForFree': true,
      'provider': {
        '@id': `${siteConfig.url}/#organization`
      }
    });
    graph.push({
      '@type': 'FAQPage',
      '@id': `${fullUrl}#faq`,
      'mainEntity': [
        {
          '@type': 'Question',
          'name': 'What are the Six Mathematical Pillars of Zoth Studio v2?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'The Six Mathematical Pillars are: I. Linear Algebra (attention projections and KV-cache bounds), II. Multivariable Calculus (decoupled AdamW and LoRA rank budgets), III. Probability & Information Theory (softmax temperature, top-p nucleus, Shannon entropy, KL divergence), IV. Hessian & Loss Manifolds (curvature eigenvalues, condition number, matrix-free HVP), V. Lyapunov & Phase Dynamics (clamped orbital stability and coherence), and VI. Neuromorphic STDP (causal LTP/LTD synaptic plasticity with neutral Δw(0)=0), paired with Byzantine BFT Quorum bounds (N >= 3f + 1).'
          }
        },
        {
          '@type': 'Question',
          'name': 'Can I run and test the mathematical solvers interactively in the browser and CLI?',
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': 'Yes. Launch /workstations/math-pillars for editable inputs, live curves, step-by-step derivations, and JSON/Markdown/CSV/LaTeX proof exports, or verify the pure engine locally with npm run test:math-pillars.'
          }
        }
      ]
    });
  } else if (path.startsWith('/docs/math/')) {
    const pillarId = path.replace('/docs/math/', '');
    const pillar = mathPillars.find((p) => p.id === pillarId);
    if (pillar) {
      graph.push({
        '@type': 'TechArticle',
        '@id': `${fullUrl}#tech-article`,
        'headline': `Pillar ${pillar.numeral}: ${pillar.title}`,
        'description': `${pillar.subtitle}. Closed-form formulations, deterministic simulator, and reference code inside Zoth Studio v2.`,
        'author': {
          '@type': 'Organization',
          'name': 'NullAI Tech'
        },
        'publisher': {
          '@id': `${siteConfig.url}/#organization`
        }
      });
      graph.push({
        '@type': 'FAQPage',
        '@id': `${fullUrl}#faq`,
        'mainEntity': [
          {
            '@type': 'Question',
            'name': `What does Pillar ${pillar.numeral} (${pillar.title}) formalize in Zoth Studio v2?`,
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': `Pillar ${pillar.numeral} (${pillar.title}) formalizes ${pillar.subtitle.toLowerCase()} with closed-form equation "${pillar.tiers.Intermediate}", verified deterministically by src/utils/mathPillarsEngine.js and npm run test:math-pillars.`
            }
          },
          {
            '@type': 'Question',
            'name': `Where can I run custom inputs and export proofs for ${pillar.title}?`,
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': `Every slider on /docs/math/${pillar.id} runs the live deterministic solver in-browser, and /workstations/math-pillars provides full editable inputs, live SVG curves, step-by-step derivations, and JSON/Markdown/CSV/LaTeX exports with zero external telemetry.`
            }
          }
        ]
      });
    }
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph
  };
}

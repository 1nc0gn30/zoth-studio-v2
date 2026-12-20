import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Box,
  Paper,
  Typography,
  Chip,
  Button,
  IconButton,
  Stack,
  Collapse,
  Tooltip,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import PauseIcon from '@mui/icons-material/Pause';
import ReplayIcon from '@mui/icons-material/Replay';
import FullscreenIcon from '@mui/icons-material/Fullscreen';
import CodeIcon from '@mui/icons-material/Code';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import MovieFilterIcon from '@mui/icons-material/MovieFilter';
import TerminalIcon from '@mui/icons-material/Terminal';
import SovereignBand from '../sovereign/SovereignBand.jsx';
import { SovereignEyebrow } from '../sovereign/typography.jsx';
import {
  sampleProceduralSDF,
  resolveToolBrailleShape,
  SHAPE_DESCRIPTORS,
  renderBrailleDitherLines,
} from '../../motion/AsciiBrailleDitherEngine';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';

const DURATION_S = 15.0;
const ASCII_RAMP = ' ·,:;+*?%S#@';
const BRAILLE_RAMP = ' ⠁⠃⠇⠏⠟⠿⣿';

// Deterministic cubic-bezier(0.16, 1, 0.3, 1) approximation (EASE_OUT_EXPO)
function easeOutExpo(x) {
  const t = Math.max(0, Math.min(1, x));
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function prog(t, start, end) {
  return easeOutExpo(clamp01((t - start) / Math.max(0.001, end - start)));
}

// Per-tool motion metadata that overrides the category defaults.
export const TOOL_MOTION_OVERRIDES = {
  'zoth-autobot': {
    accent: '#D4AF37',
    secondary: '#34D399',
    archetype: 'swarm',
    anchorName: '5-Axis Equilibrium Governor & Bot Fleet Studio Lattice',
    formula: 'V = 0.34·G(H_shannon) + 0.30·D + 0.21·W(fill ≥ 68%) + 0.15·F · OpenAPI 3.1 · 18 Annotated MCP',
    badge: 'ZOTH AUTOBOT v4.3.0',
    clip: 'swarm',
    execLabel: '127.0.0.1:8192 DAEMON · OPENAPI 3.1 (56 ROUTES) · 18 ANNOTATED MCP · 10/10 DOCTOR',
    mcpLabel: 'AUTOBOT_SCAN_WINDOWS · AUTOBOT_ROUTE_BOT · AUTOBOT_BOT_STUDIO · AUTOBOT_BACKFILL_CORPUS',
    telemetrySub: '3/3 Runtimes (AGY · Hermes · Muse) · 76 Synced Bots · 100/100 Health · 10/10 Doctor · OpenAPI 3.1 (56 Routes) · 9/9 Proofs.',
  },
  'netlify-ax': {
    accent: '#D4AF37',
    secondary: '#38BDF8',
    archetype: 'matrix',
    anchorName: 'Netlify Edge Router & 14-Point Guardrail Topology Matrix',
    formula: 'Route(p) = EdgeFn(p) ▷ Redirects(p) ▷ Headers(p) · Cycles(G) = ∅ · Score ∈ [0,100]',
    badge: 'NETLIFY AX CONSOLE v2.4.0',
    clip: 'ax',
    execLabel: 'HYBRID BROWSER + 127.0.0.1:3000 READ-ONLY NETLIFY AX INSPECTOR',
  },
  'models': {
    accent: '#D4AF37',
    secondary: '#38BDF8',
    archetype: 'astrolabe',
    anchorName: 'Local GGUF Weight + GQA KV-Cache VRAM Telemetry Lattice',
    formula: 'VRAM = (Params · BPW / 8) + (2 · L · H_kv · D · Ctx · B_kv) + Overhead',
    badge: 'LOCAL MODELS CONSOLE v2.4.0',
    clip: 'memory',
    execLabel: 'HYBRID BROWSER + 127.0.0.1:3000 READ-ONLY MODEL INVENTORY',
  },
  'mission-control': {
    accent: '#D4AF37',
    secondary: '#34D399',
    archetype: 'astrolabe',
    anchorName: '91-Port Fleet Telemetry Matrix & Kahn Mission DAG Lattice',
    formula: 'Waves = Kahn(V, E) · N ≥ 3f + 1 · Q = 2f + 1 · p50/p95 Loopback RTT',
    badge: 'MISSION CONTROL v2.5.0',
    clip: 'swarm',
    execLabel: 'HYBRID BROWSER + 127.0.0.1:3000 READ-ONLY LOOPBACK SUPERVISOR',
    mcpLabel: 'GET /API/STUDIO/MISSION-CONTROL · POST /API/STUDIO/MISSION-CONTROL/PLAN',
    telemetrySub: '91-Port Fleet Matrix · Hermes Gateway & WebChat · Konsole Relay (:8797) · Kahn DAG Critical Path · PBFT Quorum · SHA-256 Exports.',
  },
  'math-pillars': {
    accent: '#D4AF37',
    secondary: '#34D399',
    archetype: 'astrolabe',
    anchorName: 'Six Mathematical Pillars & BFT Quorum Proof Lattice',
    formula: 'H(X) = -Σ p_i log₂ p_i · Δw(0) = 0 · exp(clamp(λt,-50,50)) · N ≥ 3f + 1',
    badge: 'MATH PILLARS v2.3.0',
    clip: 'docs',
    execLabel: 'HYBRID BROWSER + 127.0.0.1:3000 LOOPBACK ENGINE',
    mcpLabel: 'GET /API/STUDIO/MATH-PILLARS · POST /API/STUDIO/MATH-PILLARS/EVALUATE',
    telemetrySub: 'Linear Algebra Attention/KV-Cache · AdamW & LoRA · Shannon Entropy/KL · 2x2 Hessian/HVP · Clamped Lyapunov · Neutral STDP · Byzantine BFT.',
  },
  'hexstrike-arsenal': {
    accent: '#B91C1C',
    secondary: '#E5C158',
    archetype: 'shield',
    anchorName: 'Hexagonal Reticle Shield & Defensive Audit Lattice',
    formula: 'H(X) = -Σ p(b) log₂ p(b) · 156 Tools · 8 Stdio MCP Tools · 127.0.0.1:8138',
    badge: 'HEXSTRIKE ARSENAL v3.2.0',
    clip: 'hexstrike',
    execLabel: 'ON-DEMAND 127.0.0.1:8138 DAEMON · 8 STDIO MCP TOOLS',
    mcpLabel: 'HEXSTRIKE_AUDIT_HEADERS · HEXSTRIKE_SHANNON_ENTROPY · HEXSTRIKE_AUDIT_REPO',
    telemetrySub: '156-Tool Shell-Quoted Synthesizer · Loopback Socket Probe · HTTP Header & Shannon Entropy Auditors · Host/Origin 400/403 Guards.',
  },
  'ghidra-mcp-bridge': {
    accent: '#38BDF8',
    secondary: '#E8C46A',
    archetype: 'cfg',
    anchorName: 'Hexagonal CFG Lattice & Shannon Entropy Binary Engine',
    formula: 'H(X) = -sum p(b) log2 p(b) · ELF/PE/Mach-O/WASM · 8 JSON-RPC 2.0 MCP Tools',
    badge: 'GHIDRAMCP BRIDGE v3.6.0',
    clip: 'security',
    execLabel: '127.0.0.1:8131 LOOPBACK DAEMON · HTTP & STDIO MCP',
    mcpLabel: 'DECOMPILE_FUNCTION · INSPECT_SECTIONS_AND_ENTROPY · READ_HEX_DUMP',
    telemetrySub: 'Pure ELF/PE/Mach-O/WASM parser · Per-Section Shannon Entropy · 16-Byte Hex Dump · Ghidra/r2/Binutils · Host/Origin 403 Guards.',
  },
  'gelato-connector': {
    accent: '#2DD4BF',
    secondary: '#E8C46A',
    archetype: 'astrolabe',
    anchorName: '10-Hub Local POD Astrolabe & FX-Safe Margin Engine',
    formula: 'Net = Rev - (Prod + FX(Ship_hub -> curr)) - Fees · Order API v4 Drafts · 300 DPI',
    badge: 'GELATO CONNECTOR v2.6.0',
    clip: 'bridges',
    execLabel: '127.0.0.1:8116 LOOPBACK COCKPIT · 6 STDIO MCP TOOLS',
    mcpLabel: 'GELATO_CALCULATE_MARGINS · GELATO_CREATE_ORDER_PAYLOAD',
    telemetrySub: 'Product v3 & Order v4 · 10 Bundled Local Hubs · FX-Safe Margins · 300-DPI Bleed Auditor · HTTPS SSRF Guard.',
  },
  'etsy-pod-forge': {
    accent: '#FDBA74',
    secondary: '#E8C46A',
    archetype: 'waterfall',
    anchorName: '300-DPI Print Plate & 5-Cadre POD Mockup Forge',
    formula: 'Net = (Retail + Ship) - ($0.20 + 6.5% + 3%+$0.25 + r_ads) - COGS · 300 DPI RGBA',
  },
  'mcp-lens': {
    accent: '#38BDF8',
    secondary: '#D4AF37',
    archetype: 'waterfall',
    anchorName: 'Prismatic Hexagonal Lens & BPE Token Aperture',
    formula: 'T_bpe = ⌊0.95·P + 1.05·Σmax(1,(|w|+2)/4)⌋ · Lossless Schema Compression',
    badge: 'MCP LENS v2.6.0',
    clip: 'tools',
    execLabel: '127.0.0.1:8109 LOOPBACK COCKPIT · 6 STDIO MCP TOOLS',
    mcpLabel: 'MCP_AUDIT_SCHEMA_TOKENS · MCP_MINIFY_SCHEMA · MCP_REPLAY_TOOL',
    telemetrySub: 'StdioProxy Bounded Queue (256) · Strict Host/Origin 403 + CSP · 0 External CDNs · Dual-Theme UI.',
  },
  'etsy-connector': {
    accent: '#FDBA74',
    secondary: '#E8C46A',
    archetype: 'waterfall',
    anchorName: '13-Tag SEO Matrix & Printify/Gelato POD Bridge',
    formula: 'Net = Gross - ($0.20 + 6.5% + 3%+$0.25 + r_ads) - COGS · r_ads ∈ {0%, 12%, 15%}',
    badge: 'ETSY CONNECTOR v2.6.0',
    clip: 'bridges',
    execLabel: '127.0.0.1:8108 LOOPBACK COCKPIT · 8 STDIO MCP TOOLS',
    mcpLabel: 'ETSY_AUDIT_LISTING_SEO · ETSY_GENERATE_POD_PAYLOAD',
    telemetrySub: 'RFC 7636 PKCE S256 · 13-Tag SEO · 0%/12%/15% Offsite Ads & Break-Even · Printify & Gelato v4.',
  },
  'envguard-secrets-vault': {
    accent: '#E8C46A',
    secondary: '#6EE7B7',
    archetype: 'shield',
    anchorName: 'AES-256-CTR-HMAC Vault Seal & GF(256) Quorum Ring',
    formula: 'K = PBKDF2-SHA256(pwd, salt, 600k) · C = AES-256-CTR(M) · T = HMAC-SHA256(salt‖iv‖C)',
    badge: 'ENVGUARD VAULT v2.6.0',
    clip: 'hexstrike',
    execLabel: '127.0.0.1:8088 LOOPBACK DAEMON · 11 STDIO MCP TOOLS',
    telemetrySub: 'PBKDF2 600k + AES-256-CTR + HMAC-SHA256 · GF(256) Shamir Checksummed Quorum · TTL Rotation Sentinel.',
  },
  'agent-capsule-jail': {
    accent: '#38BDF8',
    secondary: '#34D399',
    archetype: 'capsule',
    anchorName: 'Capsule Seal / Namespace Ring',
    formula: 'r = 0.62 ± seal(θ, t) · six namespace arcs (mnt, pid, net, ipc, uts, user)',
    badge: 'BWRAP NAMESPACE JAIL',
    clip: 'tools',
    execLabel: '127.0.0.1:8105 LOCAL DAEMON · BUBBLEWRAP JAIL',
    telemetrySub: 'bwrap --unshare-all · --cap-drop ALL · prlimit / cgroup TasksMax · SHA-256 receipt per run.',
  },
  'agent-composer': {
    accent: '#D4AF37',
    secondary: '#34D399',
    archetype: 'swarm',
    anchorName: 'Topological DAG Wave Lattice',
    formula: 'W_k = { v ∈ V : indeg(v) = 0 } · Kahn parallel waves + DFS cycle guard',
    badge: 'MULTI-AGENT DAG FOUNDRY',
    clip: 'tools',
    execLabel: 'HYBRID BROWSER DAG + 127.0.0.1 LOOPBACK PROVIDERS',
    telemetrySub: 'Ollama :11434 · AGY-Hermes :18000 · Azoth :8136 · Neuro-Memory :8094 · Deterministic JS Transforms.',
  },
  'agent-egress-sentinel': {
    accent: '#EF4444',
    secondary: '#D4AF37',
    archetype: 'radar',
    anchorName: 'Userspace Egress Proxy & SNI Radar',
    formula: 'SNI(ClientHello) ∧ CIDR(RFC1918 ∪ 169.254/16) → ALLOW | 403 QUARANTINE',
    badge: 'USERSPACE EGRESS PROXY',
    clip: 'hexstrike',
    execLabel: '127.0.0.1:8095 RADAR · 127.0.0.1:8195 EGRESS PROXY',
    telemetrySub: 'Pre-relay TLS ClientHello SNI · RFC1918/169.254 SSRF Guard · 3 Stdio MCP Tools · v2.6.0.',
  },
  'agent-flight-recorder': {
    accent: '#38BDF8',
    secondary: '#D4AF37',
    archetype: 'timeline',
    anchorName: 'Chrono-Prism Oscilloscope & SHA-256 Chain',
    formula: 'H_i = SHA256(canonical_json(session, seq_i, offset_ms, type, payload, H_{i-1}))',
    badge: 'SHA-256 BLACK BOX',
    clip: 'tools',
    execLabel: '127.0.0.1:8104 LOCAL DAEMON · WAL SQLITE + SSE',
    telemetrySub: 'Append-Only SHA-256 Hash Chain · Live SSE Scrubber · 4 Stdio MCP Tools · v2.6.0.',
  },
  'azoth-local-agent': {
    accent: '#D4AF37',
    secondary: '#34D399',
    archetype: 'swarm',
    anchorName: 'Hardened Loopback Archon Ring',
    formula: 'R(t) = Host(127.0.0.1) ∧ Origin(loopback) ∧ Token(CSPRNG) → 36 MCP Tools',
    badge: 'ARCHON REACT AGENT',
    clip: 'swarm',
    execLabel: '127.0.0.1:8136 LOOPBACK COCKPIT · 36 MCP STDIO TOOLS',
    telemetrySub: 'Multi-Engine CLI/Ollama Router · SSRF-Guarded Playwright · DuckyScript Studio · v3.1.0.',
  },
  'ax-powerhouse': {
    accent: '#22D3EE',
    secondary: '#D4AF37',
    archetype: 'grid',
    anchorName: 'AX Contract Ontology & Well-Known Manifest Matrix',
    formula: 'AX(D) = { llms.txt, ai.txt, robots.txt, mcp.json, agent.json, @graph } · Drift(D) = 0',
    badge: 'AX CONTRACT STUDIO',
    clip: 'ax',
    execLabel: 'HYBRID BROWSER ENGINE + /api/studio/ax/{audit,validate}',
    telemetrySub: '10 Live Manifest Probes · 6-Spec Validator · 6-File Bundle Compiler · 85 Tools / 45 Workstations · v2.4.0.',
  },
  'brand': {
    accent: '#D4AF37',
    secondary: '#38BDF8',
    archetype: 'geometry',
    anchorName: 'Parametric Alchemical Seal & Dual-Theme Token Lattice',
    formula: 'CR(L1, L2) = (max(L1, L2) + 0.05) / (min(L1, L2) + 0.05) ≥ 4.5 · XML-Escaped SVG',
    badge: 'BRAND ASSETS & SEALS KIT',
    clip: 'tools',
    execLabel: '100% CLIENT-SIDE SVG/PNG FORGE + /api/studio/brand/tokens',
    telemetrySub: '6 Parametric SVG Seals · Editorial Ivory + Obsidian Gold Tokens · WCAG 2.1 Matrix · v2.3.0.',
  },
  'bus-monitor': {
    accent: '#38BDF8',
    secondary: '#34D399',
    archetype: 'swarm',
    anchorName: 'Loopback Star-Topology NOC & HMAC-SHA256 Signal Ring',
    formula: 'Host ∈ {127.0.0.1, localhost, [::1]} · p50/p95 RTT · MAC = HMAC-SHA256(K, ts‖nonce‖payload)',
    badge: 'SWARM NOC & SIGNAL BRIDGE',
    clip: 'bridges',
    execLabel: 'HYBRID CLIENT CRYPTO + /api/studio/bus/{telemetry,ping}',
    telemetrySub: '12 Loopback Service Probes · SSRF-Guarded Port Pinger · Live :8102 Sessions · v2.3.0.',
  },
  'netrunner-memory': {
    accent: '#C084FC',
    secondary: '#D4AF37',
    archetype: 'swarm',
    anchorName: 'Lucy STDP Synaptic Constellation & CA3/CA1 Causal Ring',
    formula: 'Δw(Δt) = A+ e^(-Δt/τ+) [Δt>0] · -A- e^(Δt/τ-) [Δt<0] · Δw(0)=0 · R(t,S)=e^(-t/S)',
    badge: 'LUCY NETRUNNER MEMORY HUB',
    clip: 'memory',
    execLabel: 'HYBRID READ-ONLY :8094 BRIDGE + /api/studio/netrunner-memory',
    telemetrySub: 'Read-Only 127.0.0.1:8094 Bridge · Asymmetric STDP (Δw(0)=0) · BM25 + Cosine Recall · CA3/CA1 · v2.4.0.',
  },
  'chronicle': {
    accent: '#C084FC',
    secondary: '#D4AF37',
    archetype: 'timeline',
    anchorName: 'Continuity Lattice & FTS5 Chronicle Horizon',
    formula: 'Chronicle(t) = Proxy(:3000 → :8161) ∪ LocalParse(JSONL ∪ MD) · PathRedact(~/ )',
    badge: 'CHRONICLE HUB · v2.3.0',
    clip: 'memory',
    execLabel: 'HYBRID BROWSER ANALYZER + /api/studio/chronicle/{summary,recall,search}',
    telemetrySub: 'Safe Epoch/ISO Normalization · FTS5 Archive Search · Offline JSONL/MD Parser · Sanitized CSV/MD/JSON · v2.3.0.',
  },
  'creatorplaybooks': {
    accent: '#F59E0B',
    secondary: '#38BDF8',
    archetype: 'grid',
    anchorName: '35-Mentor Playbook Lattice & Braille TUI',
    formula: 'C = 35 mentors · 115 plays · 20 cities · server.mjs(:5185) ∪ creatorplaybooks-tui',
    badge: 'CREATORPLAYBOOKS v1.1.0',
    clip: 'tools',
    execLabel: '100% OFFLINE CLIENT ENGINE + 127.0.0.1:5185 LOOPBACK API',
    telemetrySub: 'shared/creators.json · Host/Origin Allowlist · 5 Hermes Plugin Tools · U+2800 Braille TUI.',
  },
  'cockpit': {
    accent: '#34D399',
    secondary: '#D4AF37',
    archetype: 'radar',
    anchorName: 'Sovereign Operator Telemetry & 88-Port Loopback Radar',
    formula: 'Cockpit(t) = Host(CPU, RAM, Disk, Thermal, GPU) ∪ Fleet(88 ports) ∪ Palette(85+45)',
    badge: 'OPERATOR COMMAND · v2.3.0',
    clip: 'swarm',
    execLabel: 'HYBRID BROWSER INSPECTOR + GET /api/studio/cockpit (HOST 403)',
    telemetrySub: 'Live Host Sensors · 88-Port Fleet Matrix · Fuzzy Command Palette · Sanitized JSON/MD/CSV · v2.3.0.',
  },
  'connectors': {
    accent: '#D4AF37',
    secondary: '#38BDF8',
    archetype: 'swarm',
    anchorName: 'AI Provider, CLI & MCP Config Lattice',
    formula: 'Probe(127.0.0.1, p ∈ [1024,65535]) ∧ Redact(~/ , ${ENV_VAR}) → MCP ∪ .env ∪ YAML ∪ TOML',
    badge: 'CONNECTORS HUB · v2.3.0',
    clip: 'bridges',
    execLabel: 'HYBRID CONFIG FORGE + /api/studio/connectors{,/probe}',
    mcpLabel: 'GET /API/STUDIO/CONNECTORS · POST /PROBE',
    telemetrySub: 'AGY-Hermes :18000 · Ollama :11434 · 6 CLI Harnesses · 8 Core Bridges · Secret-Redacted MCP · v2.3.0.',
  },
  'consensus': {
    accent: '#22D3EE',
    secondary: '#D4AF37',
    archetype: 'swarm',
    anchorName: 'Byzantine Quorum Lattice & SHA-256 Merkle Seal',
    formula: 'N ≥ 3f + 1 · f_max = ⌊(N−1)/3⌋ · Q = max(2f+1, ⌊2N/3⌋+1) · Root = MerkleSHA256(votes)',
    badge: 'CONSENSUS BATTLE ARENA · v2.3.0',
    clip: 'consensus',
    execLabel: 'HYBRID IN-BROWSER BFT + /api/studio/consensus/{models,run}',
    mcpLabel: 'GET /API/STUDIO/CONSENSUS/MODELS · POST /RUN',
    telemetrySub: 'N ≥ 3f + 1 Quorum · Unified Diff Arbiter · AGY-Hermes :18000 · Ollama :11434 · SHA-256 Merkle · v2.3.0.',
  },
  'cyberpunk-hud': {
    accent: '#22D3EE',
    secondary: '#D4AF37',
    archetype: 'radar',
    anchorName: 'Cybernetic Telemetry Ring & Shannon Entropy Radar',
    formula: 'H(X) = -Σ p_i log₂ p_i (bits/byte) · p50/p95 Loopback RTT · SHA-256 Frame Seal',
    badge: 'TELEMETRY HUD · v2.3.0',
    clip: 'swarm',
    execLabel: 'HYBRID HUD · /api/studio/cyberpunk-hud',
    mcpLabel: 'GET/HEAD /api/studio/cyberpunk-hud',
    telemetrySub: 'Live Host CPU/RAM/Thermal/GPU · 88-Port Loopback p50/p95 RTT · Shannon Entropy & SHA-256 · v2.3.0.',
  },
  'edge-forge': {
    accent: '#D4AF37',
    secondary: '#34D399',
    archetype: 'capsule',
    anchorName: 'WebAssembly 1.0 Binary Forge & Micro-Kernel Sandbox Ring',
    formula: '\\0asm v1 (Type|Func|Export|Code) · WebAssembly.instantiate() · SHA-256 · -net none',
    badge: 'EDGE FORGE · v2.3.0',
    clip: 'tools',
    execLabel: 'HYBRID WASM FORGE · /api/studio/edge-forge{,/compile}',
    mcpLabel: 'GET/HEAD /api/studio/edge-forge · POST /compile',
    telemetrySub: 'Live WebAssembly.instantiate() · Netlify/Cloudflare/WASI/OCI/KVM · Local wat2wasm & /dev/kvm · v2.3.0.',
  },
  'github-tool': {
    accent: '#D4AF37',
    secondary: '#38BDF8',
    archetype: 'swarm',
    anchorName: 'Dual-Org Repository Parity & CI-Gate Lattice',
    formula: 'Parity(NullAITech ∩ 1nc0gn30) ∧ Semver(Commits) ∧ Pin40SHA(Actions) · Zero Token Reads',
    badge: 'GITHUB OPS · v2.3.0',
    clip: 'tools',
    execLabel: 'HYBRID GIT OPS · /api/studio/github{,/status,/audit}',
    mcpLabel: 'GET /api/studio/github · POST /api/studio/github/audit',
    telemetrySub: 'Dual-Org Fleet Parity · Conventional Releases · GitHub Actions CI-Gate · SSH/GPG Signing · v2.3.0.',
  },
  'ide': {
    accent: '#D4AF37',
    secondary: '#10B981',
    archetype: 'capsule',
    anchorName: 'Zero-Egress AST Outline, Static Security Linter & Unified Patch Foundry',
    formula: 'AST(Symbols) ∧ Lint(ZeroEval ∧ ZeroCDN) ∧ Diff(LCS) ∧ ReadOnly(realpath ⊂ ~/NullAITech)',
    badge: 'SOVEREIGN IDE · v2.3.0',
    clip: 'tools',
    execLabel: 'HYBRID IDE · /api/studio/ide{,/status,/inspect}',
    mcpLabel: 'GET /api/studio/ide · POST /api/studio/ide/inspect',
    telemetrySub: 'Multi-Language AST · Static Security Linter · LCS Unified Diff · Pure Expression Evaluator · v2.3.0.',
  },
  'jwt-inspector-guard': {
    accent: '#E5C158',
    secondary: '#34D399',
    archetype: 'capsule',
    anchorName: 'Cryptographic JWS Seal & RFC 9449 ECDSA P-256 DPoP Gate',
    formula: 'Verify(HS256/384/512 ∪ RS256 ∪ ES256) ∧ Reject(alg:none) ∧ jkt = SHA256(JWK_RFC7638)',
    badge: 'JWT INSPECTOR GUARD · v2.6.0',
    clip: 'tools',
    execLabel: '127.0.0.1:8124 LOOPBACK + WEB CRYPTO',
    mcpLabel: 'JWT_AUDIT_SECURITY · 11 STDIO MCP TOOLS',
    telemetrySub: 'HS/RS/ES JWK Verify · Fail-Closed alg:none · Real ECDSA P-256 DPoP · 1,954-Word Cracker · v2.6.0.',
  },
};

export function getToolMotionMeta(tool) {
  return TOOL_MOTION_OVERRIDES[tool?.id] || null;
}

export function getCategoryMotionMeta(category) {
  const cat = (category || '').toLowerCase();
  if (cat.includes('security') || cat.includes('recon') || cat.includes('opsec') || cat.includes('enclave')) {
    return {
      accent: '#EF4444',
      secondary: '#F59E0B',
      archetype: 'radar',
      anchorName: 'Perimeter Radar & Zero-Egress Shield',
      clip: 'hexstrike',
    };
  }
  if (cat.includes('memory') || cat.includes('brain')) {
    return {
      accent: '#C084FC',
      secondary: '#38BDF8',
      archetype: 'synapse',
      anchorName: 'STDP Synaptic Nebula Lattice',
      clip: 'memory',
    };
  }
  if (cat.includes('swarm') || cat.includes('core')) {
    return {
      accent: '#34D399',
      secondary: '#D4AF37',
      archetype: 'swarm',
      anchorName: '21-Agent Byzantine Quorum Ring',
      clip: 'swarm',
    };
  }
  if (cat.includes('web') || cat.includes('growth') || cat.includes('seo')) {
    return {
      accent: '#38BDF8',
      secondary: '#D4AF37',
      archetype: 'ast',
      anchorName: 'Client AST & Semantic Graph Compiler',
      clip: 'webgen',
    };
  }
  if (cat.includes('ai') || cat.includes('knowledge')) {
    return {
      accent: '#00F0FF',
      secondary: '#C084FC',
      archetype: 'synapse',
      anchorName: 'Tri-Model Consensus Constellation',
      clip: 'consensus',
    };
  }
  if (cat.includes('commerce') || cat.includes('pod') || cat.includes('mcp')) {
    return {
      accent: '#10B981',
      secondary: '#D4AF37',
      archetype: 'waterfall',
      anchorName: 'Autonomous Margin & JSON-RPC Pipeline',
      clip: 'bridges',
    };
  }
  if (cat.includes('media') || cat.includes('3d')) {
    return {
      accent: '#D4AF37',
      secondary: '#38BDF8',
      archetype: 'geometry',
      anchorName: '4D Parametric Sacred Polyhedron',
      clip: 'tools',
    };
  }
  return {
    accent: '#D4AF37',
    secondary: '#34D399',
    archetype: 'chronometer',
    anchorName: 'Deterministic Sovereign Chronometer',
    clip: 'tools',
  };
}

// Compute mathematical field intensity [0..1] for ASCII shader sampling
function sampleArchetypeField(nx, ny, t, archetype) {
  const r = Math.hypot(nx, ny);
  const a = Math.atan2(ny, nx);

  if (archetype === 'radar') {
    const ring = Math.cos((r * 6.5 - t * 1.8) * Math.PI);
    const sweep = Math.cos(a - t * 2.4);
    return clamp01((ring * 0.45 + Math.pow(Math.max(0, sweep), 5) * 0.75) * Math.exp(-r * 0.65));
  }
  if (archetype === 'synapse' || archetype === 'swarm') {
    const spokes = archetype === 'swarm' ? 7 : 5;
    const wave = Math.sin(a * spokes + t * 1.6) * Math.cos(r * 5.0 - t * 2.2);
    const core = Math.exp(-r * 1.4);
    return clamp01(Math.abs(wave) * 0.7 + core * 0.55);
  }
  if (archetype === 'capsule') {
    // Sealed capsule shell with six rotating namespace arcs around a quiet core.
    const shell = 1 - Math.min(1, Math.abs(r - 0.62) * 6.0);
    const arcs = Math.pow(Math.max(0, Math.cos(a * 6 - t * 1.2)), 6) * (1 - Math.min(1, Math.abs(r - 0.82) * 7.0));
    const core = Math.exp(-r * 4.2) * (0.55 + 0.25 * Math.sin(t * 2.0));
    return clamp01(shell * 0.8 + arcs * 0.7 + core);
  }
  if (archetype === 'geometry') {
    const poly = Math.cos(a * 6 + t * 0.9) * 0.25 + 0.55;
    const shell = 1 - Math.min(1, Math.abs(r - poly) * 3.4);
    const inner = 1 - Math.min(1, Math.abs(r - poly * 0.55) * 4.0);
    return clamp01(Math.max(shell, inner));
  }
  // AST / Waterfall / Chronometer
  const bars = Math.sin(nx * 5.5 + t * 2.1) * Math.cos(ny * 4.2 - t * 1.7);
  const ring = 1 - Math.min(1, Math.abs(r - 0.68) * 4.2);
  return clamp01(Math.abs(bars) * 0.55 + ring * 0.65);
}

export default function ToolMotionShowcase({ tool, onReplayRouteIntro }) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const meta = useMemo(() => {
    const base = getCategoryMotionMeta(tool?.category);
    const override = getToolMotionMeta(tool);
    const brailleShape = resolveToolBrailleShape(tool);
    const desc = SHAPE_DESCRIPTORS[brailleShape] || SHAPE_DESCRIPTORS.astrolabe;
    return {
      ...base,
      brailleShape,
      anchorName: desc.name,
      formula: desc.formula,
      badge: desc.badge,
      ...(override || {}),
    };
  }, [tool]);

  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [renderMode, setRenderMode] = useState('hybrid'); // 'hybrid' | 'ascii' | 'vector'
  const [showPrompt, setShowPrompt] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedAscii, setCopiedAscii] = useState(false);

  const canvasRef = useRef(null);
  const timeRef = useRef(0);
  const playingRef = useRef(true);
  const modeRef = useRef('hybrid');

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    modeRef.current = renderMode;
  }, [renderMode]);

  const scenes = useMemo(() => {
    const execLabel = meta.execLabel
      ? meta.execLabel
      : tool?.executionType === 'local_cli'
      ? `127.0.0.1:${tool?.localPort || 'CLI'} LOOPBACK ENCLAVE`
      : tool?.executionType === 'local-daemon'
      ? `127.0.0.1:${tool?.localPort || ''} LOCAL DAEMON`
      : '100% IN-BROWSER CLIENT ENGINE';
    return [
      {
        id: '01',
        start: 0.0,
        end: 2.5,
        kicker: 'SCENE 01 · PROBLEM PROVOCATION',
        headline: 'ZERO CLOUD BLOAT.',
        sub: `Eliminate SaaS telemetry leaks & API latency with ${tool?.name || 'Sovereign Compute'}.`,
      },
      {
        id: '02',
        start: 2.5,
        end: 5.5,
        kicker: 'SCENE 02 · HERO ANCHOR MECHANISM',
        headline: meta.anchorName.toUpperCase(),
        sub: tool?.description || 'Deterministic local-first execution with cryptographic verification.',
      },
      {
        id: '03',
        start: 5.5,
        end: 8.5,
        kicker: 'SCENE 03 · SUBSTRATE TELEMETRY',
        headline: execLabel,
        sub: meta.telemetrySub || `0.00ms External Egress · v${tool?.version || '2.5.0'} Verified Runtime · Hardware-Anchored.`,
      },
      {
        id: '04',
        start: 8.5,
        end: 11.5,
        kicker: 'SCENE 04 · AUTONOMOUS AGENT MCP',
        headline: meta.mcpLabel || `${(tool?.id || 'tool').replace(/-/g, '_').toUpperCase()}_EXECUTE`,
        sub: 'Native Model Context Protocol JSON-RPC 2.0 endpoint for Hermes, Grok CLI & Ollama.',
      },
      {
        id: '05',
        start: 11.5,
        end: 13.5,
        kicker: 'SCENE 05 · INVARIANT SCORE',
        headline: '100 / 100 SOVEREIGN GRADE',
        sub: 'Strict schema validation · Zero external pip/npm runtime traps · 100% Free & Open-Access.',
      },
      {
        id: '06',
        start: 13.5,
        end: 15.0,
        kicker: 'SCENE 06 · RESOLVE LOCKUP',
        headline: (tool?.name || 'Zoth Tool').toUpperCase(),
        sub: `Engineered by 1nc0gn30 • zoth.nullai.tech/tools/${tool?.id || ''}`,
      },
    ];
  }, [tool, meta]);

  const activeScene = useMemo(() => {
    return scenes.find((s) => currentTime >= s.start && currentTime < s.end) || scenes[scenes.length - 1];
  }, [scenes, currentTime]);

  const showreelPrompt = useMemo(() => {
    return `Act as a precision motion graphics director and lead designer. Make a dynamic 15-second ASCII + Vector motion graphics video for ${tool?.name}.

Product: ${tool?.name} (${tool?.category} · v${tool?.version || '2.5.0'})
Hero Anchor: The ${meta.accent} ${meta.anchorName} rendered in Hybrid Cyber-ASCII & 60fps vector geometry with cubic-bezier(0.16, 1, 0.3, 1) snap choreography.

Scene Breakdown & Exact On-Screen Copy:
- Scene 1 (0:00 - 0:02.5): Explosive kinetic typography drop. Text: "ZERO CLOUD BLOAT."
- Scene 2 (0:02.5 - 0:05.5): Anchor shape morphs into ${meta.anchorName}. Text: "${tool?.description}"
- Scene 3 (0:05.5 - 0:08.5): High-contrast telemetry snap zoom. Text: "${meta.execLabel || (tool?.executionType === 'local_cli' ? `127.0.0.1:${tool?.localPort || 'CLI'} LOOPBACK ENCLAVE` : '100% IN-BROWSER CLIENT ENGINE')}"
- Scene 4 (0:08.5 - 0:11.5): 3D isometric MCP JSON-RPC dispatch stream. Text: "${meta.mcpLabel || `${(tool?.id || 'tool').replace(/-/g, '_')}_execute`}"
- Scene 5 (0:11.5 - 0:13.5): Climax gauge rises to 100/100 Sovereign Grade. Text: "ZERO EGRESS. INSTANT ACCESS."
- Scene 6 (0:13.5 - 0:15.0): Branded resolve lockup. Text: "${tool?.name} — zoth.nullai.tech/tools/${tool?.id}"`;
  }, [tool, meta]);

  useEffect(() => {
    let rafId;
    let lastTs = performance.now();

    const renderFrame = (now) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      if (playingRef.current) {
        timeRef.current = (timeRef.current + dt) % DURATION_S;
        setCurrentTime(timeRef.current);
      }

      const t = timeRef.current;
      const mode = modeRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth || 720;
        const h = canvas.clientHeight || 250;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }
        ctx.save();
        ctx.scale(dpr, dpr);

        // 1. Theme-Aware Cinema Background (Obsidian Dark vs Editorial Ivory Light)
        const canvasAccent = isDark ? meta.accent : '#9A6F0B';
        const canvasSecondary = isDark ? meta.secondary : '#0369A1';
        ctx.fillStyle = isDark ? '#06060A' : '#F3EFE6';
        ctx.fillRect(0, 0, w, h);

        // 2. CRT Scanline & ASCII Background Matrix
        const cx = w > 560 ? w * 0.76 : w * 0.5;
        const cy = h * 0.52;
        const R = Math.min(w * 0.19, h * 0.38, 92);

        if (mode === 'hybrid' || mode === 'ascii') {
          ctx.font = `700 10px ${mono}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const stepX = 12;
          const stepY = 13;
          const startX = mode === 'ascii' ? 20 : Math.max(20, cx - R * 1.55);
          const endX = w - 16;

          for (let gx = startX; gx < endX; gx += stepX) {
            for (let gy = 18; gy < h - 18; gy += stepY) {
              const nx = (gx - cx) / R;
              const ny = (gy - cy) / R;
              const val = Math.max(
                sampleProceduralSDF(meta.brailleShape || 'astrolabe', nx * 0.72, ny * 0.72, t),
                sampleArchetypeField(nx, ny, t, meta.archetype) * 0.65
              );
              if (val > 0.14) {
                const ramp = mode === 'ascii' ? ASCII_RAMP : BRAILLE_RAMP;
                const charIdx = Math.min(ramp.length - 1, Math.floor(val * ramp.length));
                const ch = ramp[charIdx];
                ctx.fillStyle = val > 0.66 ? canvasAccent : val > 0.38 ? canvasSecondary : (isDark ? 'rgba(148,163,184,0.28)' : 'rgba(16,24,40,0.22)');
                ctx.globalAlpha = mode === 'ascii' ? Math.min(1, val * 1.15) : Math.min(0.85, val * 0.9);
                ctx.fillText(ch, gx, gy);
              }
            }
          }
          ctx.globalAlpha = 1;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
        } else {
          // Drifting Dot Matrix Grid for pure vector mode
          const driftX = (t * 14) % 28;
          const driftY = (t * 8) % 28;
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          for (let gx = -28 + driftX; gx < w; gx += 28) {
            for (let gy = -28 + driftY; gy < h; gy += 28) {
              ctx.fillRect(gx, gy, 1.2, 1.2);
            }
          }
        }

        // 3. Radial Ambient Aura on Right Anchor Stage
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 135);
        grad.addColorStop(0, `${meta.accent}33`);
        grad.addColorStop(0.55, `${meta.secondary}14`);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // 4. Domain-Specific Hero Anchor Choreography (Right Stage in Hybrid & Vector modes)
        if (mode !== 'ascii') {
          ctx.save();
          ctx.translate(cx, cy);

          if (meta.archetype === 'radar') {
            for (let r = 1; r <= 3; r++) {
              ctx.strokeStyle = `${meta.accent}${r === 3 ? '77' : '38'}`;
              ctx.lineWidth = r === 3 ? 1.6 : 1;
              ctx.beginPath();
              ctx.arc(0, 0, (R * r) / 3, 0, Math.PI * 2);
              ctx.stroke();
            }
            const sweepAngle = t * 2.4;
            ctx.strokeStyle = meta.accent;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(sweepAngle) * R, Math.sin(sweepAngle) * R);
            ctx.stroke();

            for (let i = 0; i < 6; i++) {
              const a = i * 1.05 + 0.4;
              const dist = R * (0.35 + ((i * 19) % 55) / 100);
              const bx = Math.cos(a) * dist;
              const by = Math.sin(a) * dist;
              const pulse = 0.5 + 0.5 * Math.sin(t * 5 + i);
              ctx.fillStyle = i % 2 === 0 ? meta.accent : meta.secondary;
              ctx.beginPath();
              ctx.arc(bx, by, 3 + pulse * 2, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (meta.archetype === 'synapse' || meta.archetype === 'swarm') {
            const count = meta.archetype === 'swarm' ? 12 : 9;
            const pts = [];
            for (let i = 0; i < count; i++) {
              const a = (i / count) * Math.PI * 2 + t * 0.45;
              const rad = R * (0.68 + 0.24 * Math.sin(t * 1.8 + i * 1.3));
              pts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad });
            }
            ctx.strokeStyle = `${meta.accent}55`;
            ctx.lineWidth = 1.1;
            for (let i = 0; i < pts.length; i++) {
              for (let j = i + 1; j < pts.length; j++) {
                if ((i + j) % 3 === 0) {
                  ctx.beginPath();
                  ctx.moveTo(pts[i].x, pts[i].y);
                  ctx.lineTo(pts[j].x, pts[j].y);
                  ctx.stroke();
                }
              }
            }
            pts.forEach((p, idx) => {
              ctx.fillStyle = idx % 3 === 0 ? '#FFFFFF' : idx % 2 === 0 ? meta.accent : meta.secondary;
              ctx.beginPath();
              ctx.arc(p.x, p.y, idx === 0 ? 5 : 3.2, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.fillStyle = meta.accent;
            ctx.beginPath();
            ctx.arc(0, 0, 6 + Math.sin(t * 4) * 1.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (meta.archetype === 'capsule') {
            // Capsule seal: closed shell, six namespace arcs, and a sealed core.
            ctx.save();
            ctx.strokeStyle = meta.accent;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, R * 0.62, 0, Math.PI * 2);
            ctx.stroke();
            const ns = ['mnt', 'pid', 'net', 'ipc', 'uts', 'user'];
            ns.forEach((label, i) => {
              const a0 = (i / ns.length) * Math.PI * 2 + t * 0.5;
              const a1 = a0 + (Math.PI * 2) / ns.length - 0.22;
              ctx.strokeStyle = i % 2 === 0 ? meta.accent : meta.secondary;
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(0, 0, R * 0.84, a0, a1);
              ctx.stroke();
              const mid = (a0 + a1) / 2;
              ctx.fillStyle = meta.secondary;
              ctx.font = '10px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.fillText(label, Math.cos(mid) * R * 1.0, Math.sin(mid) * R * 1.0 + 3);
            });
            ctx.fillStyle = `${meta.accent}55`;
            ctx.beginPath();
            ctx.arc(0, 0, R * (0.2 + Math.sin(t * 2) * 0.02), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else if (meta.archetype === 'geometry') {
            for (let layer = 0; layer < 3; layer++) {
              const sides = 6 + layer * 2;
              const rad = R * (0.42 + layer * 0.26);
              const rot = t * (layer % 2 === 0 ? 0.6 : -0.5) + layer;
              ctx.strokeStyle = layer === 1 ? meta.secondary : meta.accent;
              ctx.lineWidth = layer === 2 ? 1.6 : 1.1;
              ctx.beginPath();
              for (let s = 0; s <= sides; s++) {
                const a = (s / sides) * Math.PI * 2 + rot;
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (s === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.stroke();
            }
          } else {
            ctx.strokeStyle = `${meta.accent}44`;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(0, 0, R * 0.85, 0, Math.PI * 2);
            ctx.stroke();

            const sweep = ((t % 3.0) / 3.0) * Math.PI * 1.65;
            ctx.strokeStyle = meta.accent;
            ctx.lineWidth = 5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, R * 0.85, -Math.PI * 0.5, -Math.PI * 0.5 + sweep);
            ctx.stroke();

            for (let b = -3; b <= 3; b++) {
              const bh = R * (0.2 + 0.38 * Math.abs(Math.sin(t * 3.2 + b * 0.7)));
              ctx.fillStyle = b % 2 === 0 ? meta.accent : meta.secondary;
              ctx.fillRect(b * 9 - 3, bh * -0.5, 5, bh);
            }
          }
          ctx.restore();
        }

        // 5. Scene-Synchronized Kinetic Typography & Horizon Seam (Left Stage)
        const active = scenes.find((s) => t >= s.start && t < s.end) || scenes[scenes.length - 1];
        const enterP = prog(t, active.start, active.start + 0.55);
        const leftPad = 24;
        const maxTextW = w > 560 ? w * 0.54 : w - 48;

        // Subtle backing for text legibility when Pure ASCII mode is active
        if (mode === 'ascii') {
          ctx.fillStyle = isDark ? 'rgba(6,6,10,0.78)' : 'rgba(243,239,230,0.88)';
          ctx.fillRect(leftPad - 10, 16, maxTextW + 20, h - 32);
        }

        // Top Aperture Seam Line
        ctx.fillStyle = canvasAccent;
        ctx.fillRect(leftPad, 26, maxTextW * enterP, 2);

        // Scene Kicker + ASCII Glyph Tag
        ctx.font = `700 10.5px ${mono}`;
        ctx.fillStyle = canvasAccent;
        ctx.fillText(`${active.kicker}  [∷ ${mode.toUpperCase()} SHADER]`, leftPad, 48);

        // Kinetic Headline with Mask Slide
        ctx.save();
        const slideY = (1 - enterP) * 18;
        ctx.globalAlpha = enterP;
        ctx.font = `800 ${w < 480 ? '18px' : '24px'} "Google Sans", "Inter", system-ui, sans-serif`;
        ctx.fillStyle = isDark ? '#F8FAFC' : '#101828';
        ctx.fillText(active.headline.slice(0, 38), leftPad, 82 + slideY);

        // Subtitle wrapped
        ctx.font = `400 12.5px "Google Sans", "Inter", system-ui, sans-serif`;
        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        const words = active.sub.split(' ');
        let line = '';
        let ly = 108 + slideY;
        for (let i = 0; i < words.length; i++) {
          const test = line + words[i] + ' ';
          if (ctx.measureText(test).width > maxTextW && line.length > 0) {
            ctx.fillText(line.trim(), leftPad, ly);
            line = words[i] + ' ';
            ly += 18;
            if (ly > 148) break;
          } else {
            line = test;
          }
        }
        if (line && ly <= 148) ctx.fillText(line.trim(), leftPad, ly);
        ctx.restore();

        // Bottom Telemetry Pill inside Canvas
        ctx.font = `700 10px ${mono}`;
        ctx.fillStyle = isDark ? 'rgba(248,250,252,0.62)' : 'rgba(16,24,40,0.72)';
        const tc = `${t.toFixed(2).padStart(5, '0')}s / ${DURATION_S.toFixed(1)}s · 60 FPS ASCII+VECTOR ENGINE`;
        ctx.fillText(tc, leftPad, h - 16);

        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [meta, scenes, isDark]);

  const handleJumpScene = (scene) => {
    timeRef.current = scene.start + 0.05;
    setCurrentTime(timeRef.current);
  };

  const handleCopyPrompt = () => {
    navigator.clipboard?.writeText(showreelPrompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  const handleCopyAsciiSnapshot = () => {
    const t = timeRef.current;
    const ditherRows = renderBrailleDitherLines({
      cols: 52,
      rows: 14,
      shape: meta.brailleShape || 'astrolabe',
      t,
      mode: 'hybrid',
    });
    const lines = [
      `╔════════════════════════════════════════════════════════╗`,
      `║ ${(tool?.name || 'ZOTH SOVEREIGN TOOL').toUpperCase().padEnd(54, ' ')} ║`,
      `║ ${(meta.formula || activeScene.kicker).slice(0, 54).padEnd(54, ' ')} ║`,
      `╠════════════════════════════════════════════════════════╣`,
      ...ditherRows.map((r) => `║ ${r.padEnd(54, ' ')} ║`),
      `╚════════════════════════════════════════════════════════╝`,
    ];
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedAscii(true);
    setTimeout(() => setCopiedAscii(false), 2000);
  };

  const lightAccent = '#7A5808';
  const uiAccent = isDark ? meta.accent : lightAccent;
  const uiBg = isDark ? '#08080C' : '#FFFFFF';
  const uiBarBg = isDark ? 'rgba(255,255,255,0.03)' : '#F8F6F0';
  const uiScrubBg = isDark ? 'rgba(0,0,0,0.45)' : '#F2EFE6';
  const uiBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(16,24,40,0.14)';
  const uiInk = isDark ? '#F8FAFC' : '#101828';
  const uiMuted = isDark ? '#CBD5E1' : '#334155';

  return (
    <Paper
      elevation={0}
      sx={{
        mb: 4,
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: uiBg,
        border: `1px solid ${isDark ? `${meta.accent}55` : 'rgba(122,88,8,0.32)'}`,
        boxShadow: isDark
          ? `0 12px 34px rgba(0,0,0,0.65), 0 0 24px -6px ${meta.accent}33`
          : '0 8px 24px rgba(16,24,40,0.08)',
      }}
    >
      <SovereignEyebrow
        accent={isDark ? '#D4AF37' : '#7A5808'}
        right="Zoth Studio"
        rightSx={{ color: uiMuted }}
        sx={{ px: { xs: 2, md: 3 }, pt: 1.25 }}
      >
        {"tool-motion-showcase"}
      </SovereignEyebrow>
      {isDark && (
        <SovereignBand
          seed={"tool-motion-showcase"}
          eyebrow={"Zoth Studio"}
          caption={"Tool Motion Showcase"}
          label={"Tool Motion Showcase — Zoth sovereign visualisation"}
        />
      )}
      {/* Top Cinema Control Bar */}
      <Box
        sx={{
          px: { xs: 2, md: 3 },
          py: 1.4,
          bgcolor: uiBarBg,
          borderBottom: `1px solid ${uiBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.2, flexWrap: 'wrap' }}>
          <MovieFilterIcon sx={{ color: uiAccent, fontSize: 19 }} />
          <Typography
            sx={{
              fontFamily: mono,
              fontSize: '0.74rem',
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: uiInk,
              textTransform: 'uppercase',
            }}
          >
            15S ASCII & CODE-FIRST MOTION EDIT · {meta.anchorName}
          </Typography>
          <Chip
            label={`SCENE ${activeScene.id}/06`}
            size="small"
            sx={{
              height: 22,
              fontFamily: mono,
              fontSize: '0.68rem',
              fontWeight: 800,
              bgcolor: isDark ? `${meta.accent}22` : '#FEF7E0',
              color: uiAccent,
              border: `1px solid ${isDark ? `${meta.accent}55` : '#B8860B'}`,
            }}
          />
        </Box>

        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
          {[
            { id: 'hybrid', label: 'Hybrid Braille+Vector' },
            { id: 'ascii', label: 'Pure ASCII Matrix' },
            { id: 'vector', label: 'Vector Cinema' },
          ].map((m) => (
            <Button
              key={m.id}
              size="small"
              variant="outlined"
              onClick={() => setRenderMode(m.id)}
              sx={{
                minHeight: { xs: 44, sm: 32 },
                fontFamily: mono,
                fontSize: '0.66rem',
                fontWeight: 800,
                py: 0.35,
                px: 1.15,
                textTransform: 'none',
                bgcolor: renderMode === m.id ? uiAccent : (isDark ? 'rgba(255,255,255,0.03)' : '#FFFFFF'),
                color: renderMode === m.id ? (isDark ? '#050508' : '#FFFFFF') : uiInk,
                borderColor: renderMode === m.id ? uiAccent : (isDark ? 'rgba(255,255,255,0.22)' : 'rgba(16,24,40,0.22)'),
                '&:hover': {
                  bgcolor: renderMode === m.id ? (isDark ? '#F5E6AB' : '#5E4305') : (isDark ? 'rgba(255,255,255,0.08)' : '#F2EFE6'),
                  borderColor: uiAccent,
                },
              }}
            >
              {m.label}
            </Button>
          ))}

          <Button
            size="small"
            variant="outlined"
            onClick={handleCopyAsciiSnapshot}
            startIcon={copiedAscii ? <CheckIcon sx={{ fontSize: 14 }} /> : <TerminalIcon sx={{ fontSize: 14 }} />}
            sx={{
              minHeight: { xs: 44, sm: 32 },
              fontFamily: mono,
              fontSize: '0.66rem',
              fontWeight: 700,
              py: 0.3,
              px: 1.1,
              borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(16,24,40,0.22)',
              bgcolor: isDark ? 'transparent' : '#FFFFFF',
              color: copiedAscii ? (isDark ? '#34D399' : '#047857') : uiInk,
              textTransform: 'none',
            }}
          >
            {copiedAscii ? 'Copied ASCII Frame' : 'Copy ASCII Frame'}
          </Button>

          <Button
            size="small"
            variant="outlined"
            onClick={() => setShowPrompt((v) => !v)}
            startIcon={<CodeIcon sx={{ fontSize: 15 }} />}
            sx={{
              minHeight: { xs: 44, sm: 32 },
              fontFamily: mono,
              fontSize: '0.66rem',
              fontWeight: 700,
              py: 0.3,
              px: 1.1,
              borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(16,24,40,0.22)',
              bgcolor: isDark ? 'transparent' : '#FFFFFF',
              color: uiInk,
              textTransform: 'none',
              '&:hover': { borderColor: uiAccent, color: uiAccent },
            }}
          >
            {showPrompt ? 'Hide Spec' : '15s Prompt'}
          </Button>
          {onReplayRouteIntro && (
            <Button
              size="small"
              variant="contained"
              onClick={onReplayRouteIntro}
              startIcon={<FullscreenIcon sx={{ fontSize: 16 }} />}
              sx={{
                minHeight: { xs: 44, sm: 32 },
                fontFamily: mono,
                fontSize: '0.66rem',
                fontWeight: 800,
                py: 0.35,
                px: 1.3,
                bgcolor: uiAccent,
                color: isDark ? '#08080B' : '#FFFFFF',
                textTransform: 'none',
                '&:hover': { bgcolor: isDark ? '#F8FAFC' : '#5E4305' },
              }}
            >
              Fullscreen Cinema Cut
            </Button>
          )}
        </Stack>
      </Box>

      {/* 60fps Deterministic Canvas Stage */}
      <Box sx={{ position: 'relative', width: '100%', height: { xs: 210, sm: 220 } }}>
        <canvas
          ref={canvasRef}
          aria-label={`${tool?.name || 'Tool'} 15-second interactive ASCII and vector motion graphic`}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </Box>

      {/* Beat-Synced 6-Scene Timeline Scrubber */}
      <Box
        sx={{
          px: { xs: 2, md: 3 },
          py: 1.2,
          bgcolor: uiScrubBg,
          borderTop: `1px solid ${uiBorder}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
        }}
      >
        <Stack direction="row" spacing={0.75} alignItems="center">
          <IconButton
            size="small"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause motion reel' : 'Play motion reel'}
            sx={{
              color: isDark ? '#08080B' : '#FFFFFF',
              bgcolor: uiAccent,
              minWidth: { xs: 44, sm: 32 },
              minHeight: { xs: 44, sm: 32 },
              '&:hover': { bgcolor: isDark ? '#F8FAFC' : '#5E4305' },
            }}
          >
            {playing ? <PauseIcon sx={{ fontSize: 16 }} /> : <PlayArrowIcon sx={{ fontSize: 16 }} />}
          </IconButton>
          <IconButton
            size="small"
            onClick={() => {
              timeRef.current = 0;
              setCurrentTime(0);
              setPlaying(true);
            }}
            aria-label="Restart motion reel"
            sx={{
              minWidth: { xs: 44, sm: 32 },
              minHeight: { xs: 44, sm: 32 },
              color: uiInk,
              border: `1px solid ${uiBorder}`,
              bgcolor: isDark ? 'transparent' : '#FFFFFF',
              '&:hover': { color: uiAccent, borderColor: uiAccent },
            }}
          >
            <ReplayIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>

        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', flexGrow: 1, justifyContent: 'flex-end' }}>
          {scenes.map((s) => {
            const isActive = activeScene.id === s.id;
            return (
              <Button
                key={s.id}
                size="small"
                variant="outlined"
                onClick={() => handleJumpScene(s)}
                sx={{
                  minHeight: { xs: 44, sm: 28 },
                  borderRadius: '999px',
                  px: 1.25,
                  py: 0.25,
                  fontFamily: mono,
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  transition: 'none',
                  bgcolor: isActive
                    ? (isDark ? meta.accent : '#7A5808')
                    : (isDark ? '#141824' : '#FFFFFF'),
                  color: isActive
                    ? (isDark ? '#05070B' : '#FFFFFF')
                    : (isDark ? '#E2E8F0' : '#101828'),
                  borderColor: isActive ? uiAccent : (isDark ? 'rgba(255,255,255,0.22)' : 'rgba(16,24,40,0.26)'),
                  '&:hover': {
                    borderColor: uiAccent,
                    bgcolor: isActive ? (isDark ? meta.accent : '#5E4305') : (isDark ? '#1E2436' : '#FEF7E0'),
                    color: isActive ? (isDark ? '#05070B' : '#FFFFFF') : uiInk,
                  },
                }}
              >
                {s.id} · {s.kicker.split('·')[1]?.trim() || ''}
              </Button>
            );
          })}
        </Box>
      </Box>

      {/* Collapsible 15-Second Showreel Prompt Spec */}
      <Collapse in={showPrompt}>
        <Box
          sx={{
            p: 2.5,
            bgcolor: isDark ? '#050508' : '#F8F6F0',
            borderTop: `1px solid ${uiBorder}`,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
            <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 800, color: uiAccent }}>
              CLAUDE MOTION / REVID.AI 15-SECOND SHOWREEL DIRECTOR BRIEF
            </Typography>
            <Tooltip title={copiedPrompt ? 'Copied!' : 'Copy Showreel Prompt'}>
              <Button
                size="small"
                variant="outlined"
                onClick={handleCopyPrompt}
                startIcon={copiedPrompt ? <CheckIcon sx={{ fontSize: 14 }} /> : <ContentCopyIcon sx={{ fontSize: 14 }} />}
                sx={{
                  minHeight: { xs: 44, sm: 32 },
                  fontFamily: mono,
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: uiAccent,
                  borderColor: isDark ? `${meta.accent}55` : '#B8860B',
                  bgcolor: isDark ? 'transparent' : '#FFFFFF',
                  textTransform: 'none',
                }}
              >
                {copiedPrompt ? 'Copied Brief' : 'Copy Director Prompt'}
              </Button>
            </Tooltip>
          </Box>
          <Box
            component="pre"
            sx={{
              m: 0,
              p: 1.75,
              borderRadius: 1.5,
              bgcolor: isDark ? '#090A10' : '#FFFFFF',
              border: `1px solid ${uiBorder}`,
              fontFamily: mono,
              fontSize: '0.74rem',
              color: isDark ? '#CBD5E1' : '#101828',
              whiteSpace: 'pre-wrap',
              lineHeight: 1.55,
            }}
          >
            {showreelPrompt}
          </Box>
        </Box>
      </Collapse>
    </Paper>
  );
}

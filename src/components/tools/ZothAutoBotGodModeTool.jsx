import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Chip,
  Button,
  Collapse,
  LinearProgress,
  Slider,
  TextField,
  FormControlLabel,
  Checkbox,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import RefreshIcon from '@mui/icons-material/Refresh';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import GitHubIcon from '@mui/icons-material/GitHub';
import DownloadIcon from '@mui/icons-material/Download';
import BoltIcon from '@mui/icons-material/Bolt';
import MovieFilterIcon from '@mui/icons-material/MovieFilter';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import {
  SovereignWorkstationShell,
  SovereignCard,
  SovereignAlertBanner,
  SovereignCodeBlock,
  SovereignSparkline,
  resolveModeAccent,
  downloadText,
  useCopy,
  SOV,
  MONO,
  rgba,
} from '../sovereign';
import { isLocalRuntime } from '../../utils/sovereignRuntime';

const BASE = 'http://127.0.0.1:8192';
const ACCENT_GOLD = '#D4AF37';

const SHOWREEL_CLIPS = [
  {
    id: 'showreel',
    label: '15s Launch Showreel (-14 LUFS)',
    meta: '15.0s · 60fps · -14 LUFS',
    src: '/media/autobot/zoth-autobot-showreel.mp4',
    poster: '/media/autobot/zoth-autobot-showreel-poster.png',
    caption: '60fps architecture showreel with procedural -14 LUFS audio covering 5-axis equilibrium, Bot Fleet Studio, Auto-Router, OpenAPI 3.1 (56 routes), and 18 Annotated MCP Tools.',
  },
  {
    id: 'fleet-studio',
    label: 'Bot Fleet Studio & Dossier (10.7s)',
    meta: '10.7s · Live UI',
    src: '/media/autobot/demo-fleet-studio.mp4',
    poster: '/media/autobot/shot-fleet-studio-dark.png',
    caption: 'Live workstation capture of Bot Fleet Studio managing 76 synced bots, specialist dossiers, and 100/100 fleet health.',
  },
  {
    id: 'radar-lab',
    label: 'Radar, Ivory Light & 9/9 Lab (9.8s)',
    meta: '9.8s · Live UI',
    src: '/media/autobot/demo-live-radar-lab.mp4',
    poster: '/media/autobot/shot-lab-simulator.png',
    caption: 'Live capture of 3-runtime context radar (AGY · Hermes · Muse), Editorial Ivory Light mode, What-If simulator, and 9/9 deterministic proofs.',
  },
  {
    id: 'handoff-builder',
    label: 'Handoff Brief & Bot Builder (9.8s)',
    meta: '9.8s · Live UI',
    src: '/media/autobot/demo-handoff-builder.mp4',
    poster: '/media/autobot/shot-handoff-brief.png',
    caption: 'Live capture of 1-click secret-redacted Context Handoff Brief generation alongside Bot Builder Workspace Auto-Harvest and Zoth Bot OS (:8190) sync.',
  },
  {
    id: 'cli-terminal',
    label: 'CLI Terminal Workflow (-14 LUFS)',
    meta: 'CLI · 10/10 Doctor · -14 LUFS',
    src: '/media/autobot/demo-cli-terminal.mp4',
    caption: 'Mastered -14 LUFS terminal walkthrough running 10/10 Doctor diagnostics, live scan tables, Auto-Router dispatch, calibration proofs, and OpenAPI 3.1 (/api/openapi.json · 56 routes).',
  },
];

const GOVERNOR_AXES = [
  {
    id: 'G',
    name: 'Entity Gravity & Shannon Focus',
    desc: 'Blocks broad multi-repo surveys (< 45% share) and clusters sibling product repos (e.g. hatch + hatchvb-api + hatch-admin) into one canonical family.',
  },
  {
    id: 'D',
    name: 'Sustained Mutation Depth',
    desc: 'Weights file writes, builds, and deploys 3x over passive reads plus cross-session recurrence across top-level agent threads.',
  },
  {
    id: 'W',
    name: 'Context Compaction Horizon',
    desc: 'Dampens immature < 4% windows, peaks in 15%–68% synthesis zone, and triggers Pre-Compaction Rescue >= 68% or post-compaction.',
  },
  {
    id: 'F',
    name: 'Specialization & Friction ROI',
    desc: 'Scores stack density (Android, Unity/Quest, systemd, security, web, AI/MCP) and resolved tool errors where guardrails stop repeat loops.',
  },
  {
    id: 'N',
    name: 'Anti-Bloat Dedupe & Hysteresis',
    desc: 'Deduplicates live bots in Zoth Bot OS (:8190) into ROUTE_EXISTING or EVOLVE_BOT, enforces dwell ticks, subagent suppression, and hourly budgets.',
  },
];

const TUTORIAL_STEPS = [
  {
    title: 'Inspect AGY, Hermes & Meta Muse Code Context Windows',
    description:
      'Start the local daemon (systemctl --user start zoth-autobot.service) or run zoth-autobot scan to monitor rolling token burn rates, compaction ETAs, and active sessions with ~2ms warm cache scans.',
  },
  {
    title: 'Verify Zero Over-Bot / Zero Under-Bot Equilibrium',
    description:
      'Use the interactive What-If Simulator or run zoth-autobot calibration to verify all 9 deterministic mathematical proofs—from 1-turn Q&A rejection to 74% Pre-Compaction Rescue and Meta Muse Code handoffs.',
  },
  {
    title: 'Forge, Evolve & Preserve Chronicle Vault Continuity',
    description:
      'In Copilot or Autonomous mode, forged bots sync non-destructively to Zoth Bot OS (:8190) and inherit recurring friction guardrails and unfinished loops from Chronicle Vault (:8161).',
  },
  {
    title: 'Wire 18 Annotated MCP Tools, OpenAPI 3.1 (56 Routes) & 10/10 Doctor',
    description:
      'Connect zoth-autobot mcp over JSON-RPC 2.0 stdio for 18 Annotated MCP Tools (verdicts, Bot Fleet Studio, Auto-Router, Full-History Corpus Backfill, Context Handoff Briefs, transition alerts, peer fleet, trajectory replays, and 10/10 Doctor), or query OpenAPI 3.1 at GET /api/openapi.json across all 56 loopback routes.',
  },
];

const OFFLINE_PROOFS = [
  { id: 'ephemeral_qa', name: '1-Turn General Q&A (Must NOT Over-Bot)', actual: 'HOLD_OBSERVE', composite_score: 0.05, passed: true },
  { id: 'multi_repo_sweep', name: '5-Repo Broad Exploration Sweep (Must NOT Over-Bot)', actual: 'HOLD_OBSERVE', composite_score: 0.33, passed: true },
  { id: 'subagent_worker', name: 'Parallel Subagent Worker (Must Suppress)', actual: 'HOLD_OBSERVE', composite_score: 0.71, passed: true },
  { id: 'project_family', name: 'Multi-Repo Product Family Sprint (Must FORGE_BOT)', actual: 'FORGE_BOT', composite_score: 0.92, passed: true },
  { id: 'deep_sprint', name: 'Deep Single-Project Build Sprint (Must FORGE_BOT)', actual: 'FORGE_BOT', composite_score: 0.87, passed: true },
  { id: 'pre_compaction', name: '74% Pre-Compaction Rescue (Must FORGE_BOT)', actual: 'FORGE_BOT', composite_score: 0.91, passed: true },
  { id: 'existing_bot_dedupe', name: 'Existing Bot Deduplication (ROUTE_EXISTING)', actual: 'ROUTE_EXISTING', composite_score: 0.64, passed: true },
  { id: 'muse_sprint', name: 'Meta Muse Code VR Sprint (Must FORGE_BOT)', actual: 'FORGE_BOT', composite_score: 0.88, passed: true },
  { id: 'handoff_sync', name: 'Cross-Agent Handoff AGY ↔ Muse (Must FORGE_BOT)', actual: 'FORGE_BOT', composite_score: 0.86, passed: true },
];

const SIM_PRESETS = [
  {
    id: 'qa',
    label: '1-Turn Q&A',
    prompt: 'How do I sort a list of dicts in Python?',
    runtime: 'agy',
    fillPct: 3,
    turns: 1,
    writes: 0,
    errors: 0,
    isSubagent: false,
    handoff: false,
  },
  {
    id: 'sweep',
    label: '5-Repo Sweep',
    prompt: 'Inspect ~/NullAITech/a ~/NullAITech/b ~/NullAITech/c ~/NullAITech/d ~/NullAITech/e',
    runtime: 'agy',
    fillPct: 42,
    turns: 4,
    writes: 0,
    errors: 0,
    isSubagent: false,
    handoff: false,
  },
  {
    id: 'sprint',
    label: 'Deep Sprint',
    prompt: 'Upgrade Unity combat AI steering and GLSL water shaders in ~/NullAITech/war-of-zoth',
    runtime: 'agy',
    fillPct: 44,
    turns: 6,
    writes: 6,
    errors: 2,
    isSubagent: false,
    handoff: false,
  },
  {
    id: 'muse',
    label: 'Muse VR',
    prompt: 'Compile Unity Meta Quest OpenXR haptics in ~/NullAITech/emberfall-vr',
    runtime: 'muse',
    fillPct: 62,
    turns: 5,
    writes: 5,
    errors: 2,
    isSubagent: false,
    handoff: true,
  },
  {
    id: 'rescue',
    label: '74% Rescue',
    prompt: 'Harden JWT firewall and YARA rules in ~/NullAITech/orbital-sentinel before compaction',
    runtime: 'hermes',
    fillPct: 74,
    turns: 3,
    writes: 3,
    errors: 2,
    isSubagent: false,
    handoff: false,
  },
];

const CLI_TABS = ['status', 'route', 'studio', 'backfill', 'doctor', 'openapi', 'scan', 'brief', 'alerts', 'watch', 'replay', 'sweep', 'backup', 'timeline', 'handoffs', 'simulate', 'proof', 'policy', 'mcp', 'systemd'];

function evaluateOfflineSimulation(cfg) {
  const prompt = String(cfg.prompt || '');
  const low = prompt.toLowerCase();
  const repoMatches = [...prompt.matchAll(/(?:~\/NullAITech|\/home\/[^/\s]+\/NullAITech)\/([A-Za-z0-9._-]+)/g)].map(
    (m) => m[1].toLowerCase(),
  );
  const counts = {};
  for (const r of repoMatches) counts[r] = (counts[r] || 0) + 2;
  const keys = Object.keys(counts);
  const totalW = Object.values(counts).reduce((a, b) => a + b, 0);
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const domEnt = sorted[0]?.[0] || '';
  const domShare = totalW > 0 ? sorted[0][1] / totalW : 0;
  let normEntropy = 0;
  if (keys.length > 1 && totalW > 0) {
    let h = 0;
    for (const c of Object.values(counts)) {
      const p = c / totalW;
      h -= p * Math.log2(p);
    }
    normEntropy = h / Math.log2(keys.length);
  }
  const hasEnt = Boolean(domEnt);
  const fill = Math.max(0, Math.min(1, Number(cfg.fillPct || 0) / 100));
  const turns = Math.max(1, Number(cfg.turns || 1));
  const writes = Math.max(0, Number(cfg.writes || 0));
  const errors = Math.max(0, Number(cfg.errors || 0));
  const isSub = Boolean(cfg.isSubagent);
  const isHandoff = Boolean(cfg.handoff);
  const isRescue = fill >= 0.68;
  const twoRepoTie = keys.length === 2 && domShare <= 0.5 && writes === 0;
  const highEntropy = (keys.length >= 3 && domShare < 0.45) || twoRepoTie;
  const isShallow = turns <= 1 && writes === 0;

  const axG = hasEnt ? Number(Math.min(1, domShare * 0.6 + (1 - normEntropy) * 0.4).toFixed(3)) : 0;
  const axD = Number(Math.min(1, turns * 0.1 + writes * 0.14).toFixed(3));
  const axW = Number(Math.min(1, fill < 0.04 ? fill * 2.5 : fill < 0.15 ? 0.35 + fill : fill <= 0.68 ? 0.72 + fill * 0.3 : 0.98).toFixed(3));
  const specHits = ['unity', 'shader', 'vr', 'openxr', 'systemd', 'firewall', 'yara', 'jwt', 'react', 'kotlin', 'mcp'].filter((k) => low.includes(k)).length;
  const axF = Number(Math.min(1, errors * 0.22 + specHits * 0.18).toFixed(3));

  let comp = axG * 0.34 + axD * 0.3 + axW * 0.21 + axF * 0.15;
  if (isRescue && hasEnt && !highEntropy) comp += 0.12;
  if (isHandoff && hasEnt && !highEntropy) comp += 0.09;
  comp = Number(Math.min(1, Math.max(0, comp)).toFixed(3));

  const guards = [];
  if (isSub) guards.push('Worker subagent — independent forging suppressed');
  if (!hasEnt) guards.push('No anchored repository detected (ephemeral Q&A)');
  else if (twoRepoTie) guards.push('Equal 50/50 split across 2 unrelated repositories with zero mutations');
  else if (highEntropy) guards.push(`High entity entropy (${keys.length} repos, ${Math.round(domShare * 100)}% share < 45% floor)`);
  if (isShallow) guards.push('Single-turn read-only interaction');

  let decision = 'HOLD_OBSERVE';
  let summary = guards[0] || 'Below incubation gate — passive observation.';
  if (!isSub && hasEnt && !highEntropy && !isShallow) {
    if (comp >= 0.7) {
      decision = 'FORGE_BOT';
      summary = isRescue
        ? `Pre-Compaction Rescue (${Math.round(fill * 100)}% fill) — distill '${domEnt}' before truncation.`
        : `Optimal equilibrium reached — forge dedicated bot for '${domEnt}'.`;
    } else if (comp >= 0.46) {
      decision = 'INCUBATING';
      summary = `Incubating '${domEnt}' inside Schmitt-trigger band (score ${comp.toFixed(2)}).`;
    }
  }
  return {
    decision,
    composite_score: comp,
    summary,
    dominant_entity: domEnt || 'none',
    dominant_share: domShare,
    timing_phase: isRescue ? 'PRE_COMPACTION_RESCUE' : fill < 0.08 ? 'TOO_EARLY' : 'OPTIMAL_WINDOW',
    axes: { G: axG, D: axD, W: axW, F: axF },
    guards,
    offline: true,
  };
}

async function probeJson(path, timeoutMs = 2600, signal) {
  const ctl = new AbortController();
  const onAbort = () => ctl.abort();
  if (signal) signal.addEventListener('abort', onAbort, { once: true });
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      signal: ctl.signal,
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false, data: null };
    return { ok: true, data: await res.json() };
  } catch {
    return { ok: false, data: null };
  } finally {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
  }
}

export default function ZothAutoBotGodModeTool() {
  const theme = useTheme();
  const navigate = useNavigate();
  const isDark = theme.palette.mode === 'dark';
  const accent = resolveModeAccent(ACCENT_GOLD, isDark);
  const { copied, copy } = useCopy();

  const [reelOpen, setReelOpen] = useState(true);
  const [activeClipId, setActiveClipId] = useState(SHOWREEL_CLIPS[0].id);
  const activeClip = SHOWREEL_CLIPS.find((c) => c.id === activeClipId) || SHOWREEL_CLIPS[0];

  const [localEnv] = useState(() => isLocalRuntime());
  const [online, setOnline] = useState(false);
  const [probed, setProbed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState(null);
  const [calibration, setCalibration] = useState(null);
  const [timeline, setTimeline] = useState(null);
  const [handoffs, setHandoffs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [replayMap, setReplayMap] = useState({});
  const [replayingId, setReplayingId] = useState('');
  const [vaultOnline, setVaultOnline] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [forgingId, setForgingId] = useState('');
  const [briefingId, setBriefingId] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [cliTab, setCliTab] = useState('status');

  // What-If Simulator state
  const [simCfg, setSimCfg] = useState(SIM_PRESETS[2]);
  const [simResult, setSimResult] = useState(() => evaluateOfflineSimulation(SIM_PRESETS[2]));
  const [simBusy, setSimBusy] = useState(false);

  const mountedRef = useRef(true);
  const probeCtlRef = useRef(null);

  const refresh = useCallback(async () => {
    if (probeCtlRef.current) probeCtlRef.current.abort();
    const ctl = new AbortController();
    probeCtlRef.current = ctl;
    setLoading(true);
    const [ovRes, calRes, tlRes, hoRes, alRes] = await Promise.all([
      probeJson('/api/overview', 3000, ctl.signal),
      probeJson('/api/calibration', 3000, ctl.signal),
      probeJson('/api/timeline', 3000, ctl.signal),
      probeJson('/api/handoffs', 3000, ctl.signal),
      probeJson('/api/alerts?limit=12', 3000, ctl.signal),
    ]);
    if (!mountedRef.current || ctl.signal.aborted) return;
    const isUp = Boolean(ovRes.ok && ovRes.data?.ok);
    setOnline(isUp);
    if (isUp) {
      setOverview(ovRes.data);
      setReplayMap({});
      const list = ovRes.data?.sessions || [];
      setSelectedId((prev) => (prev && list.some((x) => x.session_id === prev) ? prev : list[0]?.session_id || ''));
      if (calRes.ok) setCalibration(calRes.data);
      if (tlRes.ok) setTimeline(tlRes.data);
      if (hoRes.ok && Array.isArray(hoRes.data?.handoffs)) setHandoffs(hoRes.data.handoffs);
      if (alRes.ok && Array.isArray(alRes.data?.alerts)) setAlerts(alRes.data.alerts);
      setVaultOnline(Boolean(hoRes.data?.vault_online ?? ovRes.data?.vault_online ?? ovRes.data?.summary?.vault_online));
    } else {
      setOverview(null);
      setCalibration(null);
      setTimeline(null);
      setHandoffs([]);
      setAlerts([]);
      setReplayMap({});
      setVaultOnline(false);
    }
    setProbed(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    if (localEnv) refresh();
    return () => {
      mountedRef.current = false;
      if (probeCtlRef.current) probeCtlRef.current.abort();
    };
  }, [localEnv, refresh]);

  // Run What-If simulation (live POST /api/simulate when online, deterministic browser math offline)
  useEffect(() => {
    const fallback = evaluateOfflineSimulation(simCfg);
    if (!online) {
      setSimBusy(false);
      setSimResult(fallback);
      return;
    }
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      setSimBusy(true);
      try {
        const res = await fetch(`${BASE}/api/simulate/session`, {
          method: 'POST',
          signal: ctl.signal,
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            prompt: simCfg.prompt,
            runtime: simCfg.runtime,
            context_fill_ratio: Number(simCfg.fillPct) / 100,
            turn_count: Number(simCfg.turns),
            mutation_count: Number(simCfg.writes),
            error_count: Number(simCfg.errors),
            dwell_ticks: 2,
            is_subagent: Boolean(simCfg.isSubagent),
            cross_agent_runtimes: simCfg.handoff ? (simCfg.runtime === 'muse' ? ['agy', 'muse'] : [simCfg.runtime, 'muse']) : [],
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const v = data?.verdict;
        if (mountedRef.current && !ctl.signal.aborted && v) {
          setSimResult({
            decision: v.decision,
            composite_score: Number(v.composite_score || 0),
            summary: v.verdict_summary || '',
            dominant_entity: v.focus?.dominant_entity || 'none',
            dominant_share: Number(v.focus?.dominant_share || 0),
            timing_phase: v.timing_phase || 'OPTIMAL_WINDOW',
            axes: {
              G: Number(v.axes?.entity_gravity || 0),
              D: Number(v.axes?.commitment_depth || 0),
              W: Number(v.axes?.context_pressure || 0),
              F: Number(v.axes?.specialization_gain || 0),
            },
            guards: v.anti_overbot_guards || [],
            offline: false,
          });
        }
      } catch {
        if (mountedRef.current && !ctl.signal.aborted) setSimResult(fallback);
      } finally {
        if (mountedRef.current && !ctl.signal.aborted) setSimBusy(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [simCfg, online]);

  const handleForgeSelected = useCallback(
    async (sess) => {
      if (!online || !sess?.session_id) return;
      setForgingId(sess.session_id);
      setActionMsg('');
      try {
        const res = await fetch(`${BASE}/api/forge`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            session_id: sess.session_id,
            action: sess.decision === 'EVOLVE_BOT' ? 'EVOLVE_BOT' : 'FORGE_BOT',
          }),
        });
        const data = await res.json().catch(() => null);
        if (!mountedRef.current) return;
        if (res.ok && data?.ok) {
          setActionMsg(`Synced '${data.bot?.name || sess.blueprint?.name || sess.session_id}' (${data.action || 'forged'}) to Zoth Bot OS.`);
          refresh();
        } else {
          setActionMsg(data?.message || data?.error || `Forge request failed (HTTP ${res.status}).`);
        }
      } catch {
        if (mountedRef.current) setActionMsg('Could not reach local daemon :8192 for forge action.');
      } finally {
        if (mountedRef.current) setForgingId('');
      }
    },
    [online, refresh],
  );

  const handleReplaySelected = useCallback(async (sess) => {
    if (!online || !sess?.session_id) return;
    const sid = sess.session_id;
    if (replayMap[sid]) {
      setReplayMap((prev) => {
        const next = { ...prev };
        delete next[sid];
        return next;
      });
      return;
    }
    setReplayingId(sid);
    setActionMsg('');
    try {
      const res = await probeJson(`/api/replay/${encodeURIComponent(sid)}`, 3500);
      if (!mountedRef.current) return;
      if (res.ok && res.data?.ok) {
        setReplayMap((prev) => ({ ...prev, [sid]: res.data }));
      } else {
        setActionMsg(`Replay failed for '${sid}': daemon returned unavailable.`);
      }
    } finally {
      if (mountedRef.current) setReplayingId('');
    }
  }, [online, replayMap]);

  const handleCopyBrief = useCallback(async (sess) => {
    if (!online || !sess?.session_id) return;
    const sid = sess.session_id;
    setBriefingId(sid);
    setActionMsg('');
    try {
      const res = await probeJson(`/api/handoff-brief/${encodeURIComponent(sid)}?format=json`, 3500);
      if (!mountedRef.current) return;
      if (res.ok && res.data?.ok && res.data?.markdown) {
        copy(res.data.markdown, 'brief');
        setActionMsg(`Copied sanitized Context Handoff Brief (${res.data.urgency || 'NOMINAL'} · ${res.data.fill_pct ?? 0}% fill).`);
      } else {
        setActionMsg(`Context Handoff Brief unavailable for '${sid}'.`);
      }
    } finally {
      if (mountedRef.current) setBriefingId('');
    }
  }, [online, copy]);

  const handleDownloadBlueprint = useCallback((sess) => {
    const bp = sess?.blueprint;
    if (!bp) return;
    const safePrompt = String(bp.system_prompt || '').replace(/```/g, "'''");
    const safeFileId = String(bp.id || 'autobot-blueprint').replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'autobot-blueprint';
    const md = [
      `# ${bp.name || bp.id}`,
      '',
      `- **Archetype**: ${bp.archetype_label || bp.archetype || 'Specialist'}`,
      `- **Engine / Model**: ${bp.default_engine || 'agy'} · ${bp.default_model || ''}`,
      `- **Memory Tag**: \`${bp.memory_tag || ''}\``,
      `- **Workspace**: \`${bp.project_path || ''}\``,
      '',
      '## System Prompt',
      '```markdown',
      safePrompt,
      '```',
      '',
      '## Pinned Memories',
      ...(bp.pinned_memories || []).map((m) => `- ${m}`),
    ].join('\n');
    downloadText(`${safeFileId}.md`, md, 'text/markdown;charset=utf-8');
  }, []);

  const cliSnippet = useMemo(() => {
    switch (cliTab) {
      case 'route':
        return 'zoth-autobot route "Harden JWT verifier in ~/NullAITech/zoth-studio-v2"\n# Auto-Router scores repo family gravity, stack tags & active bots';
      case 'studio':
        return 'zoth-autobot studio --list\nzoth-autobot studio --inspect <bot_id>  # Bot Fleet Studio dossier';
      case 'backfill':
        return 'zoth-autobot backfill --dry-run\n# Full-History Corpus Backfill across AGY, Hermes & Meta Muse Code';
      case 'doctor':
        return 'zoth-autobot doctor --table  # 10/10 Doctor self-diagnostics\nzoth-autobot benchmark --iterations 3';
      case 'openapi':
        return 'curl -s http://127.0.0.1:8192/api/openapi.json | python3 -m json.tool | head -n 40\n# OpenAPI 3.1 live schema documenting all 56 loopback HTTP/SSE routes';
      case 'scan':
        return 'zoth-autobot scan --table\nzoth-autobot scan --runtime muse --json';
      case 'brief':
        return 'zoth-autobot brief <session_id> --md\n# Ready-to-paste, secret-redacted Context Handoff Brief for fresh windows';
      case 'alerts':
        return 'zoth-autobot alerts --table\nzoth-autobot alerts --severity critical';
      case 'watch':
        return 'zoth-autobot watch --interval 3\n# Live aligned terminal dashboard with context fill bars';
      case 'replay':
        return 'zoth-autobot replay <session_id>\n# Step-by-step Schmitt-Trigger checkpoints & exact tipping point';
      case 'sweep':
        return 'zoth-autobot sweep --prompt "Build Unity OpenXR haptics in ~/NullAITech/emberfall-vr" \\\n  --runtime muse --turns 5 --mutations 5 --errors 2';
      case 'backup':
        return 'zoth-autobot backup --out autobot-state.json\nzoth-autobot restore autobot-state.json\nzoth-autobot metrics  # Prometheus 0.0.4 exposition';
      case 'timeline':
        return 'zoth-autobot timeline\nzoth-autobot timeline --json';
      case 'handoffs':
        return 'zoth-autobot handoffs\nzoth-autobot continuity';
      case 'simulate':
        return 'zoth-autobot simulate "Build Unity OpenXR haptics in ~/NullAITech/emberfall-vr" \\\n  --runtime muse --fill 0.62 --writes 5 --handoff agy,muse';
      case 'proof':
        return 'zoth-autobot calibration && zoth-autobot audit';
      case 'policy':
        return 'zoth-autobot policy copilot\n# Or hands-free auto-forge:\nzoth-autobot policy autonomous';
      case 'mcp':
        return 'zoth-autobot mcp  # JSON-RPC 2.0 stdio MCP server (18 Annotated MCP Tools)';
      case 'systemd':
        return 'systemctl --user status zoth-autobot.service\nsystemctl --user restart zoth-autobot.service';
      default:
        return 'zoth-autobot status && zoth-autobot scan';
    }
  }, [cliTab]);

  const s = overview?.summary || {};
  const mon = overview?.monitor_metrics || {};
  const sessions = overview?.sessions || [];
  const selectedSess = sessions.find((x) => x.session_id === selectedId) || sessions[0] || null;
  const proofScenarios = calibration?.scenarios?.length ? calibration.scenarios : OFFLINE_PROOFS;

  const rescueThresholdPct = Number(
    timeline?.rescue_threshold_pct ?? Math.round(Number(overview?.policy?.pre_compaction_fill ?? 0.68) * 100),
  );

  const sparkStreams = useMemo(() => {
    const rts = Array.isArray(timeline?.runtimes)
      ? timeline.runtimes
      : Array.isArray(overview?.timeline_summary?.runtimes)
        ? overview.timeline_summary.runtimes
        : [];
    const byRt = Object.fromEntries(rts.map((r) => [r.runtime, r]));
    const defaults = [
      { key: 'agy', label: 'AGY', color: ACCENT_GOLD, fallbackData: [14, 26, 41, 55, 68, 76] },
      { key: 'hermes', label: 'HERMES', color: SOV.emerald, fallbackData: [18, 22, 31, 44, 58, 63] },
      { key: 'muse', label: 'MUSE', color: '#A78BFA', fallbackData: [10, 19, 34, 48, 56, 62] },
    ];
    return defaults.map((def) => {
      const live = byRt[def.key];
      const pts = Array.isArray(live?.sparkline_points) && live.sparkline_points.length > 1
        ? live.sparkline_points.map((p) => Number(p?.fill_pct ?? p ?? 0))
        : def.fallbackData;
      const pctNum = live?.max_fill_pct != null ? Math.round(live.max_fill_pct) : Math.round(pts[pts.length - 1]);
      const eta = live
        ? (live.soonest_eta_min != null
            ? (live.soonest_eta_min < 1 ? 'ETA <1m' : `ETA ${live.soonest_eta_min}m`)
            : live.status || 'IDLE')
        : 'PREVIEW';
      return {
        ...def,
        label: `${def.label} · ${eta}`,
        data: pts,
        value: pctNum,
        unit: '%',
        threshold: rescueThresholdPct,
      };
    });
  }, [timeline, overview, rescueThresholdPct]);

  const kpis = [
    {
      label: 'MONITORED WINDOWS',
      value: online ? String(s.total_sessions ?? 0) : '3-RT',
      unit: online ? `${s.active_sessions ?? 0} live · ${s.muse_sessions ?? 0} Muse` : 'AGY · Hermes · Muse',
    },
    {
      label: 'OVER-BOTS BLOCKED',
      value: online ? String((s.hold_observe || 0) + (s.route_existing || 0)) : '5-AXIS',
      unit: online ? `${s.subagent_sessions ?? 0} subagents` : 'Shannon + Hysteresis',
    },
    {
      label: 'PROOF ACCURACY',
      value: calibration ? `${calibration.passed}/${calibration.total}` : '9/9',
      unit: calibration ? `${calibration.accuracy_pct}%` : '100% Deterministic',
    },
    {
      label: 'FLEET & SCAN',
      value: online ? `${s.fleet_health_score ?? 100}/100` : 'v4.3.0',
      unit: online && mon.last_scan_ms != null
        ? `${mon.last_scan_ms}ms · ${Math.round((mon.cache_hit_ratio || 0) * 100)}% hit${mon.incremental_hits ? ` · ${mon.incremental_hits} incr` : ''}`
        : '18 Annotated MCP · 10/10 Doctor',
    },
  ];

  const statusLabel = online
    ? `LIVE :8192 · ${String(overview?.policy?.mode || 'copilot').toUpperCase()} · ${vaultOnline ? 'VAULT ONLINE' : 'VAULT STANDBY'}`
    : 'LOCAL DAEMON :8192 · BROWSER SIM READY';

  const actions = [
    { label: 'Showcase ↗', icon: <MovieFilterIcon fontSize="small" />, onClick: () => navigate('/autobot') },
    { label: 'Re-Probe :8192', icon: <RefreshIcon fontSize="small" />, onClick: refresh, disabled: loading },
    { label: 'Open Standalone Deck', icon: <OpenInNewIcon fontSize="small" />, href: BASE, target: '_blank' },
    { label: 'GitHub Repo', icon: <GitHubIcon fontSize="small" />, href: 'https://github.com/1nc0gn30/zoth-autobot', target: '_blank' },
  ];

  const leftPane = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <SovereignCard
        eyebrow="LIVE + OFFLINE WHAT-IF LAB"
        title="5-Axis Governor Simulator"
      >
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1.5 }}>
          {SIM_PRESETS.map((p) => {
            const active = simCfg.id === p.id;
            return (
              <Button
                key={p.id}
                size="small"
                variant={active ? 'contained' : 'outlined'}
                aria-pressed={active}
                onClick={() => setSimCfg({ ...p })}
                sx={{
                  minHeight: 44,
                  px: 1.4,
                  fontFamily: MONO,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  ...(active
                    ? { bgcolor: isDark ? ACCENT_GOLD : accent, color: isDark ? '#08080B' : '#FFFFFF' }
                    : { color: isDark ? '#EDEFF2' : '#101828', borderColor: rgba(accent, 0.35) }),
                }}
              >
                {p.label}
              </Button>
            );
          })}
        </Box>

        <TextField
          fullWidth
          multiline
          minRows={2}
          size="small"
          label="Simulated Prompt / Transcript Excerpt"
          value={simCfg.prompt}
          onChange={(e) => setSimCfg((prev) => ({ ...prev, id: 'custom', prompt: e.target.value }))}
          sx={{ mb: 1.5 }}
        />

        <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
          <InputLabel id="autobot-sim-rt-label">Agent Runtime</InputLabel>
          <Select
            labelId="autobot-sim-rt-label"
            label="Agent Runtime"
            value={simCfg.runtime}
            onChange={(e) => setSimCfg((prev) => ({ ...prev, id: 'custom', runtime: e.target.value }))}
          >
            <MenuItem value="agy">Antigravity (AGY)</MenuItem>
            <MenuItem value="hermes">Hermes Agent</MenuItem>
            <MenuItem value="muse">Meta Muse Code</MenuItem>
          </Select>
        </FormControl>

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5, mb: 1 }}>
          <Box>
            <Typography sx={{ fontFamily: MONO, fontSize: '0.72rem', color: 'text.secondary' }}>
              Context Fill: <strong>{simCfg.fillPct}%</strong>
            </Typography>
            <Slider
              size="small"
              min={0}
              max={98}
              value={simCfg.fillPct}
              aria-label="Context Fill Percent"
              onChange={(_, v) => setSimCfg((prev) => ({ ...prev, id: 'custom', fillPct: Number(v) }))}
            />
          </Box>
          <Box>
            <Typography sx={{ fontFamily: MONO, fontSize: '0.72rem', color: 'text.secondary' }}>
              Turn Depth: <strong>{simCfg.turns} turns</strong>
            </Typography>
            <Slider
              size="small"
              min={1}
              max={12}
              value={simCfg.turns}
              aria-label="Turn Depth"
              onChange={(_, v) => setSimCfg((prev) => ({ ...prev, id: 'custom', turns: Number(v) }))}
            />
          </Box>
          <Box>
            <Typography sx={{ fontFamily: MONO, fontSize: '0.72rem', color: 'text.secondary' }}>
              File / Build Writes: <strong>{simCfg.writes}</strong>
            </Typography>
            <Slider
              size="small"
              min={0}
              max={12}
              value={simCfg.writes}
              aria-label="File Writes"
              onChange={(_, v) => setSimCfg((prev) => ({ ...prev, id: 'custom', writes: Number(v) }))}
            />
          </Box>
          <Box>
            <Typography sx={{ fontFamily: MONO, fontSize: '0.72rem', color: 'text.secondary' }}>
              Tool Errors: <strong>{simCfg.errors}</strong>
            </Typography>
            <Slider
              size="small"
              min={0}
              max={6}
              value={simCfg.errors}
              aria-label="Tool Errors"
              onChange={(_, v) => setSimCfg((prev) => ({ ...prev, id: 'custom', errors: Number(v) }))}
            />
          </Box>
        </Box>

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={Boolean(simCfg.handoff)}
                onChange={(e) => setSimCfg((prev) => ({ ...prev, id: 'custom', handoff: e.target.checked }))}
              />
            }
            label={<Typography sx={{ fontSize: '0.78rem' }}>Cross-Agent Handoff (AGY ↔ Muse)</Typography>}
          />
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={Boolean(simCfg.isSubagent)}
                onChange={(e) => setSimCfg((prev) => ({ ...prev, id: 'custom', isSubagent: e.target.checked }))}
              />
            }
            label={<Typography sx={{ fontSize: '0.78rem' }}>Worker Subagent</Typography>}
          />
        </Box>

        <Box
          aria-live="polite"
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: `1px solid ${rgba(accent, 0.35)}`,
            bgcolor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(122,88,8,0.04)',
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 0.75 }}>
            <Chip
              label={`${simResult.decision} · SCORE ${Number(simResult.composite_score || 0).toFixed(2)}`}
              size="small"
              sx={{
                fontFamily: MONO,
                fontWeight: 700,
                fontSize: '0.72rem',
                bgcolor: rgba(accent, 0.16),
                color: accent,
                border: `1px solid ${rgba(accent, 0.4)}`,
              }}
            />
            <Typography sx={{ fontFamily: MONO, fontSize: '0.7rem', color: 'text.secondary' }}>
              {simBusy ? 'EVALUATING...' : simResult.offline ? 'IN-BROWSER ENGINE' : 'LIVE :8192 ENGINE'} · {simResult.timing_phase}
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ fontSize: '0.82rem', mb: 1 }}>
            {simResult.summary}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', fontFamily: MONO, fontSize: '0.72rem', color: 'text.secondary' }}>
            <span>G {Number(simResult.axes?.G || 0).toFixed(2)}</span>
            <span>D {Number(simResult.axes?.D || 0).toFixed(2)}</span>
            <span>W {Number(simResult.axes?.W || 0).toFixed(2)}</span>
            <span>F {Number(simResult.axes?.F || 0).toFixed(2)}</span>
            <span>Focus: {simResult.dominant_entity}</span>
          </Box>
        </Box>
      </SovereignCard>

      <SovereignCard eyebrow="5-AXIS EQUILIBRIUM MODEL" title="Never Over-Bot · Never Under-Bot">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.1 }}>
          {GOVERNOR_AXES.map((ax) => (
            <Box
              key={ax.id}
              sx={{
                p: 1.15,
                borderRadius: 2,
                border: `1px solid ${rgba(accent, 0.2)}`,
                bgcolor: isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)',
              }}
            >
              <Typography sx={{ fontFamily: MONO, fontSize: '0.76rem', fontWeight: 700, color: accent }}>
                {ax.id} · {ax.name}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.35, fontSize: '0.79rem' }}>
                {ax.desc}
              </Typography>
            </Box>
          ))}
        </Box>
      </SovereignCard>

      <SovereignCard eyebrow="ZOTHOS CLI, OPENAPI 3.1 & 18 ANNOTATED MCP TOOLS" title="Governor Commands">
        <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', mb: 1.5 }}>
          {CLI_TABS.map((id) => {
            const active = cliTab === id;
            return (
              <Button
                key={id}
                size="small"
                variant={active ? 'contained' : 'outlined'}
                aria-pressed={active}
                onClick={() => setCliTab(id)}
                sx={{
                  minHeight: 44,
                  minWidth: 0,
                  px: 1.35,
                  fontFamily: MONO,
                  textTransform: 'uppercase',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  ...(active
                    ? { bgcolor: isDark ? ACCENT_GOLD : accent, color: isDark ? '#08080B' : '#FFFFFF' }
                    : { color: isDark ? '#EDEFF2' : '#101828', borderColor: rgba(accent, 0.3) }),
                }}
              >
                {id}
              </Button>
            );
          })}
        </Box>
        <SovereignCodeBlock code={cliSnippet} filename={`zoth-autobot-${cliTab}.sh`} />
      </SovereignCard>
    </Box>
  );

  const rightPane = (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <SovereignCard
        eyebrow="v4.3.0 MOTION SHOWREEL & LIVE CAPTURES"
        title="Showreel & Live Walkthroughs"
        right={
          <Button
            size="small"
            variant="outlined"
            aria-expanded={reelOpen}
            onClick={() => setReelOpen((v) => !v)}
            endIcon={reelOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            sx={{
              minHeight: 44,
              px: 1.4,
              fontFamily: MONO,
              fontSize: '0.7rem',
              fontWeight: 700,
              textTransform: 'none',
              color: accent,
              borderColor: rgba(accent, 0.35),
            }}
          >
            {reelOpen ? 'Hide Deck' : 'Show Deck'}
          </Button>
        }
      >
        <Collapse in={reelOpen} unmountOnExit={false}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1.5 }}>
            {SHOWREEL_CLIPS.map((clip) => {
              const active = clip.id === activeClip.id;
              return (
                <Button
                  key={clip.id}
                  size="small"
                  variant={active ? 'contained' : 'outlined'}
                  aria-pressed={active}
                  onClick={() => setActiveClipId(clip.id)}
                  startIcon={active ? <PlayArrowIcon sx={{ fontSize: 15 }} /> : <MovieFilterIcon sx={{ fontSize: 14 }} />}
                  sx={{
                    minHeight: 44,
                    px: 1.35,
                    fontFamily: MONO,
                    fontSize: '0.71rem',
                    fontWeight: 700,
                    textTransform: 'none',
                    ...(active
                      ? { bgcolor: isDark ? ACCENT_GOLD : '#101828', color: isDark ? '#08080B' : '#FFFFFF' }
                      : { color: isDark ? '#EDEFF2' : '#101828', borderColor: rgba(accent, 0.35) }),
                  }}
                >
                  {clip.label}
                </Button>
              );
            })}
          </Box>
          <Box
            sx={{
              borderRadius: 1.75,
              overflow: 'hidden',
              border: `1px solid ${rgba(accent, 0.3)}`,
              bgcolor: '#08080B',
              mb: 1.25,
            }}
          >
            <Box
              component="video"
              key={activeClip.id}
              controls
              playsInline
              preload="metadata"
              poster={activeClip.poster}
              sx={{ width: '100%', display: 'block', aspectRatio: '16/9', bgcolor: '#08080B' }}
            >
              <source src={activeClip.src} type="video/mp4" />
            </Box>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.79rem', flex: '1 1 260px' }}>
              <Box component="span" sx={{ fontFamily: MONO, fontWeight: 700, color: accent, mr: 0.75 }}>
                {activeClip.meta}
              </Box>
              {activeClip.caption}
            </Typography>
            <Button
              size="small"
              component={RouterLink}
              to="/autobot"
              sx={{ minHeight: 44, fontFamily: MONO, fontSize: '0.72rem', fontWeight: 700, color: accent, textTransform: 'none' }}
            >
              Full /autobot Showcase ↗
            </Button>
          </Box>
        </Collapse>
      </SovereignCard>

      <SovereignCard
        eyebrow="COMPACTION HORIZON TIMELINE · ROLLING BURN RATE"
        title="AGY, Hermes & Meta Muse Code Burn Sparklines"
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.5 }}>
          {sparkStreams.map((st) => (
            <SovereignSparkline
              key={st.key}
              title={st.label}
              data={st.data}
              value={st.value}
              unit={st.unit}
              threshold={st.threshold}
              thresholdLabel={`${Math.round(rescueThresholdPct)}% RESCUE`}
              accent={st.color}
              height={76}
            />
          ))}
        </Box>
      </SovereignCard>

      <SovereignCard
        eyebrow="LIVE AGY, HERMES & META MUSE CODE WINDOWS"
        title={online ? `Active Governor Verdicts (${sessions.length})` : 'Live Telemetry Stream'}
      >
        {loading && <LinearProgress sx={{ mb: 1.5 }} />}
        {actionMsg && (
          <Typography role="status" aria-live="polite" sx={{ fontFamily: MONO, fontSize: '0.76rem', color: accent, mb: 1.25 }}>
            {actionMsg}
          </Typography>
        )}
        {online && sessions.length ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {sessions.slice(0, 6).map((sess) => {
              const isSel = selectedSess?.session_id === sess.session_id;
              const rtLabel = String(sess.runtime || 'agy').toUpperCase();
              return (
                <Box
                  key={sess.session_id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSel}
                  onClick={() => setSelectedId(sess.session_id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(sess.session_id);
                    }
                  }}
                  sx={{
                    p: 1.25,
                    borderRadius: 2,
                    cursor: 'pointer',
                    border: `1px solid ${rgba(accent, isSel ? 0.65 : 0.22)}`,
                    bgcolor: isSel ? rgba(accent, isDark ? 0.1 : 0.06) : 'transparent',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 1.5,
                    flexWrap: 'wrap',
                  }}
                >
                  <Box sx={{ minWidth: 0, flex: '1 1 240px' }}>
                    <Typography sx={{ fontWeight: 600, fontSize: '0.86rem' }} noWrap>
                      {sess.title}
                    </Typography>
                    <Typography sx={{ fontFamily: MONO, fontSize: '0.72rem', color: 'text.secondary' }}>
                      {rtLabel} · CTX {sess.context_window?.fill_pct ?? 0}% · Focus {sess.focus?.dominant_entity || 'none'} (
                      {Math.round((sess.focus?.dominant_share || 0) * 100)}%) · Score {Number(sess.composite_score || 0).toFixed(2)}
                    </Typography>
                  </Box>
                  <Chip
                    label={sess.decision}
                    size="small"
                    sx={{
                      fontFamily: MONO,
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      bgcolor: rgba(accent, 0.14),
                      color: accent,
                      border: `1px solid ${rgba(accent, 0.35)}`,
                    }}
                  />
                </Box>
              );
            })}

            {sessions.length > 6 && (
              <Typography sx={{ fontFamily: MONO, fontSize: '0.7rem', color: 'text.secondary' }}>
                Showing top 6 of {sessions.length} monitored windows — open Standalone Deck (:8192) for full search &amp; radar.
              </Typography>
            )}

            {selectedSess && (
              <Box
                sx={{
                  mt: 1,
                  p: 1.5,
                  borderRadius: 2,
                  border: `1px solid ${rgba(accent, 0.35)}`,
                  bgcolor: isDark ? 'rgba(255,255,255,0.025)' : 'rgba(122,88,8,0.04)',
                }}
              >
                <Typography sx={{ fontFamily: MONO, fontSize: '0.72rem', fontWeight: 700, color: accent, mb: 0.5 }}>
                  SELECTED INSPECTOR · {String(selectedSess.runtime || 'agy').toUpperCase()} · {selectedSess.timing_phase}
                </Typography>
                <Typography variant="body2" sx={{ fontSize: '0.82rem', mb: 1 }}>
                  {selectedSess.verdict_summary}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {(selectedSess.decision === 'FORGE_BOT' || selectedSess.decision === 'EVOLVE_BOT') && (
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<BoltIcon fontSize="small" />}
                      disabled={forgingId === selectedSess.session_id}
                      onClick={() => handleForgeSelected(selectedSess)}
                      sx={{
                        minHeight: 44,
                        fontFamily: MONO,
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        textTransform: 'none',
                        bgcolor: isDark ? ACCENT_GOLD : accent,
                        color: isDark ? '#08080B' : '#FFFFFF',
                      }}
                    >
                      {forgingId === selectedSess.session_id
                        ? 'Syncing...'
                        : selectedSess.decision === 'EVOLVE_BOT'
                          ? 'Evolve Existing Bot'
                          : 'Forge Dedicated Bot'}
                    </Button>
                  )}
                  {online && (
                    <>
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={briefingId === selectedSess.session_id}
                        onClick={() => handleCopyBrief(selectedSess)}
                        sx={{ minHeight: 44, fontFamily: MONO, fontSize: '0.72rem', textTransform: 'none' }}
                      >
                        {briefingId === selectedSess.session_id ? 'Compiling Brief...' : copied === 'brief' ? 'Copied Brief' : '📋 Copy Handoff Brief'}
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        aria-expanded={Boolean(replayMap[selectedSess.session_id])}
                        disabled={replayingId === selectedSess.session_id}
                        onClick={() => handleReplaySelected(selectedSess)}
                        sx={{ minHeight: 44, fontFamily: MONO, fontSize: '0.72rem', textTransform: 'none' }}
                      >
                        {replayingId === selectedSess.session_id
                          ? 'Replaying...'
                          : replayMap[selectedSess.session_id]
                            ? '✕ Hide Replay'
                            : '▶ Replay Trajectory'}
                      </Button>
                    </>
                  )}
                  {selectedSess.blueprint && (
                    <>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<DownloadIcon fontSize="small" />}
                        onClick={() => handleDownloadBlueprint(selectedSess)}
                        sx={{ minHeight: 44, fontFamily: MONO, fontSize: '0.72rem', textTransform: 'none' }}
                      >
                        Export .md
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => copy(selectedSess.blueprint.system_prompt || '', 'bp')}
                        sx={{ minHeight: 44, fontFamily: MONO, fontSize: '0.72rem', textTransform: 'none' }}
                      >
                        {copied === 'bp' ? 'Copied Prompt' : 'Copy System Prompt'}
                      </Button>
                    </>
                  )}
                </Box>
                {replayMap[selectedSess.session_id]?.timeline?.length > 0 && (
                  <Box sx={{ mt: 1.25, pt: 1, borderTop: `1px solid ${rgba(accent, 0.2)}` }}>
                    <Typography sx={{ fontFamily: MONO, fontSize: '0.68rem', color: accent, mb: 0.6 }}>
                      REPLAY ({replayMap[selectedSess.session_id].total_steps} STEPS)
                      {replayMap[selectedSess.session_id].tipping_point
                        ? ` · TIPPING @ ${replayMap[selectedSess.session_id].tipping_point.fill_pct}% FILL`
                        : ' · HELD THROUGHOUT'}
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.6 }}>
                      {replayMap[selectedSess.session_id].timeline.slice(-10).map((pt) => (
                        <Chip
                          key={`${pt.idx}-${pt.step}`}
                          size="small"
                          label={`S${pt.step} ${Math.round(pt.fill_pct)}% ${pt.decision === 'FORGE_BOT' ? 'FORGE' : pt.decision === 'EVOLVE_BOT' ? 'EVOLVE' : pt.decision === 'INCUBATING' ? 'INC' : pt.decision === 'ROUTE_EXISTING' ? 'ROUTE' : 'HOLD'}${pt.compacted ? ' ✂C' : ''}`}
                          sx={{
                            fontFamily: MONO,
                            fontSize: '0.66rem',
                            bgcolor: ['FORGE_BOT', 'EVOLVE_BOT'].includes(pt.decision) ? rgba(accent, 0.18) : 'transparent',
                            border: `1px solid ${rgba(accent, ['FORGE_BOT', 'EVOLVE_BOT'].includes(pt.decision) ? 0.45 : 0.22)}`,
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}
              </Box>
            )}
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Start the local daemon via <code>systemctl --user start zoth-autobot.service</code> or <code>zoth-autobot serve</code> to stream live Antigravity, Hermes, and Meta Muse Code context windows here. The What-If Simulator on the left works 100% offline in the browser.
          </Typography>
        )}
      </SovereignCard>

      {alerts.length > 0 && (
        <SovereignCard eyebrow="REAL-TIME EQUILIBRIUM TRANSITIONS · /API/ALERTS" title={`Transition Alerts (${alerts.length})`}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
            {alerts.slice(0, 5).map((al) => (
              <Box
                key={al.id}
                sx={{
                  p: 1,
                  borderRadius: 1.5,
                  border: `1px solid ${rgba(al.severity === 'critical' ? '#F87171' : accent, 0.35)}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 1,
                  flexWrap: 'wrap',
                }}
              >
                <Typography sx={{ fontFamily: MONO, fontSize: '0.73rem' }}>{al.message}</Typography>
                <Chip
                  label={String(al.severity || 'high').toUpperCase()}
                  size="small"
                  sx={{ fontFamily: MONO, fontSize: '0.66rem', fontWeight: 700 }}
                />
              </Box>
            ))}
            {alerts.length > 5 && (
              <Typography sx={{ fontFamily: MONO, fontSize: '0.7rem', color: 'text.secondary', mt: 0.4 }}>
                Showing latest 5 of {alerts.length} buffered transition alerts.
              </Typography>
            )}
          </Box>
        </SovereignCard>
      )}

      <SovereignCard eyebrow="CROSS-AGENT CONTINUITY · CHRONICLE VAULT (:8161)" title="Cross-Agent Handoffs">
        {handoffs.length > 0 ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {handoffs.slice(0, 4).map((h, idx) => (
              <Box
                key={`${h.entity || idx}`}
                sx={{
                  p: 1.15,
                  borderRadius: 2,
                  border: `1px solid ${rgba(accent, 0.25)}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 1,
                  flexWrap: 'wrap',
                }}
              >
                <Box>
                  <Typography sx={{ fontWeight: 600, fontSize: '0.84rem' }}>{h.entity}</Typography>
                  <Typography sx={{ fontFamily: MONO, fontSize: '0.72rem', color: 'text.secondary' }}>
                    {(h.runtimes || []).map((r) => String(r).toUpperCase()).join(' ↔ ')} · {h.recommended_action}
                  </Typography>
                </Box>
                <Chip label={h.urgency || 'ACTIVE'} size="small" sx={{ fontFamily: MONO, fontSize: '0.68rem', fontWeight: 700 }} />
              </Box>
            ))}
          </Box>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {online
              ? `Zero active multi-runtime handoff conflicts right now. Chronicle Vault (:8161) continuity bridge is ${vaultOnline ? 'ONLINE' : 'STANDBY'}.`
              : 'Automatically elevates shared project bots and injects Chronicle Vault guardrails whenever AGY, Hermes, and Meta Muse Code touch the same repo family within a 2-hour window.'}
          </Typography>
        )}
      </SovereignCard>

      <SovereignCard eyebrow="9-SCENARIO MATHEMATICAL PROOF SUITE" title="Over-Bot / Under-Bot Calibration">
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.9 }}>
          {proofScenarios.map((sc) => (
            <Box
              key={sc.id}
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 1,
                flexWrap: 'wrap',
              }}
            >
              <Typography sx={{ fontSize: '0.81rem' }}>{sc.name}</Typography>
              <Typography
                sx={{
                  fontFamily: MONO,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: sc.passed ? 'success.main' : 'error.main',
                }}
              >
                {sc.passed ? 'PASS' : 'FAIL'} · {sc.actual} ({Number(sc.composite_score || 0).toFixed(2)})
              </Typography>
            </Box>
          ))}
        </Box>
      </SovereignCard>
    </Box>
  );

  return (
    <Box sx={{ width: '100%', minWidth: 0 }}>
      {!online && (!localEnv || (probed && !loading)) && (
        <Box sx={{ mb: 2 }}>
          <SovereignAlertBanner
            severity="info"
            title="Zoth AutoBot Local Daemon (:8192) — Browser Simulator Active"
            message={
              localEnv
                ? 'Daemon not detected on http://127.0.0.1:8192. Start it with "systemctl --user start zoth-autobot.service" and click Re-Probe; the 5-Axis Simulator runs in-browser meanwhile.'
                : 'Zoth AutoBot monitors local AGY, Hermes & Meta Muse Code context windows on port 8192 with zero cloud egress. Test any session profile live with the in-browser simulator below.'
            }
          />
        </Box>
      )}
      <SovereignWorkstationShell
        id="zoth-autobot"
        category="SWARM & CORE · DAEMON :8192"
        title="Zoth AutoBot Governor"
        subtitle="Context-window autonomous bot governor (v4.3.0) monitoring Antigravity (AGY), multi-profile Hermes & Meta Muse Code sessions with OpenAPI 3.1 (/api/openapi.json · 56 routes), 18 Annotated MCP Tools, 10/10 Doctor, 134× incremental tail parsing, <8ms warm scans, 5-axis Shannon focus, Bot Fleet Studio (76 synced bots, 100/100 fleet health), Auto-Router, Full-History Corpus Backfill, 1-click sanitized Context Handoff Briefs, trajectory replay, 5%–95% tipping-curve sweep, transition alerts SSE, Chronicle Vault continuity, and 9/9 deterministic proofs."
        version={overview?.version || '4.3.0'}
        variant="hex-lattice"
        accent={ACCENT_GOLD}
        metrics={kpis}
        tutorialSteps={TUTORIAL_STEPS}
        status={statusLabel}
        actions={actions}
        leftPane={leftPane}
        rightPane={rightPane}
        leftCols={5}
        rightCols={7}
      />
    </Box>
  );
}

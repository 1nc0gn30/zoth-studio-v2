import React, { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Paper, Typography, Button, Chip } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import MovieFilterIcon from '@mui/icons-material/MovieFilter';
import LaunchIcon from '@mui/icons-material/Launch';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import LocalSystemDossier from '../components/LocalSystemDossier';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const serif = '"Cormorant Garamond", Georgia, serif';

const SHOWCASE_CLIPS = [
  {
    id: 'showreel',
    label: '15s Launch Showreel (-14 LUFS)',
    shortTag: '15.0s · 60FPS · -14 LUFS',
    src: '/media/autobot/zoth-autobot-showreel.mp4',
    poster: '/media/autobot/zoth-autobot-showreel-poster.png',
    caption:
      '15-second 60fps launch cut with mastered -14 LUFS audio covering the 5-axis equilibrium governor, Bot Fleet Studio, Auto-Router, OpenAPI 3.1 (56 routes), and 18 Annotated MCP Tools.',
  },
  {
    id: 'fleet-studio',
    label: 'Bot Fleet Studio & Dossier (10.7s)',
    shortTag: '10.7s · LIVE UI CAPTURE',
    src: '/media/autobot/demo-fleet-studio.mp4',
    poster: '/media/autobot/shot-fleet-studio-dark.png',
    caption:
      'Real workstation recording of Bot Fleet Studio managing 76 synced specialist bots, inspecting dossiers, and verifying 100/100 fleet health across Zoth Bot OS (:8190).',
  },
  {
    id: 'radar-lab',
    label: 'Radar, Ivory Light & 9/9 Lab (9.8s)',
    shortTag: '9.8s · LIVE UI CAPTURE',
    src: '/media/autobot/demo-live-radar-lab.mp4',
    poster: '/media/autobot/shot-lab-simulator.png',
    caption:
      'Live capture of 3-runtime context window gauges (AGY, Hermes, Meta Muse Code), Editorial Ivory Light theme switching, the interactive What-If Simulator, and 9/9 deterministic calibration proofs.',
  },
  {
    id: 'handoff-builder',
    label: 'Handoff Brief & Bot Builder (9.8s)',
    shortTag: '9.8s · LIVE UI CAPTURE',
    src: '/media/autobot/demo-handoff-builder.mp4',
    poster: '/media/autobot/shot-handoff-brief.png',
    caption:
      'Live capture of 1-click secret-redacted Context Handoff Brief generation for pre-compaction continuity alongside Bot Builder Workspace Auto-Harvest and Zoth Bot OS (:8190) sync.',
  },
  {
    id: 'cli-terminal',
    label: 'CLI Terminal Workflow (-14 LUFS)',
    shortTag: 'CLI · 10/10 DOCTOR · -14 LUFS',
    src: '/media/autobot/demo-cli-terminal.mp4',
    caption:
      'Mastered -14 LUFS terminal walkthrough running zoth-autobot doctor (10/10 Doctor), live scan tables, Auto-Router dispatch, calibration proofs, and OpenAPI 3.1 (/api/openapi.json · 56 routes) inspection.',
  },
];

const SCREENSHOT_PREVIEWS = [
  {
    id: 'shot-fleet-studio',
    clipId: 'fleet-studio',
    src: '/media/autobot/shot-fleet-studio-dark.png',
    alt: 'Zoth AutoBot v4.3.0 Bot Fleet Studio and specialist bot dossier interface in obsidian dark mode',
    kicker: 'BOT FLEET STUDIO · 76 SYNCED BOTS',
    title: 'Specialist Dossier & Fleet Hygiene',
    clipLabel: 'Play 10.7s Capture',
  },
  {
    id: 'shot-lab-simulator',
    clipId: 'radar-lab',
    src: '/media/autobot/shot-lab-simulator.png',
    alt: 'Zoth AutoBot v4.3.0 5-axis What-If Governor Simulator and 9/9 deterministic proof calibration lab',
    kicker: 'WHAT-IF SIMULATOR · 9/9 PROOFS',
    title: '5-Axis Equilibrium & Calibration Lab',
    clipLabel: 'Play 9.8s Capture',
  },
  {
    id: 'shot-handoff-brief',
    clipId: 'handoff-builder',
    src: '/media/autobot/shot-handoff-brief.png',
    alt: 'Zoth AutoBot v4.3.0 secret-redacted Context Handoff Brief modal showing ROUTE_EXISTING decision score, context fill ETA, workspace branch, and high-activity files',
    kicker: 'HANDOFF BRIEF · SECRET-REDACTED',
    title: 'Pre-Compaction Context Handoff Brief',
    clipLabel: 'Play 9.8s Capture',
  },
  {
    id: 'shot-bot-builder',
    clipId: 'handoff-builder',
    src: '/media/autobot/shot-bot-builder.png',
    alt: 'Zoth AutoBot v4.3.0 Bot Fleet Studio Bot Builder form with workspace repo Auto-Fill, specialist archetype selector, routing keywords, and Zoth Bot OS (:8190) sync',
    kicker: 'BOT BUILDER · REPO AUTO-FILL',
    title: 'Workspace Auto-Harvest & Bot Builder',
    clipLabel: 'Play 9.8s Capture',
  },
];

function AutoBotVideoShowcase() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [activeId, setActiveId] = useState(SHOWCASE_CLIPS[0].id);

  const activeClip = SHOWCASE_CLIPS.find((c) => c.id === activeId) || SHOWCASE_CLIPS[0];

  const accent = isDark ? '#D4AF37' : '#7A5808';
  const accentWash = isDark ? 'rgba(212, 175, 55, 0.10)' : 'rgba(122, 88, 8, 0.07)';
  const accentBorder = isDark ? 'rgba(212, 175, 55, 0.32)' : 'rgba(122, 88, 8, 0.28)';
  const cardBg = isDark ? '#0E1016' : '#FFFFFF';
  const subtleBg = isDark ? '#080A0F' : '#F3EFE6';
  const textPrimary = isDark ? '#F5F1E6' : '#101828';
  const textSecondary = isDark ? '#B8B2AA' : '#334155';
  const textMuted = isDark ? '#A8A29E' : '#475569';
  const hairline = isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(16, 24, 40, 0.12)';

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 2,
          mb: 2.5,
        }}
      >
        <Box>
          <Typography
            sx={{
              fontFamily: mono,
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              color: accent,
              mb: 0.75,
            }}
          >
            INTERACTIVE VIDEO SHOWREEL &amp; LIVE UI WALKTHROUGHS
          </Typography>
          <Typography
            component="h2"
            variant="h3"
            sx={{
              fontFamily: serif,
              fontWeight: 600,
              fontSize: { xs: '1.8rem', md: '2.25rem' },
              color: textPrimary,
              lineHeight: 1.15,
            }}
          >
            Watch AutoBot v4.3.0 in Motion
          </Typography>
        </Box>
        <Button
          component={RouterLink}
          to="/tools/zoth-autobot"
          variant="outlined"
          startIcon={<LaunchIcon sx={{ fontSize: 16 }} />}
          sx={{
            minHeight: 44,
            fontFamily: mono,
            fontSize: '0.76rem',
            fontWeight: 700,
            textTransform: 'none',
            color: accent,
            borderColor: accentBorder,
            bgcolor: accentWash,
            px: 2,
            borderRadius: 1.5,
            '&:hover': { borderColor: accent, bgcolor: accentWash },
          }}
        >
          Open Live Workstation
        </Button>
      </Box>

      <Paper
        elevation={0}
        sx={{
          borderRadius: 2.5,
          overflow: 'hidden',
          bgcolor: cardBg,
          border: `1px solid ${accentBorder}`,
          mb: 3,
        }}
      >
        {/* Clip Selector Tabs */}
        <Box
          role="tablist"
          aria-label="Zoth AutoBot video showcase clips"
          sx={{
            p: { xs: 1.5, sm: 2 },
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            bgcolor: subtleBg,
            borderBottom: `1px solid ${hairline}`,
          }}
        >
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {SHOWCASE_CLIPS.map((clip) => {
              const active = clip.id === activeClip.id;
              return (
                <Button
                  key={clip.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(clip.id)}
                  startIcon={active ? <PlayArrowIcon sx={{ fontSize: 16 }} /> : <MovieFilterIcon sx={{ fontSize: 15 }} />}
                  sx={{
                    minHeight: 44,
                    px: 1.75,
                    fontFamily: mono,
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    textTransform: 'none',
                    borderRadius: 1.5,
                    border: `1px solid ${active ? accent : hairline}`,
                    bgcolor: active ? (isDark ? '#D4AF37' : '#101828') : cardBg,
                    color: active ? (isDark ? '#08080B' : '#FFFFFF') : textPrimary,
                    '&:hover': {
                      borderColor: accent,
                      bgcolor: active
                        ? isDark
                          ? '#E5C158'
                          : '#1E293B'
                        : isDark
                          ? 'rgba(212,175,55,0.10)'
                          : 'rgba(122,88,8,0.06)',
                    },
                  }}
                >
                  {clip.label}
                </Button>
              );
            })}
          </Box>
          <Chip
            label={activeClip.shortTag}
            size="small"
            sx={{
              fontFamily: mono,
              fontSize: '0.68rem',
              fontWeight: 700,
              bgcolor: accentWash,
              color: accent,
              border: `1px solid ${accentBorder}`,
            }}
          />
        </Box>

        {/* Video Stage */}
        <Box sx={{ bgcolor: '#08080B', position: 'relative' }}>
          <Box
            component="video"
            key={activeClip.id}
            controls
            playsInline
            preload="metadata"
            poster={activeClip.poster}
            sx={{
              width: '100%',
              display: 'block',
              aspectRatio: '16/9',
              bgcolor: '#08080B',
            }}
          >
            <source src={activeClip.src} type="video/mp4" />
          </Box>
        </Box>

        {/* Telemetry Caption Footer */}
        <Box
          sx={{
            px: { xs: 2, sm: 2.5 },
            py: 1.75,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            bgcolor: subtleBg,
            borderTop: `1px solid ${hairline}`,
          }}
        >
          <Box sx={{ flex: '1 1 360px', minWidth: 0 }}>
            <Typography
              sx={{
                fontFamily: mono,
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: accent,
                mb: 0.35,
              }}
            >
              ACTIVE REEL · {activeClip.label.toUpperCase()}
            </Typography>
            <Typography sx={{ fontSize: '0.86rem', lineHeight: 1.55, color: textSecondary }}>
              {activeClip.caption}
            </Typography>
          </Box>
          <Button
            component="a"
            href={activeClip.src}
            target="_blank"
            rel="noopener noreferrer"
            size="small"
            variant="outlined"
            endIcon={<OpenInNewIcon sx={{ fontSize: 14 }} />}
            sx={{
              minHeight: 44,
              px: 1.75,
              fontFamily: mono,
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'none',
              color: textPrimary,
              borderColor: hairline,
              bgcolor: cardBg,
              flexShrink: 0,
              '&:hover': { borderColor: accent, color: accent },
            }}
          >
            Direct MP4
          </Button>
        </Box>
      </Paper>

        {/* Screenshot Preview Strip (2x2 Grid) */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
          gap: 2.5,
        }}
      >
        {SCREENSHOT_PREVIEWS.map((shot) => {
          const selected = activeClip.id === shot.clipId;
          return (
            <Paper
              key={shot.id}
              elevation={0}
              sx={{
                borderRadius: 2.5,
                overflow: 'hidden',
                bgcolor: cardBg,
                border: `1px solid ${selected ? accent : hairline}`,
                display: 'flex',
                flexDirection: 'column',
                transition: 'border-color 0.2s ease',
                '&:hover': { borderColor: accentBorder },
              }}
            >
              <Box
                component="img"
                src={shot.src}
                alt={shot.alt}
                loading="lazy"
                sx={{
                  width: '100%',
                  display: 'block',
                  aspectRatio: '16/9',
                  objectFit: 'cover',
                  bgcolor: '#08080B',
                  borderBottom: `1px solid ${hairline}`,
                }}
              />
              <Box
                sx={{
                  p: 2,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.25,
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontFamily: mono,
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      color: accent,
                      mb: 0.25,
                    }}
                  >
                    {shot.kicker}
                  </Typography>
                  <Typography sx={{ fontWeight: 700, fontSize: '0.94rem', color: textPrimary }}>
                    {shot.title}
                  </Typography>
                  <Typography sx={{ fontSize: '0.78rem', color: textMuted, mt: 0.25 }}>
                    Click to switch video player to this walkthrough capture.
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant={selected ? 'contained' : 'outlined'}
                  onClick={() => setActiveId(shot.clipId)}
                  startIcon={<PlayArrowIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    minHeight: 44,
                    px: 1.6,
                    fontFamily: mono,
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'none',
                    borderRadius: 1.5,
                    ...(selected
                      ? {
                          bgcolor: isDark ? '#D4AF37' : '#101828',
                          color: isDark ? '#08080B' : '#FFFFFF',
                          '&:hover': { bgcolor: isDark ? '#E5C158' : '#1E293B' },
                        }
                      : {
                          color: textPrimary,
                          borderColor: hairline,
                          '&:hover': { borderColor: accent, color: accent },
                        }),
                  }}
                >
                  {selected ? 'Active Clip' : shot.clipLabel}
                </Button>
              </Box>
            </Paper>
          );
        })}
      </Box>
    </Box>
  );
}

export default function AutoBotShowcasePage() {
  return (
    <LocalSystemDossier
      tone="gold"
      kicker="ZOTH AUTOBOT v4.3.0 · CONTEXT GOVERNOR"
      badges={[
        '18 ANNOTATED MCP TOOLS',
        'OPENAPI 3.1 · 56 ROUTES',
        '10/10 DOCTOR',
        '3/3 RUNTIMES: AGY · HERMES · MUSE',
        '76 SYNCED BOTS · 100/100 HEALTH',
        '0 EXTERNAL RUNTIME DEPS',
      ]}
      title="Context-Window Autonomous Bot"
      accentWord="Governor."
      subtitle="Zoth AutoBot v4.3.0 runs as a zero-dependency local Python loopback daemon on 127.0.0.1:8192 watching Antigravity (AGY), multi-profile Hermes Agent, and Meta Muse Code sessions in real time. Its 5-axis equilibrium governor blocks Q&A noise and broad sweeps while distilling focused sprints and >= 68% pre-compaction contexts into specialist bots managed through Bot Fleet Studio, Auto-Router, Full-History Corpus Backfill, OpenAPI 3.1 (/api/openapi.json · 56 routes), 10/10 Doctor diagnostics, and 18 Annotated MCP Tools."
      toolRoute="/tools/zoth-autobot"
      toolLabel="Open AutoBot Workstation"
      cloneCommand="git clone https://github.com/1nc0gn30/zoth-autobot.git && cd zoth-autobot && zoth-autobot serve"
      repoUrl="https://github.com/1nc0gn30/zoth-autobot"
      repoLabel="Get Zoth AutoBot Repo"
      showSupportStrip={true}
      overviewTitle="Zero Over-Bot / Zero Under-Bot Equilibrium"
      overviewParagraphs={[
        'Autonomous coding sessions fail at two opposite boundaries: spawning throwaway bots during casual Q&A or 5-repo exploration sweeps (over-botting), or crossing a context-window compaction cliff mid-sprint without preserving architecture decisions and recurring tool-error fixes (under-botting).',
        'Zoth AutoBot evaluates every live transcript across five deterministic mathematical axes with Schmitt-trigger dwell hysteresis, routes incoming prompts to the highest-affinity specialist via Auto-Router, backfills historical session corpora on demand, and synchronizes 76 specialist bots non-destructively with Zoth Bot OS (:8190) and Chronicle Vault (:8161).',
      ]}
      pipelineSteps={[
        {
          label: 'G · Entity Gravity & Shannon Focus',
          detail:
            'Measures normalized Shannon entropy across referenced repositories, rejecting multi-repo sweeps (< 45% dominant share) while clustering sibling product repos into one canonical family.',
        },
        {
          label: 'D · Sustained Mutation Depth',
          detail:
            'Weights file edits, builds, and deploys 3x higher than passive file reads and tracks multi-turn persistence plus cross-session recurrence.',
        },
        {
          label: 'W · Context Compaction Horizon',
          detail:
            'Dampens immature < 4% windows, peaks across the 15%–68% synthesis zone, and triggers Pre-Compaction Rescue at >= 68% fill or post-compaction events.',
        },
        {
          label: 'F · Specialization & Friction ROI',
          detail:
            'Quantifies domain stack density (Android, Unity/Quest, systemd, security, React/Vite, AI/MCP) and resolved tool failures where pinned guardrails prevent repeat loops.',
        },
        {
          label: 'N · Anti-Bloat Dedupe & Schmitt Hysteresis',
          detail:
            'Matches against the 76 live bots in Bot Fleet Studio (:8190) to emit ROUTE_EXISTING or EVOLVE_BOT instead of duplicates, enforcing dwell ticks, subagent suppression, and hourly forge budgets.',
        },
      ]}
      specs={[
        { key: 'Release & Daemon', value: 'v4.3.0 · 127.0.0.1:8192' },
        { key: 'OpenAPI Contract', value: 'OpenAPI 3.1 (/api/openapi.json · 56 routes)' },
        { key: 'MCP Tools', value: '18 Annotated MCP Tools (JSON-RPC 2.0 Stdio)' },
        { key: 'Diagnostics & Proofs', value: '10/10 Doctor · 9/9 Deterministic Scenarios' },
        { key: 'Watched Runtimes', value: '3/3 (AGY · Hermes · Muse)' },
        { key: 'Bot Fleet Studio', value: '76 Synced Bots · 100/100 Health' },
        { key: 'Scan Throughput', value: '<8ms Warm · 134× Tail Parse · 0 Runtime Deps' },
      ]}
      quickstartLines={[
        '# Inspect 10/10 Doctor checks, live context windows & 9/9 mathematical proofs',
        'zoth-autobot doctor --table',
        'zoth-autobot scan --table && zoth-autobot calibration',
        '',
        '# Route a task, audit Bot Fleet Studio & inspect OpenAPI 3.1 (56 routes)',
        'zoth-autobot route "Harden JWT verifier in ~/NullAITech/zoth-studio-v2"',
        'zoth-autobot studio --list && curl -s http://127.0.0.1:8192/api/openapi.json | head',
        '',
        '# Launch loopback workstation (:8192) or attach 18 Annotated MCP Tools',
        'zoth-autobot serve --port 8192',
        'zoth-autobot mcp',
      ]}
      capabilitiesKicker="AUTOBOT v4.3.0 SUBSYSTEMS"
      capabilitiesTitle="Six Local-First Governor & Fleet Modules"
      capabilities={[
        {
          tag: '5-AXIS GOVERNOR',
          title: 'Deterministic Equilibrium Scoring',
          desc: 'Evaluates AGY, multi-profile Hermes, and Meta Muse Code transcripts with Shannon focus, mutation weighting, compaction horizon tracking, and 9/9 verifiable calibration proofs.',
        },
        {
          tag: 'BOT FLEET STUDIO',
          title: '76-Bot Dossier & Health Audit',
          desc: 'Inspects, deduplicates, and evolves specialist bot blueprints synchronized non-destructively to Zoth Bot OS (:8190), preserving 100/100 fleet health and pinned memories.',
        },
        {
          tag: 'AUTO-ROUTER',
          title: 'Prompt-to-Specialist Dispatch',
          desc: 'Matches incoming prompts and workspace paths to the optimal specialist bot via autobot_route_bot using repo family gravity, stack signals, and active handoff context.',
        },
        {
          tag: 'CORPUS BACKFILL',
          title: 'Full-History Transcript Recovery',
          desc: 'Scans historical AGY, Hermes, and Muse session logs via autobot_backfill_corpus to recover missed architectural guardrails and project invariants into structured blueprints.',
        },
        {
          tag: 'HANDOFFS & REPLAY',
          title: 'Sanitized Briefs & Tipping Lab',
          desc: 'Compiles 1-click secret-redacted Context Handoff Briefs, step-by-step Schmitt-trigger trajectory replays, and 5%–95% sensitivity tipping curves in both Dark and Ivory modes.',
        },
        {
          tag: '18 ANNOTATED MCP · OPENAPI 3.1',
          title: 'OpenAPI 3.1 (56 Routes), MCP & 10/10 Doctor',
          desc: 'Ships 18 Annotated MCP Tools over JSON-RPC 2.0 stdio, live OpenAPI 3.1 (/api/openapi.json · 56 routes), 10/10 Doctor diagnostics, Prometheus /metrics, SSE transition alerts, pinned-IP signed webhooks, and Tailscale peer fleet aggregation with 0 external runtime deps.',
        },
      ]}
      funnelToolTitle="Zoth AutoBot v4.3.0"
      funnelToolTag="CONTEXT GOVERNOR · :8192"
      funnelToolDesc="Zero-dependency local Context-Window Autonomous Bot Governor (:8192) with OpenAPI 3.1 (/api/openapi.json · 56 routes), 18 Annotated MCP Tools, 10/10 Doctor, Bot Fleet Studio (76 synced bots, 100/100 fleet health), Auto-Router, Full-History Corpus Backfill, and 9/9 proofs."
    >
      <AutoBotVideoShowcase />
    </LocalSystemDossier>
  );
}

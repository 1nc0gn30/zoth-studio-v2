import React, { useState, useMemo, useEffect } from 'react';
import {
  Box, Typography, Paper, Chip, Button, Unstable_Grid2 as Grid, Stack, TextField,
  Card, CardContent, IconButton, Tooltip, Alert, InputAdornment, Dialog,
  DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import CodeIcon from '@mui/icons-material/Code';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DownloadIcon from '@mui/icons-material/Download';
import LockIcon from '@mui/icons-material/Lock';
import BoltIcon from '@mui/icons-material/Bolt';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import SecurityIcon from '@mui/icons-material/Security';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import SpeedIcon from '@mui/icons-material/Speed';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import GppGoodIcon from '@mui/icons-material/GppGood';
import ReportProblemIcon from '@mui/icons-material/ReportProblem';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import InfoIcon from '@mui/icons-material/Info';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import SovereignBand from '../sovereign/SovereignBand.jsx';
import { SovereignEyebrow } from '../sovereign/typography.jsx';
import { parseRobotsTxtDeepLink, buildRobotsTxtDeepLink } from '../../utils/robotsTxtDeepLink';
import {
  parseRobotsTxt,
  matchRule,
  evaluateBot,
  computeCrawlabilityScore,
  auditRobotsTxt,
  summarizeAudit,
} from '../../utils/robotsTxtEngine';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';

// ---------------------------------------------------------------------------
// RFC 9309 Presets
// ---------------------------------------------------------------------------
const PRESETS = {
  'ai-welcome': `# Robots.txt — Welcoming AI Crawlers & Frontier Search Engines
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/private/
Disallow: /checkout/

# Frontier Search & AI Overview Crawlers
User-agent: Googlebot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Applebot
Allow: /

Sitemap: https://nullai.tech/sitemap.xml`,

  'balanced': `# Robots.txt — Balanced Security & Indexation
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /internal/
Disallow: /private/
Disallow: /tmp/

# Block general aggressive web scrapers
User-agent: CCBot
Disallow: /

User-agent: Bytespider
Disallow: /

# Allow Verified Search & RAG bots
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: GPTBot
Allow: /
Disallow: /private/

Sitemap: https://nullai.tech/sitemap.xml`,

  'saas': `# Robots.txt — Modern SaaS & API Isolation
User-agent: *
Allow: /
Disallow: /dashboard/
Disallow: /settings/
Disallow: /billing/
Disallow: /api/v*/keys/
Disallow: /webhooks/

User-agent: Googlebot
Allow: /

User-agent: GPTBot
Allow: /
Disallow: /dashboard/

User-agent: ClaudeBot
Allow: /
Disallow: /dashboard/

Sitemap: https://nullai.tech/sitemap.xml`,

  'strict': `# Robots.txt — Strict Anti-Scraping
User-agent: *
Allow: /
Disallow: /admin/

# Explicitly Block AI Training Scrapers
User-agent: GPTBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: Anthropic-AI
Disallow: /

User-agent: Bytespider
Disallow: /

# Allow Traditional Search
User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

Sitemap: https://nullai.tech/sitemap.xml`
};

const BOTS = [
  { id: 'Googlebot', name: 'Googlebot', role: 'Google Search & SGE', icon: '◎', color: '#4285F4' },
  { id: 'GPTBot', name: 'GPTBot', role: 'OpenAI Search & ChatGPT', icon: '◈', color: '#10A37F' },
  { id: 'ClaudeBot', name: 'ClaudeBot', role: 'Anthropic Claude & Artifacts', icon: '◈', color: '#D97706' },
  { id: 'PerplexityBot', name: 'PerplexityBot', role: 'Perplexity Answer Engine', icon: '⚡', color: '#06B6D4' },
  { id: 'Applebot', name: 'Applebot', role: 'Apple Intelligence & Siri', icon: '★', color: '#A855F7' },
  { id: 'Bingbot', name: 'Bingbot', role: 'Bing Search & Copilot', icon: '⌕', color: '#008AD7' },
  { id: 'CCBot', name: 'CCBot', role: 'Common Crawl General Scraper', icon: '◈', color: '#64748B' }
];

// ---------------------------------------------------------------------------
// RFC 9309 Real-Time Parser & Evaluator — now shared from utils/robotsTxtEngine
// (see test-robots-txt-engine.mjs for coverage of parser/matcher/evaluator/audit)
// ---------------------------------------------------------------------------
export default function RobotsTxtAuditorGodModeTool() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // Tool State
  const [selectedPreset, setSelectedPreset] = useState(() => {
    if (typeof window === 'undefined') return 'ai-welcome';
    try {
      return parseRobotsTxtDeepLink(window.location.search).preset;
    } catch {
      return 'ai-welcome';
    }
  });
  const [robotsContent, setRobotsContent] = useState(() => {
    if (typeof window === 'undefined') return PRESETS['ai-welcome'];
    try {
      const parsed = parseRobotsTxtDeepLink(window.location.search);
      return PRESETS[parsed.preset] || PRESETS['ai-welcome'];
    } catch {
      return PRESETS['ai-welcome'];
    }
  });
  const [testPath, setTestPath] = useState(() => {
    if (typeof window === 'undefined') return '/';
    try {
      return parseRobotsTxtDeepLink(window.location.search).path || '/';
    } catch {
      return '/';
    }
  });
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    try {
      window.history.replaceState(null, '', buildRobotsTxtDeepLink('', window.location.pathname, { preset: selectedPreset, path: testPath }));
    } catch {
      /* non-browser render — link stays unmirrored */
    }
  }, [selectedPreset, testPath]);

  const handleCopyLink = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(buildRobotsTxtDeepLink(window.location.origin, window.location.pathname, { preset: selectedPreset, path: testPath }))?.catch?.(() => {});
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(null), 2000);
    }
  };

  const handlePresetChange = (presetKey) => {
    setSelectedPreset(presetKey);
    if (PRESETS[presetKey]) {
      setRobotsContent(PRESETS[presetKey]);
    }
  };

  // Parsed AST & Evaluation
  const parsed = useMemo(() => parseRobotsTxt(robotsContent), [robotsContent]);

  const botResults = useMemo(() => {
    return BOTS.map(bot => {
      const res = evaluateBot(bot.id, testPath, parsed);
      return {
        ...bot,
        allowed: res.allowed,
        reason: res.reason,
        lineNum: res.lineNum
      };
    });
  }, [testPath, parsed]);

  const allowedCount = useMemo(() => botResults.filter(r => r.allowed).length, [botResults]);

  // Crawlability & AEO Score calculation
  const crawlabilityScore = useMemo(
    () => computeCrawlabilityScore(parsed, allowedCount),
    [parsed, allowedCount]
  );

  // RFC 9309 compliance findings (live, recomputed on every edit)
  const auditFindings = useMemo(() => auditRobotsTxt(parsed), [parsed]);
  const auditSummary = useMemo(() => summarizeAudit(auditFindings), [auditFindings]);
  const auditPass = auditSummary.ok;

  const handleCopy = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard?.writeText(robotsContent)?.catch?.(() => {});
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([robotsContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'robots.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const lineCount = robotsContent.split('\n').length;

  return (
    <Box sx={{ width: '100%' }}>
      <SovereignEyebrow accent="#38BDF8" right="Growth & SEO">
        {"robots-txt-auditor"}
      </SovereignEyebrow>
      <SovereignBand
        seed={"robots-txt-auditor"}
        eyebrow={"Growth & SEO"}
        caption={"Robots.txt & AEO Auditor"}
        label={"Robots.txt & AEO Auditor — Zoth sovereign visualisation"}
      />
      {/* --------------------------------------------------------------------- */}
      {/* SOVEREIGN OPEN-ACCESS & TIP SUPPORT BAR                                */}
      {/* --------------------------------------------------------------------- */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          p: { xs: 2, sm: 2.5 },
          borderRadius: 2.5,
          background: isDark
            ? 'linear-gradient(135deg, rgba(212,175,55,0.12) 0%, rgba(16,185,129,0.08) 100%)'
            : 'linear-gradient(135deg, #FEF9E7 0%, #ECFDF5 100%)',
          border: '1.5px solid rgba(212,175,55,0.4)',
          boxShadow: '0 8px 32px rgba(212,175,55,0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              bgcolor: 'rgba(212,175,55,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#D4AF37',
            }}
          >
            <BoltIcon sx={{ fontSize: 26 }} />
          </Box>
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: theme.palette.text.primary }}>
                Robots.txt & AEO Auditor
              </Typography>
              <Chip
                label="✦ 100% FREE & OPEN ACCESS"
                size="small"
                sx={{
                  bgcolor: '#10B981',
                  color: '#08080B',
                  fontWeight: 800,
                  fontSize: '0.68rem',
                  fontFamily: mono,
                }}
              />
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.3 }}>
              RFC 9309 AST validator, AI crawler drift shield, unthrottled exports, and automated robots.txt synthesis.
            </Typography>
          </Box>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
          <Button
            variant="contained"
            href="https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X"
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              bgcolor: '#D4AF37',
              color: '#08080B',
              fontWeight: 800,
              fontSize: '0.82rem',
              fontFamily: mono,
              '&:hover': { bgcolor: '#F5E6AB' },
            }}
          >
            ☕ Buy Us a Coffee
          </Button>
          <Button
            variant="outlined"
            onClick={() => {
              const sol = 'GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK';
              navigator.clipboard?.writeText(sol);
              alert('Solana Tip Address copied: ' + sol);
            }}
            sx={{
              borderColor: '#10B981',
              color: '#10B981',
              fontWeight: 800,
              fontSize: '0.82rem',
              fontFamily: mono,
              '&:hover': { borderColor: '#34D399', bgcolor: 'rgba(16,185,129,0.08)' },
            }}
          >
            Solana Tip ⚡
          </Button>
        </Stack>
      </Paper>

      {/* --------------------------------------------------------------------- */}
      {/* HEADER CONTROLS: PRESET SELECTOR & STATS BAR                           */}
      {/* --------------------------------------------------------------------- */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <FormControl size="small" sx={{ minWidth: 240 }}>
            <InputLabel id="preset-select-label" sx={{ fontFamily: mono, fontSize: '0.82rem' }}>
              Standard Directives Preset
            </InputLabel>
            <Select
              labelId="preset-select-label"
              value={selectedPreset}
              label="Standard Directives Preset"
              onChange={(e) => handlePresetChange(e.target.value)}
              sx={{ fontFamily: mono, fontSize: '0.85rem' }}
            >
              <MenuItem value="ai-welcome" sx={{ fontFamily: mono, fontSize: '0.82rem' }}>
                🌟 AI Welcome (Optimal AEO & SGE)
              </MenuItem>
              <MenuItem value="balanced" sx={{ fontFamily: mono, fontSize: '0.82rem' }}>
                ⚖️ Balanced (Block CCBot/Scrapers)
              </MenuItem>
              <MenuItem value="saas" sx={{ fontFamily: mono, fontSize: '0.82rem' }}>
                🛡️ SaaS & API Isolation (/dashboard)
              </MenuItem>
              <MenuItem value="strict" sx={{ fontFamily: mono, fontSize: '0.82rem' }}>
                🔒 Strict Anti-Scraping (Block AI)
              </MenuItem>
            </Select>
          </FormControl>

          <Chip
            label={`${lineCount} lines • UTF-8`}
            size="small"
            sx={{
              fontFamily: mono,
              fontWeight: 700,
              fontSize: '0.72rem',
              bgcolor: isDark ? '#161B22' : '#E2E8F0',
            }}
          />

          <Chip
            icon={auditPass
              ? <CheckCircleIcon sx={{ fontSize: '0.85rem !important', color: '#10B981' }} />
              : <WarningAmberIcon sx={{ fontSize: '0.85rem !important', color: auditSummary.errors > 0 ? '#EF4444' : '#D97706' }} />}
            label={auditPass
              ? `RFC 9309 ✓ ${auditSummary.total} CHECKS CLEAN`
              : `RFC 9309 ✗ ${auditSummary.errors} ERR (${auditSummary.warnings} WARN)`}
            size="small"
            sx={{
              fontFamily: mono,
              fontWeight: 800,
              fontSize: '0.7rem',
              bgcolor: auditPass
                ? 'rgba(16,185,129,0.1)'
                : auditSummary.errors > 0
                  ? 'rgba(239,68,68,0.12)'
                  : 'rgba(217,119,6,0.12)',
              color: auditPass ? '#10B981' : (auditSummary.errors > 0 ? '#EF4444' : '#D97706'),
              border: `1px solid ${auditPass ? 'rgba(16,185,129,0.25)' : auditSummary.errors > 0 ? 'rgba(239,68,68,0.35)' : 'rgba(217,119,6,0.35)'}`,
            }}
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Chip
            label="✦ 100% FREE & OPEN ACCESS"
            size="small"
            sx={{
              bgcolor: 'rgba(16,185,129,0.15)',
              color: '#10B981',
              fontWeight: 800,
              fontFamily: mono,
              fontSize: '0.72rem',
              border: '1px solid #10B981',
            }}
          />
        </Box>
      </Box>

      {/* --------------------------------------------------------------------- */}
      {/* MAIN TWO-PANE WORKSPACE: LEFT EDITOR & RIGHT SIMULATOR MATRIX         */}
      {/* --------------------------------------------------------------------- */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Left Column: robots.txt Editor */}
        <Grid xs={12} lg={6}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 2.5,
              bgcolor: isDark ? '#08080C' : '#FFFFFF',
              border: `1px solid ${theme.palette.divider}`,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <CodeIcon sx={{ color: '#D4AF37', fontSize: 20 }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 800, fontFamily: mono }}>
                  robots.txt Directives
                </Typography>
              </Box>

              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleCopy}
                  startIcon={copiedCode ? <CheckIcon sx={{ fontSize: 16 }} /> : <ContentCopyIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    fontFamily: mono,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    borderColor: 'rgba(212,175,55,0.4)',
                    color: '#D4AF37',
                  }}
                >
                  {copiedCode ? 'Copied' : 'Copy'}
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={handleCopyLink}
                  startIcon={copiedLink ? <CheckIcon sx={{ fontSize: 16 }} /> : <ContentCopyIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    fontFamily: mono,
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    borderColor: 'rgba(212,175,55,0.4)',
                    color: '#D4AF37',
                  }}
                >
                  {copiedLink ? 'Copied Share Link' : 'Copy Share Link'}
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  onClick={handleDownload}
                  startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    fontFamily: mono,
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    bgcolor: '#D4AF37',
                    color: '#08080B',
                    '&:hover': { bgcolor: '#F5E6AB' },
                  }}
                >
                  Download .txt
                </Button>
              </Stack>
            </Box>

            {/* Quick Directive Insert Buttons */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
              {[
                { label: '+ Allow: /', snippet: '\nAllow: /' },
                { label: '+ Disallow: /admin/', snippet: '\nDisallow: /admin/' },
                { label: '+ GPTBot Allow', snippet: '\n\nUser-agent: GPTBot\nAllow: /' },
                { label: '+ ClaudeBot Allow', snippet: '\n\nUser-agent: ClaudeBot\nAllow: /' },
                { label: '+ Sitemap', snippet: '\nSitemap: https://yourdomain.com/sitemap.xml' }
              ].map((item, idx) => (
                <Chip
                  key={idx}
                  label={item.label}
                  size="small"
                  onClick={() => setRobotsContent(prev => prev + item.snippet)}
                  sx={{
                    fontFamily: mono,
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    bgcolor: isDark ? '#161B22' : '#F1F5F9',
                    border: `1px solid ${theme.palette.divider}`,
                    '&:hover': { bgcolor: 'rgba(212,175,55,0.15)', borderColor: '#D4AF37' }
                  }}
                />
              ))}
            </Box>

            {/* Editor Area with Relative Blurred Paywall if locked */}
            <Box sx={{ position: 'relative', flex: 1, minHeight: 380 }}>
              <TextField
                fullWidth
                multiline
                rows={16}
                value={robotsContent}
                onChange={(e) => setRobotsContent(e.target.value)}
                sx={{
                  fontFamily: mono,
                  '& .MuiInputBase-root': {
                    fontFamily: mono,
                    fontSize: '0.82rem',
                    lineHeight: 1.6,
                    bgcolor: isDark ? '#040406' : '#F8FAFC',
                    p: 2,
                  },
                }}
              />
            </Box>
          </Paper>
        </Grid>

        {/* Right Column: Path Match Tester & Crawler Simulator */}
        <Grid xs={12} lg={6}>
          <Paper
            elevation={0}
            sx={{
              p: 2.5,
              borderRadius: 2.5,
              bgcolor: isDark ? '#08080C' : '#FFFFFF',
              border: `1px solid ${theme.palette.divider}`,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Header: Score Gauge & Title */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                    fontFamily: mono,
                    fontSize: '1.1rem',
                    border: `3px solid ${crawlabilityScore >= 80 ? '#10B981' : crawlabilityScore >= 60 ? '#06B6D4' : '#D4AF37'}`,
                    color: crawlabilityScore >= 80 ? '#10B981' : crawlabilityScore >= 60 ? '#06B6D4' : '#D4AF37',
                    bgcolor: isDark ? '#161B22' : '#F8FAFC',
                  }}
                >
                  {crawlabilityScore}
                </Box>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                    AI Crawlability & AEO Score
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {crawlabilityScore >= 80
                      ? 'Optimal indexation for search engines & AI answer engines.'
                      : 'Basic coverage. Add explicit GPTBot & Sitemap directives.'}
                  </Typography>
                </Box>
              </Box>

              <Chip
                label={`${allowedCount} / ${BOTS.length} Allowed`}
                size="small"
                sx={{
                  fontFamily: mono,
                  fontWeight: 800,
                  fontSize: '0.75rem',
                  bgcolor: allowedCount === BOTS.length ? 'rgba(16,185,129,0.15)' : 'rgba(212,175,55,0.15)',
                  color: allowedCount === BOTS.length ? '#10B981' : '#D4AF37',
                  border: `1px solid ${allowedCount === BOTS.length ? '#10B981' : '#D4AF37'}`,
                }}
              />
            </Box>

            {/* Interactive Path Tester Input */}
            <Box sx={{ mb: 2 }}>
              <Typography variant="caption" sx={{ fontFamily: mono, fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5 }}>
                TEST URL PATH SIMULATION:
              </Typography>
              <TextField
                fullWidth
                size="small"
                value={testPath}
                onChange={(e) => setTestPath(e.target.value)}
                placeholder="/api/private/endpoint"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: 18, color: '#D4AF37' }} />
                    </InputAdornment>
                  ),
                  sx: { fontFamily: mono, fontSize: '0.82rem', bgcolor: isDark ? '#040406' : '#F8FAFC' }
                }}
              />
            </Box>

            {/* Quick Test Path Chips */}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2.5 }}>
              {['/', '/admin', '/api/private', '/dashboard', '/sitemap.xml', '/checkout'].map((sample) => (
                <Chip
                  key={sample}
                  label={sample}
                  size="small"
                  onClick={() => setTestPath(sample)}
                  sx={{
                    fontFamily: mono,
                    fontSize: '0.68rem',
                    cursor: 'pointer',
                    bgcolor: testPath === sample ? (isDark ? 'rgba(212,175,55,0.2)' : '#FEF9E7') : (isDark ? '#161B22' : '#F1F5F9'),
                    borderColor: testPath === sample ? '#D4AF37' : theme.palette.divider,
                    borderWidth: 1,
                    borderStyle: 'solid',
                    color: testPath === sample ? '#D4AF37' : 'inherit',
                  }}
                />
              ))}
            </Box>

            {/* Crawler Verification Matrix */}
            <Typography variant="caption" sx={{ fontFamily: mono, fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1 }}>
              ACTIVE CRAWLER VERIFICATION MATRIX:
            </Typography>

            <Stack spacing={1.2} sx={{ overflowY: 'auto', pr: 0.5, flex: 1, maxHeight: 380 }}>
              {botResults.map((b) => (
                <Box
                  key={b.id}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: isDark ? '#050508' : '#F8FAFC',
                    border: `1px solid ${b.allowed ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1.5,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 1.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: isDark ? '#161B22' : '#E2E8F0',
                        color: b.color,
                        fontFamily: mono,
                        fontWeight: 900,
                        fontSize: '0.9rem',
                      }}
                    >
                      {b.icon}
                    </Box>
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 800, fontFamily: mono }}>
                          {b.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          ({b.role})
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary', fontSize: '0.72rem' }}>
                        {b.reason}
                      </Typography>
                    </Box>
                  </Box>

                  <Chip
                    icon={b.allowed ? <CheckIcon sx={{ fontSize: '0.85rem !important' }} /> : <CloseIcon sx={{ fontSize: '0.85rem !important' }} />}
                    label={b.allowed ? 'ALLOWED' : 'BLOCKED'}
                    size="small"
                    sx={{
                      fontFamily: mono,
                      fontWeight: 800,
                      fontSize: '0.68rem',
                      bgcolor: b.allowed ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                      color: b.allowed ? '#10B981' : '#EF4444',
                      border: `1px solid ${b.allowed ? '#10B981' : '#EF4444'}`,
                    }}
                  />
                </Box>
              ))}
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* --------------------------------------------------------------------- */}
      {/* RFC 9309 COMPLIANCE AUDIT PANEL (live findings on every edit)         */}
      {/* --------------------------------------------------------------------- */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          borderRadius: 2.5,
          bgcolor: isDark ? '#08080C' : '#FFFFFF',
          border: `1px solid ${auditPass ? 'rgba(16,185,129,0.35)' : auditSummary.errors > 0 ? 'rgba(239,68,68,0.35)' : 'rgba(217,119,6,0.35)'}`,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: auditPass ? 'rgba(16,185,129,0.15)' : auditSummary.errors > 0 ? 'rgba(239,68,68,0.15)' : 'rgba(217,119,6,0.15)',
                color: auditPass ? '#10B981' : auditSummary.errors > 0 ? '#EF4444' : '#D97706',
              }}
            >
              {auditPass ? <FactCheckIcon sx={{ fontSize: 24 }} /> : (auditSummary.errors > 0 ? <ReportProblemIcon sx={{ fontSize: 24 }} /> : <WarningAmberIcon sx={{ fontSize: 24 }} />)}
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                RFC 9309 Compliance Audit
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Directive correctness independent of the path simulator — runs live on every keystroke.
              </Typography>
            </Box>
          </Box>

          <Stack direction="row" spacing={1} flexWrap="wrap">
            <Chip
              size="small"
              label={`${auditSummary.errors} Errors`}
              sx={{
                fontFamily: mono, fontWeight: 800, fontSize: '0.72rem',
                bgcolor: auditSummary.errors > 0 ? 'rgba(239,68,68,0.15)' : 'rgba(148,163,184,0.12)',
                color: auditSummary.errors > 0 ? '#EF4444' : '#94A3B8',
                border: '1px solid' + (auditSummary.errors > 0 ? ' #EF4444' : ' rgba(148,163,184,0.3)'),
              }}
            />
            <Chip
              size="small"
              label={`${auditSummary.warnings} Warnings`}
              sx={{
                fontFamily: mono, fontWeight: 800, fontSize: '0.72rem',
                bgcolor: auditSummary.warnings > 0 ? 'rgba(217,119,6,0.15)' : 'rgba(148,163,184,0.12)',
                color: auditSummary.warnings > 0 ? '#D97706' : '#94A3B8',
                border: '1px solid' + (auditSummary.warnings > 0 ? ' #D97706' : ' rgba(148,163,184,0.3)'),
              }}
            />
            <Chip
              size="small"
              label={`${auditSummary.infos} Info`}
              sx={{
                fontFamily: mono, fontWeight: 800, fontSize: '0.72rem',
                bgcolor: 'rgba(6,182,212,0.12)', color: '#06B6D4',
                border: '1px solid rgba(6,182,212,0.3)',
              }}
            />
            <Chip
              size="small"
              icon={auditPass ? <CheckIcon sx={{ fontSize: '0.85rem !important' }} /> : <CloseIcon sx={{ fontSize: '0.85rem !important' }} />}
              label={auditPass ? 'PASS' : 'ACTION REQUIRED'}
              sx={{
                fontFamily: mono, fontWeight: 900, fontSize: '0.72rem',
                bgcolor: auditPass ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                color: auditPass ? '#10B981' : '#EF4444',
                border: `1px solid ${auditPass ? '#10B981' : '#EF4444'}`,
              }}
            />
          </Stack>
        </Box>

        <Stack spacing={1.5}>
          {auditFindings.length === 0 ? (
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: 'rgba(16,185,129,0.06)',
                border: '1px dashed rgba(16,185,129,0.4)',
                display: 'flex',
                gap: 1.5,
                alignItems: 'center',
              }}
            >
              <GppGoodIcon sx={{ color: '#10B981', fontSize: 22 }} />
              <Typography variant="body2" sx={{ color: '#10B981', fontWeight: 700 }}>
                No compliance issues detected — directives are RFC 9309-clean.
              </Typography>
            </Box>
          ) : (
            auditFindings.map((f, idx) => {
              const meta = f.level === 'error'
                ? { icon: <ReportProblemIcon sx={{ fontSize: 18 }} />, color: '#EF4444', label: 'ERROR', bg: 'rgba(239,68,68,0.08)' }
                : f.level === 'warn'
                  ? { icon: <WarningAmberIcon sx={{ fontSize: 18 }} />, color: '#D97706', label: 'WARN', bg: 'rgba(217,119,6,0.07)' }
                  : { icon: <InfoIcon sx={{ fontSize: 18 }} />, color: '#06B6D4', label: 'INFO', bg: 'rgba(6,182,212,0.06)' };
              return (
                <Box
                  key={`${f.code}-${idx}`}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: meta.bg,
                    border: `1px solid ${meta.color}40`,
                    display: 'flex',
                    gap: 1.5,
                    alignItems: 'flex-start',
                  }}
                >
                  <Box sx={{ color: meta.color, mt: 0.2, flexShrink: 0 }}>{meta.icon}</Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="body2" sx={{ fontFamily: mono, fontWeight: 900, fontSize: '0.78rem', color: meta.color }}>
                        {meta.label}
                      </Typography>
                      <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary', fontSize: '0.7rem' }}>
                        {f.code}
                      </Typography>
                      {f.line != null && (
                        <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary', fontSize: '0.7rem' }}>
                          · line {f.line}
                        </Typography>
                      )}
                    </Box>
                    <Typography variant="body2" sx={{ color: 'text.primary', fontSize: '0.82rem', mt: 0.3 }}>
                      {f.message}
                    </Typography>
                  </Box>
                </Box>
              );
            })
          )}
        </Stack>
      </Paper>
    </Box>
  );
}

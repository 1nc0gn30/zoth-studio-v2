import React, { useState, useMemo, useEffect, useRef } from 'react';
import { parseNotesDeepLink, buildNotesDeepLink } from '../../utils/notesDeepLink';
import {
  extractHeadings,
  extractTasks,
  extractLinks,
  reviewNotes,
  diffLines,
  buildActionIntel,
  dueLabel,
  applyTriage,
  filterTriage,
  triageStats,
  buildHandoff,
  TRIAGE_STATUS,
  DUE_STATUS,
} from '../../utils/notesEngine';
import {
  Box,
  Typography,
  Paper,
  Chip,
  Button,
  Unstable_Grid2 as Grid,
  Stack,
  TextField,
  Tabs,
  Tab,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormControlLabel,
  Checkbox,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import DescriptionIcon from '@mui/icons-material/Description';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import RadarIcon from '@mui/icons-material/Radar';
import DifferenceIcon from '@mui/icons-material/Difference';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import DownloadIcon from '@mui/icons-material/Download';
import HandshakeIcon from '@mui/icons-material/Handshake';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import SovereignBand from '../sovereign/SovereignBand.jsx';
import { SovereignEyebrow } from '../sovereign/typography.jsx';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';

const DEFAULT_NOTES = `# Fleet Sync — 2026-11-28

## Decisions
- Ship #060 and #061 audits before noon; keep OBS live throughout.
- Defer the live :8094 restart until Neal explicitly approves.

## Action items
- [x] Rebuild showcase data and deploy to Netlify
- [ ] P0: Sync nexus-3d audit fix to /opt + chroot copies due: 2026-12-04 @neal
- [ ] P1: Draft #062 workstation plan due: 2026-12-07 @muse
- [ ] P2: Update notes-reviewer garden docs by 2026-12-12 @antigravity

## Links
- [Whiteboard audits](https://zoth-whiteboard-audits.netlify.app)
- [Studio route](/workstations/notes-reviewer)

\`\`\`bash
curl -s http://127.0.0.1:8799/health | jq .agy_health
\`\`\`
`;

const DEFAULT_REVISION = `# Fleet Sync — 2026-11-28 (revised)

## Decisions
- Ship #060, #061, and #062 audits before noon; keep OBS live throughout.
- Defer the live :8094 restart until Neal explicitly approves.

## Action items
- [x] Rebuild showcase data and deploy to Netlify
- [x] Sync nexus-3d audit fix to /opt and chroot copies due: 2026-12-04 @neal
- [ ] P1: Draft #062 workstation plan due: 2026-12-07 @muse

## Links
- [Whiteboard audits](https://zoth-whiteboard-audits.netlify.app)

\`\`\`bash
curl -s http://127.0.0.1:8799/health | jq .agy_health
\`\`\`
`;

export default function NotesReviewerGodModeTool() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [sourceMd, setSourceMd] = useState(DEFAULT_NOTES);
  const [revisionMd, setRevisionMd] = useState(DEFAULT_REVISION);
  const [leftTab, setLeftTab] = useState(0);
  const [rightTab, setRightTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // One-shot deep-link prefill (?left=&right=): validated dual-pane tabs.
  // Manual operator input wins after.
  const notesLinkConsumed = useRef(false);
  useEffect(() => {
    if (notesLinkConsumed.current) return;
    notesLinkConsumed.current = true;
    try {
      const link = parseNotesDeepLink(window.location.search);
      if (link.left !== 0) setLeftTab(link.left);
      if (link.right !== 0) setRightTab(link.right);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopyNotesLink = () => {
    try {
      const url = buildNotesDeepLink(
        window.location.origin,
        window.location.pathname,
        { left: leftTab, right: rightTab }
      );
      navigator.clipboard?.writeText(url);
    } catch {}
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const review = useMemo(() => reviewNotes(sourceMd), [sourceMd]);
  const diff = useMemo(() => diffLines(sourceMd, revisionMd), [sourceMd, revisionMd]);
  const added = diff.filter((r) => r.type === 'add').length;
  const removed = diff.filter((r) => r.type === 'del').length;
  const intel = useMemo(() => buildActionIntel(sourceMd, new Date()), [sourceMd]);
  const openIntel = intel.items.filter((it) => !it.done);
  const intelFlag = intel.stats.overdue > 0
    ? `⛨ ${intel.stats.overdue}`
    : intel.stats.dueToday > 0 ? `◈ ${intel.stats.dueToday}` : `${intel.stats.open}`;

  // Interactive triage state (v1.2.0): per-task decision + filter axes.
  const [triage, setTriage] = useState({});            // text -> TRIAGE_STATUS
  const [triageOwner, setTriageOwner] = useState('');  // '' = all
  const [triagePrio, setTriagePrio] = useState('');    // '' = all
  const [hideDropped, setHideDropped] = useState(true);
  const triaged = useMemo(() => applyTriage(intel.items, triage), [intel.items, triage]);
  const shown = useMemo(
    () => filterTriage(triaged, {
      owner: triageOwner || null,
      priority: triagePrio || null,
      exclude: hideDropped ? [TRIAGE_STATUS.DROP] : null,
    }),
    [triaged, triageOwner, triagePrio, hideDropped],
  );
  const tStats = useMemo(() => triageStats(triaged), [triaged]);
  const handoff = useMemo(() => buildHandoff(triaged, new Date()), [triaged]);
  const [triageCopied, setTriageCopied] = useState(false);
  const [triageResetSpun, setTriageResetSpun] = useState(false);

  const markTriage = (text, status) =>
    setTriage((prev) => ({ ...prev, [text]: prev[text] === status ? null : status }));
  const ownerOpts = useMemo(
    () => [...new Set(triaged.map((it) => it.owner).filter(Boolean))].sort(),
    [triaged],
  );
  const clearTriage = () => {
    setTriage({});
    setTriageOwner('');
    setTriagePrio('');
    setHideDropped(true);
    setTriageResetSpun(true);
    setTimeout(() => setTriageResetSpun(false), 600);
  };
  const copyHandoff = () => {
    navigator.clipboard?.writeText(handoff.markdown);
    setTriageCopied(true);
    setTimeout(() => setTriageCopied(false), 2000);
  };

  const exportBundle = useMemo(() => JSON.stringify(
    {
      generator: 'Notes Reviewer v1.1.0',
      synthesisScore: review.score,
      words: review.words,
      outline: review.headings,
      actionItems: review.tasks,
      links: review.links,
      checks: review.checks.map((c) => ({ id: c.id, label: c.label, pass: c.pass })),
      consensusDiff: { addedLines: added, removedLines: removed },
      actionIntel: {
        stats: intel.stats,
        items: intel.items.map((it) => ({
          text: it.text, done: it.done, priority: it.priority, owner: it.owner,
          deadline: { iso: it.deadline.iso, status: it.deadline.status },
        })),
      },
    },
    null,
    2,
  ), [review, added, removed]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(exportBundle);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([exportBundle], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'notes-review.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const cardSx = {
    p: 2.5, borderRadius: 2.5, height: '100%',
    border: `1px solid ${theme.palette.divider}`,
    bgcolor: isDark ? '#08080C' : '#FFFFFF',
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Paper
        elevation={0}
        sx={{
          p: 2.2, borderRadius: 2.5,
          bgcolor: isDark ? 'rgba(212,175,55,0.09)' : '#FEF9E7',
          border: `1.5px solid ${isDark ? 'rgba(212,175,55,0.4)' : '#F5E6AB'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Chip
            icon={<DescriptionIcon sx={{ color: '#08080B !important', fontSize: 16 }} />}
            label="✦ 100% FREE & OPEN ACCESS"
            size="small"
            sx={{ bgcolor: '#D4AF37', color: '#08080B', fontWeight: 900, fontFamily: mono }}
          />
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Markdown Knowledge Extraction, Synthesis Review & Consensus Diffs — 100% client-side, zero egress
          </Typography>
        </Box>
        <Chip
          icon={<FactCheckIcon sx={{ fontSize: '15px !important', color: '#10B981 !important' }} />}
          label={`Synthesis Score: ${review.score}/100`}
          size="small"
          sx={{ bgcolor: 'rgba(16,185,129,0.15)', color: '#34D399', fontFamily: mono, fontWeight: 800 }}
        />
      </Paper>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          variant="outlined"
          size="small"
          onClick={handleCopyNotesLink}
          startIcon={copiedLink ? <CheckIcon /> : <ContentCopyIcon />}
          aria-label="Copy shareable deep link to these editor and review tabs"
          sx={{ minHeight: 44, fontSize: '0.74rem', fontWeight: 700, textTransform: 'none' }}
        >
          {copiedLink ? 'Link Copied' : 'Copy Deep Link'}
        </Button>
      </Box>
      <SovereignEyebrow accent="#38BDF8" right="Observe">
        {'notes-reviewer'}
      </SovereignEyebrow>
      <SovereignBand
        seed={'notes-reviewer'}
        eyebrow={'Observe'}
        caption={'Notes Reviewer'}
        label={'Notes Reviewer — Zoth sovereign visualisation'}
      />

      <Grid container spacing={3}>
        <Grid xs={12} md={6}>
          <Paper sx={cardSx}>
            <Tabs value={leftTab} onChange={(_, v) => setLeftTab(v)} sx={{ mb: 2, minHeight: 36 }}>
              <Tab label="Source Notes (A)" sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label="Revision (B)" sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
            </Tabs>
            <TextField
              fullWidth
              multiline
              rows={16}
              value={leftTab === 0 ? sourceMd : revisionMd}
              onChange={(e) => (leftTab === 0 ? setSourceMd(e.target.value) : setRevisionMd(e.target.value))}
              inputProps={{ 'aria-label': leftTab === 0 ? 'Source markdown notes' : 'Revision markdown notes', spellCheck: false }}
              sx={{ '& .MuiInputBase-input': { fontFamily: mono, fontSize: '0.8rem', lineHeight: 1.6 } }}
            />
            <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary', display: 'block', mt: 1 }}>
              {review.words} words · {review.headings.length} headings · {review.tasks.length} action items · {review.links.length} links
            </Typography>
          </Paper>
        </Grid>

        <Grid xs={12} md={6}>
          <Paper sx={{ ...cardSx, display: 'flex', flexDirection: 'column' }}>
            <Tabs value={rightTab} onChange={(_, v) => setRightTab(v)} sx={{ mb: 2, minHeight: 36 }}>
              <Tab label={`Extract (${review.headings.length + review.tasks.length + review.links.length})`} sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label={`Review (${review.score})`} sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label={`Diff (+${added}/-${removed})`} sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label={`Intel ${intelFlag}`} sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label={`Triage · ${tStats.open} open`} sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
              <Tab label="JSON" sx={{ fontSize: '0.76rem', fontWeight: 800, minHeight: 36 }} />
            </Tabs>

            {rightTab === 0 && (
              <Stack spacing={1.5} sx={{ flexGrow: 1, maxHeight: 380, overflowY: 'auto', pr: 0.5 }}>
                <Typography variant="caption" sx={{ fontFamily: mono, fontWeight: 800, color: '#D4AF37' }}>OUTLINE</Typography>
                {review.headings.length === 0 && <Typography variant="body2">No headings found.</Typography>}
                {review.headings.map((h, idx) => (
                  <Typography key={idx} variant="body2" sx={{ pl: (h.level - 1) * 2, fontWeight: h.level <= 2 ? 800 : 400, fontSize: '0.84rem' }}>
                    {'#'.repeat(h.level)} {h.text}
                  </Typography>
                ))}
                <Typography variant="caption" sx={{ fontFamily: mono, fontWeight: 800, color: '#D4AF37', mt: 1 }}>ACTION ITEMS</Typography>
                {review.tasks.length === 0 && <Typography variant="body2">No check-box tasks found.</Typography>}
                {review.tasks.map((t, idx) => (
                  <Typography key={idx} variant="body2" sx={{ fontSize: '0.84rem' }}>
                    {t.done ? '✓' : '○'} {t.text}
                  </Typography>
                ))}
                <Typography variant="caption" sx={{ fontFamily: mono, fontWeight: 800, color: '#D4AF37', mt: 1 }}>LINKS</Typography>
                {review.links.length === 0 && <Typography variant="body2">No markdown links found.</Typography>}
                {review.links.map((l, idx) => (
                  <Typography key={idx} variant="body2" sx={{ fontSize: '0.84rem', wordBreak: 'break-all' }}>
                    {l.text} → {l.url}
                  </Typography>
                ))}
              </Stack>
            )}

            {rightTab === 1 && (
              <Stack spacing={1} sx={{ flexGrow: 1 }}>
                {review.checks.map((c) => (
                  <Chip
                    key={c.id}
                    label={`${c.pass ? '✓' : '⚠'} ${c.label}`}
                    size="small"
                    sx={{
                      justifyContent: 'flex-start', fontFamily: mono, fontSize: '0.7rem', fontWeight: 700,
                      bgcolor: c.pass ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.15)',
                      color: c.pass ? '#34D399' : '#FBBF24',
                    }}
                  />
                ))}
              </Stack>
            )}

            {rightTab === 2 && (
              <Box
                component="pre"
                sx={{
                  m: 0, p: 2, borderRadius: 2, flexGrow: 1, maxHeight: 380, overflowY: 'auto',
                  bgcolor: isDark ? '#050508' : '#F8FAFC', fontFamily: mono, fontSize: '0.74rem',
                  whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}
              >
                {diff.map((r, idx) => (
                  <Box
                    key={idx}
                    component="span"
                    sx={{
                      display: 'block',
                      color: r.type === 'add' ? '#34D399' : r.type === 'del' ? '#F87171' : 'text.secondary',
                      bgcolor: r.type === 'add' ? 'rgba(16,185,129,0.08)' : r.type === 'del' ? 'rgba(239,68,68,0.08)' : 'transparent',
                    }}
                  >
                    {r.type === 'add' ? '+ ' : r.type === 'del' ? '− ' : '  '}{r.text}
                  </Box>
                ))}
              </Box>
            )}

            {rightTab === 4 && (
              <Box sx={{ flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                {/* Triage controls */}
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5, alignItems: 'center' }}>
                  <FormControl size="small" sx={{ minWidth: 130 }}>
                    <InputLabel sx={{ fontFamily: mono }}>Owner</InputLabel>
                    <Select
                      value={triageOwner}
                      onChange={(e) => setTriageOwner(e.target.value)}
                      size="small"
                      label="Owner"
                      sx={{ fontFamily: mono, fontWeight: 700, fontSize: '0.74rem' }}
                      inputProps={{ 'aria-label': 'Filter triaged items by owner' }}
                    >
                      <MenuItem value="">All owners</MenuItem>
                      {ownerOpts.map((o) => <MenuItem key={o} value={o} sx={{ fontFamily: mono }}>@{o}</MenuItem>)}
                    </Select>
                  </FormControl>
                  <FormControl size="small" sx={{ minWidth: 110 }}>
                    <InputLabel sx={{ fontFamily: mono }}>Priority</InputLabel>
                    <Select
                      value={triagePrio}
                      onChange={(e) => setTriagePrio(e.target.value)}
                      size="small"
                      label="Priority"
                      sx={{ fontFamily: mono, fontWeight: 700, fontSize: '0.74rem' }}
                      inputProps={{ 'aria-label': 'Filter triaged items by priority' }}
                    >
                      <MenuItem value="">All priority</MenuItem>
                      {['P0', 'P1', 'P2'].map((p) => <MenuItem key={p} value={p} sx={{ fontFamily: mono }}>{p}</MenuItem>)}
                    </Select>
                  </FormControl>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={hideDropped}
                        size="small"
                        onChange={(e) => setHideDropped(e.target.checked)}
                        sx={{ color: '#D4AF37' }}
                      />
                    }
                    label="Hide dropped"
                    sx={{ fontFamily: mono, fontSize: '0.72rem' }}
                  />
                  <Button
                    size="small"
                    variant="text"
                    onClick={clearTriage}
                    startIcon={<RestartAltIcon sx={{ animation: triageResetSpun ? 'spin 0.5s linear' : 'none' }} />}
                    sx={{ color: '#D4AF37', fontFamily: mono, fontSize: '0.72rem', fontWeight: 800, ml: 'auto', textTransform: 'none' }}
                  >
                    Reset
                  </Button>
                  <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
                </Box>

                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, mb: 1.5 }}>
                  {[
                    { k: 'Open', v: tStats.open, c: '#34D399' },
                    { k: 'Deferred', v: tStats.defer, c: '#38BDF8' },
                    { k: 'Dropped', v: tStats.drop, c: '#6B7280' },
                    { k: 'Done', v: tStats.done, c: '#E5E7EB' },
                  ].map((s) => (
                    <Box key={s.k} sx={{ border: '1px solid rgba(255,255,255,0.12)', borderRadius: 2, p: 1, textAlign: 'center' }}>
                      <Typography variant="h6" sx={{ fontFamily: mono, fontWeight: 900, color: s.c, lineHeight: 1.2 }}>{s.v}</Typography>
                      <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary' }}>{s.k}</Typography>
                    </Box>
                  ))}
                </Box>

                {/* Triaged action items with per-item state buttons */}
                <Box sx={{ flexGrow: 1, overflowY: 'auto', pr: 0.5, maxHeight: 260 }}>
                  {shown.length === 0 && (
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                      No items match the current filters.
                    </Typography>
                  )}
                  {shown.map((it, idx) => {
                    const cur = triage[it.text] || (it.done ? TRIAGE_STATUS.DONE : TRIAGE_STATUS.OPEN);
                    return (
                      <Box
                        key={idx}
                        sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.6, borderBottom: '1px solid rgba(255,255,255,0.06)' }}
                      >
                        <Typography variant="body2" sx={{ fontSize: '0.76rem', fontWeight: 700, flex: '1 1 auto', fontFamily: mono }}>
                          {it.priority ? `${it.priority} · ` : ''}{it.text}
                        </Typography>
                        <Stack direction="row" spacing={0.5}>
                          {[
                            { s: TRIAGE_STATUS.OPEN, label: 'Keep', c: '#34D399' },
                            { s: TRIAGE_STATUS.DEFER, label: 'Defer', c: '#38BDF8' },
                            { s: TRIAGE_STATUS.DROP, label: 'Drop', c: '#6B7280' },
                            { s: TRIAGE_STATUS.DONE, label: 'Done', c: '#D4AF37' },
                          ].map((opt) => (
                            <Button
                              key={opt.s}
                              size="small"
                              variant={cur === opt.s ? 'contained' : 'outlined'}
                              onClick={() => markTriage(it.text, opt.s)}
                              sx={{
                                minWidth: 0, px: 1, py: 0.2, fontSize: '0.62rem', fontWeight: 800, fontFamily: mono, textTransform: 'none', lineHeight: 1.4,
                                backgroundColor: cur === opt.s ? (opt.c === '#D4AF37' ? '#D4AF37' : opt.c) : 'transparent',
                                color: cur === opt.s ? '#08080B' : opt.c,
                                borderColor: opt.c,
                              }}
                            >
                              {opt.label}
                            </Button>
                          ))}
                        </Stack>
                      </Box>
                    );
                  })}
                </Box>

                {/* Copyable handoff brief */}
                <Box sx={{ mt: 1.5, borderTop: '1px solid rgba(255,255,255,0.1)', pt: 1.25 }}>
                  <Stack direction="row" spacing={1.5} sx={{ mb: 1 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={triageCopied ? <CheckIcon /> : <HandshakeIcon />}
                      onClick={copyHandoff}
                      sx={{ bgcolor: '#D4AF37', color: '#08080B', fontWeight: 800, fontFamily: mono, fontSize: '0.72rem' }}
                    >
                      {triageCopied ? 'Handoff Copied!' : 'Copy Triage Handoff'}
                    </Button>
                  </Stack>
                  <Box
                    component="pre"
                    sx={{
                      m: 0, p: 1.5, borderRadius: 2, maxHeight: 200, overflowY: 'auto',
                      bgcolor: isDark ? '#050508' : '#F8FAFC', fontFamily: mono, fontSize: '0.7rem',
                      whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: isDark ? '#E5E7EB' : '#1F2937',
                    }}
                  >
                    {handoff.markdown}
                  </Box>
                </Box>
              </Box>
            )}

            {rightTab === 5 && (
              <Box
                component="pre"
                sx={{
                  m: 0, p: 2, borderRadius: 2, flexGrow: 1, maxHeight: 380, overflowY: 'auto',
                  bgcolor: '#050508', color: '#F5E6AB', fontFamily: mono, fontSize: '0.73rem',
                }}
              >
                {exportBundle}
              </Box>
            )}

            {rightTab === 3 && (
              <Box sx={{ flexGrow: 1, maxHeight: 380, overflowY: 'auto', pr: 0.5 }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 1, mb: 1.5 }}>
                  {[
                    { k: 'Open', v: intel.stats.open, c: '#E5E7EB' },
                    { k: 'Overdue', v: intel.stats.overdue, c: intel.stats.overdue > 0 ? '#F87171' : '#34D399' },
                    { k: 'Due Today', v: intel.stats.dueToday, c: intel.stats.dueToday > 0 ? '#FBBF24' : '#E5E7EB' },
                    { k: 'Scheduled', v: intel.stats.upcoming, c: '#38BDF8' },
                  ].map((s) => (
                    <Box key={s.k} sx={{ border: '1px solid rgba(255,255,255,0.12)', borderRadius: 2, p: 1, textAlign: 'center' }}>
                      <Typography variant="h6" sx={{ fontFamily: mono, fontWeight: 900, color: s.c, lineHeight: 1.2 }}>
                        {s.v}
                      </Typography>
                      <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary' }}>{s.k}</Typography>
                    </Box>
                  ))}
                </Box>
                <Typography variant="caption" sx={{ fontFamily: mono, fontWeight: 800, color: '#D4AF37' }}>DUE RADAR · RANKED (P0 → P2, open first)</Typography>
                {openIntel.length === 0 && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    No open action items. Parse `P0/P1/P2`, `due: 2026-12-05`, `@owner` from any `- [ ]` line to light this up.
                  </Typography>
                )}
                {openIntel.map((it, idx) => (
                  <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 0.5, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <Box
                      sx={{
                        width: 18, height: 18, borderRadius: '50%', flex: '0 0 auto',
                        bgcolor: it.deadline.status === DUE_STATUS.OVERDUE ? '#EF4444'
                          : it.deadline.status === DUE_STATUS.TODAY ? '#F59E0B'
                          : it.priority === 'P0' ? '#D4AF37'
                          : it.priority === 'P1' ? '#38BDF8'
                          : 'rgba(255,255,255,0.15)',
                      }}
                      aria-hidden="true"
                    />
                    <Typography variant="body2" sx={{ fontSize: '0.78rem', flex: '1 1 auto', fontFamily: mono }}>
                      {it.priority ? `${it.priority} · ` : ''}{it.text}
                    </Typography>
                    {it.owner && (
                      <Chip size="small" label={`@${it.owner}`} sx={{ fontFamily: mono, fontSize: '0.62rem', bgcolor: 'rgba(212,175,55,0.12)', color: '#D4AF37' }} />
                    )}
                    <Typography
                      variant="caption"
                      sx={{
                        fontFamily: mono, fontWeight: 800, textAlign: 'right', flex: '0 0 auto',
                        color: it.deadline.status === DUE_STATUS.OVERDUE ? '#F87171'
                          : it.deadline.status === DUE_STATUS.TODAY ? '#FBBF24'
                          : it.deadline.iso ? '#38BDF8' : 'text.secondary',
                      }}
                    >
                      {it.deadline.iso ? `${dueLabel(it.deadline.status)} ${it.deadline.iso.slice(5)}` : dueLabel(it.deadline.status)}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}

            <Stack direction="row" spacing={1.5} sx={{ mt: 2 }}>
              <Button
                fullWidth
                variant="contained"
                startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
                onClick={handleCopy}
                sx={{ bgcolor: '#D4AF37', color: '#08080B', fontWeight: 800, fontFamily: mono, fontSize: '0.75rem' }}
              >
                {copied ? 'Copied Review Bundle!' : 'Copy Review Bundle'}
              </Button>
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleDownload}
                sx={{ borderColor: '#D4AF37', color: '#D4AF37', fontWeight: 800, fontFamily: mono, fontSize: '0.75rem' }}
              >
                JSON
              </Button>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <DifferenceIcon sx={{ fontSize: 16, color: '#D4AF37' }} />
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          Paste fleet notes on the left — outline, action items, links, a 7-point synthesis review, and an A↔B consensus diff appear live. Nothing leaves your browser.
        </Typography>
      </Box>
    </Box>
  );
}

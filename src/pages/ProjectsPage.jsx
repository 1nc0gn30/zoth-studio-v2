import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  TextField,
  Unstable_Grid2 as Grid,
  Chip,
  Divider,
  IconButton,
  Alert,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadIcon from '@mui/icons-material/Download';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import ComputerIcon from '@mui/icons-material/Computer';

import { HeroReveal, HeroItem, GlowLine } from '../components/MotionReveal';
import { SovereignCard, downloadJson, useCopy } from '../components/sovereign';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const display = '"Celtic Garamond", Georgia, "Times New Roman", serif';
const STORAGE_KEY = 'zoth-projects-v1';

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function relativeLuminance({ r, g, b }) {
  const toLinear = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return 1;
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function defaultProjects() {
  return [
    {
      id: 'my-app',
      name: 'My App',
      shortName: 'MyApp',
      description: 'Local-first web app started inside Zoth.',
      themeColor: '#D4AF37',
      backgroundColor: '#08080B',
      notes: '1. Verify theme contrast.\n2. Export manifest.json.\n3. Continue locally when ready.',
      updatedAt: new Date().toISOString(),
    },
  ];
}

function loadProjects() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProjects();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return defaultProjects();
    return parsed;
  } catch {
    return defaultProjects();
  }
}

export default function ProjectsPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const fileInputRef = useRef(null);
  const { copied, copy } = useCopy(1800);

  const [projects, setProjects] = useState(loadProjects);
  const [activeId, setActiveId] = useState(() => loadProjects()[0]?.id || 'my-app');
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      /* ignore storage quota */
    }
  }, [projects]);

  const active = projects.find((p) => p.id === activeId) || projects[0];
  const onDarkRatio = contrastRatio(active.themeColor, active.backgroundColor);
  const onWhiteRatio = contrastRatio(active.themeColor, '#FFFFFF');
  const bgVsWhite = contrastRatio(active.backgroundColor, '#FFFFFF');
  const bestTextColor = onDarkRatio >= onWhiteRatio ? active.backgroundColor : '#FFFFFF';

  const manifestPayload = {
    name: active.name || 'My App',
    short_name: active.shortName || active.name || 'MyApp',
    description: active.description || '',
    start_url: '/',
    display: 'standalone',
    theme_color: active.themeColor,
    background_color: active.backgroundColor,
    icons: [
      { src: '/brand/zoth-icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/zoth-icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };

  const gold = isDark ? '#D4AF37' : '#7A5808';
  const goldLine = isDark ? '#D4AF37' : '#B8860B';
  const primaryText = isDark ? '#F5F1E6' : '#101828';
  const secondaryText = isDark ? '#A3AAB8' : '#475467';
  const borderCol = isDark ? 'rgba(245, 241, 230, 0.12)' : 'rgba(16, 24, 40, 0.12)';
  const panelBg = isDark ? '#0D0F16' : '#FFFFFF';
  const codeBg = isDark ? '#07090E' : '#F3EFE6';

  const updateActive = (patch) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === active.id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p,
      ),
    );
  };

  const handleCreate = () => {
    const id = `project-${Date.now().toString(36)}`;
    const next = {
      id,
      name: `Project ${projects.length + 1}`,
      shortName: `Proj${projects.length + 1}`,
      description: 'New workspace project created in Zoth.',
      themeColor: '#34D399',
      backgroundColor: '#08080B',
      notes: '',
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [next, ...prev]);
    setActiveId(id);
    setNotice({ severity: 'success', text: `Created "${next.name}" in browser storage.` });
  };

  const handleDelete = (id) => {
    if (projects.length <= 1) {
      setNotice({ severity: 'info', text: 'Keep at least one active project.' });
      return;
    }
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (activeId === id) setActiveId(remaining[0].id);
    setNotice({ severity: 'info', text: 'Project removed from this browser.' });
  };

  const handleExportBundle = () => {
    const bundle = {
      format: 'zoth-project-bundle',
      version: 1,
      exportedAt: new Date().toISOString(),
      privacy: 'Sanitized export — zero credentials, tokens, or machine-specific paths.',
      project: {
        id: active.id,
        name: active.name,
        shortName: active.shortName,
        description: active.description,
        themeColor: active.themeColor,
        backgroundColor: active.backgroundColor,
        notes: active.notes,
      },
      artifacts: {
        'manifest.json': manifestPayload,
      },
    };
    downloadJson(bundle, `${active.id || 'zoth-project'}.zoth-project.json`);
    setNotice({ severity: 'success', text: `Exported portable bundle for "${active.name}".` });
  };

  const handleImportBundle = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const src = parsed.project || parsed;
        if (!src.name || !hexToRgb(src.themeColor || '#D4AF37')) {
          throw new Error('Invalid project bundle');
        }
        const imported = {
          id: `${String(src.id || 'imported').replace(/[^a-zA-Z0-9_-]/g, '')}-${Date.now().toString(36)}`,
          name: String(src.name).slice(0, 80),
          shortName: String(src.shortName || src.name).slice(0, 24),
          description: String(src.description || '').slice(0, 240),
          themeColor: hexToRgb(src.themeColor) ? src.themeColor : '#D4AF37',
          backgroundColor: hexToRgb(src.backgroundColor) ? src.backgroundColor : '#08080B',
          notes: String(src.notes || '').slice(0, 4000),
          updatedAt: new Date().toISOString(),
        };
        setProjects((prev) => [imported, ...prev]);
        setActiveId(imported.id);
        setNotice({ severity: 'success', text: `Imported "${imported.name}" into Zoth.` });
      } catch {
        setNotice({ severity: 'error', text: 'Could not read that file. Select a valid .zoth-project.json bundle.' });
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <Box sx={{ pb: 8 }}>
      <Container maxWidth="lg" sx={{ pt: { xs: 4.5, md: 6.5 } }}>
        <HeroReveal>
          <GlowLine
            height={2}
            color={goldLine}
            glowColor={isDark ? 'rgba(212,175,55,0.35)' : 'rgba(184,134,11,0.22)'}
          />
          <HeroItem>
            <Typography
              sx={{
                mt: 2.5,
                mb: 1.25,
                fontFamily: mono,
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: gold,
                textTransform: 'uppercase',
              }}
            >
              Zoth · Projects Workspace
            </Typography>
          </HeroItem>
          <HeroItem>
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', md: 'flex-end' },
                flexDirection: { xs: 'column', md: 'row' },
                gap: 2,
                mb: 3,
              }}
            >
              <Box>
                <Typography
                  variant="h1"
                  sx={{
                    fontFamily: display,
                    fontWeight: 400,
                    fontSize: { xs: '2.1rem', md: '3.1rem' },
                    lineHeight: 1.06,
                    color: primaryText,
                    mb: 1,
                  }}
                >
                  One project.{' '}
                  <Box component="span" sx={{ color: gold }}>
                    Every tool connected.
                  </Box>
                </Typography>
                <Typography sx={{ color: secondaryText, maxWidth: 620, lineHeight: 1.65 }}>
                  Work stays in this browser with no sign-up required. Check contrast, generate a web app manifest, and export a clean bundle to continue locally or on a temporary USB session.
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBundle}
                  style={{ display: 'none' }}
                />
                <Button
                  variant="outlined"
                  startIcon={<UploadFileIcon />}
                  onClick={() => fileInputRef.current?.click()}
                  sx={{
                    minHeight: 44,
                    textTransform: 'none',
                    fontWeight: 700,
                    color: primaryText,
                    borderColor: borderCol,
                    '&:hover': { borderColor: gold },
                  }}
                >
                  Import Bundle
                </Button>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={handleCreate}
                  sx={{
                    minHeight: 44,
                    textTransform: 'none',
                    fontWeight: 700,
                    bgcolor: isDark ? '#D4AF37' : '#101828',
                    color: isDark ? '#08080B' : '#FFFFFF',
                    '&:hover': { bgcolor: isDark ? '#E5C158' : '#1E293B' },
                  }}
                >
                  New Project
                </Button>
              </Box>
            </Box>
          </HeroItem>
        </HeroReveal>

        {notice && (
          <Alert
            severity={notice.severity}
            onClose={() => setNotice(null)}
            sx={{ mb: 3, borderRadius: 2 }}
          >
            {notice.text}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Left rail: project list */}
          <Grid xs={12} md={4}>
            <SovereignCard sx={{ p: 2.25, bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5 }}>
              <Typography
                sx={{
                  fontFamily: mono,
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  letterSpacing: '0.16em',
                  color: gold,
                  mb: 1.5,
                  textTransform: 'uppercase',
                }}
              >
                Saved in This Browser ({projects.length})
              </Typography>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {projects.map((p) => {
                  const selected = p.id === active.id;
                  return (
                    <Box
                      key={p.id}
                      onClick={() => setActiveId(p.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveId(p.id);
                        }
                      }}
                      sx={{
                        p: 1.5,
                        borderRadius: 1.5,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.25,
                        border: `1px solid ${selected ? gold : borderCol}`,
                        bgcolor: selected
                          ? isDark
                            ? 'rgba(212,175,55,0.1)'
                            : 'rgba(184,134,11,0.08)'
                          : 'transparent',
                        '&:hover': { borderColor: gold },
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
                        <Box
                          sx={{
                            width: 18,
                            height: 18,
                            borderRadius: 0.75,
                            bgcolor: p.themeColor,
                            border: `1px solid ${borderCol}`,
                            flexShrink: 0,
                          }}
                        />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography
                            sx={{
                              fontWeight: 700,
                              fontSize: '0.9rem',
                              color: primaryText,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {p.name}
                          </Typography>
                          <Typography sx={{ fontFamily: mono, fontSize: '0.66rem', color: secondaryText }}>
                            {p.themeColor.toUpperCase()} · Runs here
                          </Typography>
                        </Box>
                      </Box>
                      <IconButton
                        size="small"
                        aria-label={`Delete ${p.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(p.id);
                        }}
                        sx={{ color: secondaryText, '&:hover': { color: '#EF4444' } }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  );
                })}
              </Box>

              <Divider sx={{ my: 2, borderColor: borderCol }} />

              <Typography sx={{ fontSize: '0.78rem', color: secondaryText, lineHeight: 1.55, mb: 1.5 }}>
                Bundles contain only project settings, notes, and your generated manifest. No credentials, memory logs, or local paths are included.
              </Typography>

              <Button
                fullWidth
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleExportBundle}
                sx={{
                  minHeight: 44,
                  textTransform: 'none',
                  fontWeight: 700,
                  color: gold,
                  borderColor: borderCol,
                  '&:hover': { borderColor: gold },
                }}
              >
                Export .zoth-project.json
              </Button>
            </SovereignCard>
          </Grid>

          {/* Main editor + live handoff */}
          <Grid xs={12} md={8}>
            <SovereignCard sx={{ p: { xs: 2.25, md: 3 }, bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5, mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                <Typography sx={{ fontFamily: mono, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.16em', color: gold, textTransform: 'uppercase' }}>
                  Active Project · Theme &amp; Contrast
                </Typography>
                <Chip
                  size="small"
                  label="Runs here · Browser local"
                  sx={{ fontFamily: mono, fontSize: '0.66rem', fontWeight: 700, color: isDark ? '#34D399' : '#047857', border: `1px solid ${borderCol}` }}
                />
              </Box>

              <Grid container spacing={2} sx={{ mb: 2.5 }}>
                <Grid xs={12} sm={7}>
                  <TextField
                    fullWidth
                    label="Project Name"
                    size="small"
                    value={active.name}
                    onChange={(e) => updateActive({ name: e.target.value })}
                  />
                </Grid>
                <Grid xs={12} sm={5}>
                  <TextField
                    fullWidth
                    label="Short Name"
                    size="small"
                    value={active.shortName}
                    onChange={(e) => updateActive({ shortName: e.target.value })}
                  />
                </Grid>
                <Grid xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    size="small"
                    value={active.description}
                    onChange={(e) => updateActive({ description: e.target.value })}
                  />
                </Grid>
                <Grid xs={12} sm={6}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Box
                      component="input"
                      type="color"
                      aria-label="Pick theme color"
                      value={hexToRgb(active.themeColor) ? active.themeColor : '#D4AF37'}
                      onChange={(e) => updateActive({ themeColor: e.target.value.toUpperCase() })}
                      sx={{
                        width: 44,
                        height: 40,
                        border: `1px solid ${borderCol}`,
                        borderRadius: 1,
                        bgcolor: 'transparent',
                        cursor: 'pointer',
                        p: 0.25,
                      }}
                    />
                    <TextField
                      fullWidth
                      label="Theme Color"
                      size="small"
                      value={active.themeColor}
                      onChange={(e) => updateActive({ themeColor: e.target.value })}
                      inputProps={{ style: { fontFamily: mono } }}
                    />
                  </Box>
                </Grid>
                <Grid xs={12} sm={6}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Box
                      component="input"
                      type="color"
                      aria-label="Pick background color"
                      value={hexToRgb(active.backgroundColor) ? active.backgroundColor : '#08080B'}
                      onChange={(e) => updateActive({ backgroundColor: e.target.value.toUpperCase() })}
                      sx={{
                        width: 44,
                        height: 40,
                        border: `1px solid ${borderCol}`,
                        borderRadius: 1,
                        bgcolor: 'transparent',
                        cursor: 'pointer',
                        p: 0.25,
                      }}
                    />
                    <TextField
                      fullWidth
                      label="Background Color"
                      size="small"
                      value={active.backgroundColor}
                      onChange={(e) => updateActive({ backgroundColor: e.target.value })}
                      inputProps={{ style: { fontFamily: mono } }}
                    />
                  </Box>
                </Grid>
              </Grid>

              {/* Live preview & WCAG ratio */}
              <Box
                sx={{
                  p: 2.25,
                  borderRadius: 2,
                  bgcolor: active.themeColor,
                  color: bestTextColor,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 2,
                  border: `1px solid ${borderCol}`,
                  mb: 2.5,
                }}
              >
                <Box>
                  <Typography sx={{ fontFamily: display, fontSize: '1.35rem', lineHeight: 1.1 }}>
                    {active.name || 'My App'}
                  </Typography>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', opacity: 0.88 }}>
                    theme_color: {active.themeColor} · bg: {active.backgroundColor}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    size="small"
                    label={`vs BG ${onDarkRatio.toFixed(2)}:1 ${onDarkRatio >= 4.5 ? 'AA' : 'LOW'}`}
                    sx={{ fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, bgcolor: 'rgba(0,0,0,0.65)', color: '#FFFFFF' }}
                  />
                  <Chip
                    size="small"
                    label={`vs #FFF ${onWhiteRatio.toFixed(2)}:1 ${onWhiteRatio >= 4.5 ? 'AA' : 'LOW'}`}
                    sx={{ fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, bgcolor: 'rgba(0,0,0,0.65)', color: '#FFFFFF' }}
                  />
                  <Chip
                    size="small"
                    label={`BG/#FFF ${bgVsWhite.toFixed(1)}:1`}
                    sx={{ fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, bgcolor: 'rgba(0,0,0,0.65)', color: '#FFFFFF' }}
                  />
                </Box>
              </Box>

              {/* Live generated manifest.json */}
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.14em', color: primaryText, textTransform: 'uppercase' }}>
                    manifest.json (Synced to Project)
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
                      onClick={() => copy(JSON.stringify(manifestPayload, null, 2))}
                      sx={{ minHeight: 36, textTransform: 'none', fontFamily: mono, fontSize: '0.72rem', color: primaryText, borderColor: borderCol }}
                    >
                      {copied ? 'Copied' : 'Copy JSON'}
                    </Button>
                    <Button
                      size="small"
                      variant="contained"
                      startIcon={<DownloadIcon />}
                      onClick={() => downloadJson(manifestPayload, 'manifest.json')}
                      sx={{
                        minHeight: 36,
                        textTransform: 'none',
                        fontFamily: mono,
                        fontSize: '0.72rem',
                        bgcolor: isDark ? '#D4AF37' : '#101828',
                        color: isDark ? '#08080B' : '#FFFFFF',
                      }}
                    >
                      Download manifest.json
                    </Button>
                  </Box>
                </Box>
                <Box
                  component="pre"
                  sx={{
                    m: 0,
                    p: 2,
                    borderRadius: 1.5,
                    bgcolor: codeBg,
                    border: `1px solid ${borderCol}`,
                    fontFamily: mono,
                    fontSize: '0.76rem',
                    lineHeight: 1.55,
                    color: primaryText,
                    overflowX: 'auto',
                  }}
                >
                  {JSON.stringify(manifestPayload, null, 2)}
                </Box>
              </Box>

              <TextField
                fullWidth
                multiline
                minRows={3}
                label="Project Notes"
                size="small"
                value={active.notes}
                onChange={(e) => updateActive({ notes: e.target.value })}
              />
            </SovereignCard>

            {/* Cross-tool handoff strip */}
            <Grid container spacing={2}>
              <Grid xs={12} sm={4}>
                <SovereignCard sx={{ p: 2, height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2 }}>
                  <Chip size="small" label="Runs here" sx={{ mb: 1, fontFamily: mono, fontSize: '0.64rem', fontWeight: 700, color: isDark ? '#34D399' : '#047857' }} />
                  <Typography sx={{ fontWeight: 700, color: primaryText, mb: 0.5 }}>Contrast Guard</Typography>
                  <Typography sx={{ fontSize: '0.82rem', color: secondaryText, mb: 1.5 }}>
                    Open full APCA, WCAG AAA, and colorblindness simulation.
                  </Typography>
                  <Button component={RouterLink} to="/tools/wcag-contrast-guard" size="small" endIcon={<ArrowForwardIcon />} sx={{ textTransform: 'none', color: gold, p: 0 }}>
                    Open tool
                  </Button>
                </SovereignCard>
              </Grid>
              <Grid xs={12} sm={4}>
                <SovereignCard sx={{ p: 2, height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2 }}>
                  <Chip size="small" label="Runs here" sx={{ mb: 1, fontFamily: mono, fontSize: '0.64rem', fontWeight: 700, color: isDark ? '#34D399' : '#047857' }} />
                  <Typography sx={{ fontWeight: 700, color: primaryText, mb: 0.5 }}>Manifest Builder</Typography>
                  <Typography sx={{ fontSize: '0.82rem', color: secondaryText, mb: 1.5 }}>
                    Compile service workers, icons, and offline cache rules.
                  </Typography>
                  <Button component={RouterLink} to="/tools/pwa-manifest-builder" size="small" endIcon={<ArrowForwardIcon />} sx={{ textTransform: 'none', color: gold, p: 0 }}>
                    Open tool
                  </Button>
                </SovereignCard>
              </Grid>
              <Grid xs={12} sm={4}>
                <SovereignCard sx={{ p: 2, height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2 }}>
                  <Chip size="small" icon={<ComputerIcon sx={{ fontSize: '0.8rem !important' }} />} label="Local install" sx={{ mb: 1, fontFamily: mono, fontSize: '0.64rem', fontWeight: 700, color: gold }} />
                  <Typography sx={{ fontWeight: 700, color: primaryText, mb: 0.5 }}>Continue Locally</Typography>
                  <Typography sx={{ fontSize: '0.82rem', color: secondaryText, mb: 1.5 }}>
                    Export your bundle and open Zoth on your own computer.
                  </Typography>
                  <Button component={RouterLink} to="/get" size="small" endIcon={<ArrowForwardIcon />} sx={{ textTransform: 'none', color: gold, p: 0 }}>
                    Get Zoth
                  </Button>
                </SovereignCard>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

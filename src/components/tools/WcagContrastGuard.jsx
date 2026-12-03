import React, { useState, useMemo, useEffect } from 'react';
import { isLocalRuntime } from '../../utils/sovereignRuntime';
import {
  Box,
  Paper,
  Typography,
  Chip,
  Button,
  Stack,
  TextField,
  Unstable_Grid2 as Grid,
  LinearProgress,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import PaletteIcon from '@mui/icons-material/Palette';
import SovereignBand from '../sovereign/SovereignBand.jsx';
import { SovereignEyebrow, titleBaseSx } from '../sovereign/typography.jsx';
import {
  hexToRgb,
  relLum,
  calcRatio,
  calcApca,
  classifyPair,
  autoFixColor,
  buildRamp,
  parsePalette,
  auditPalette,
  MIN_RATIOS,
} from '../../utils/wcagContrastEngine';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const display = '"Celtic Garamond", Georgia, "Times New Roman", serif';

export default function WcagContrastGuard() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const [fgColor, setFgColor] = useState('#38BDF8');
  const [bgColor, setBgColor] = useState('#090A0F');
  const [copiedKey, setCopiedKey] = useState(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [paletteSource, setPaletteSource] = useState(
    '#FFFFFF\n#F8FAFC\n#C7D2FE\n#94A3B8\n#64748B\n#475569\n#334155\n#1E293B\n#0F172A\n#38BDF8\n#34D399\n#FFB020\n#EF4444'
  );
  const [paletteTarget, setPaletteTarget] = useState('AA-N');

  const parsedPalette = useMemo(() => parsePalette(paletteSource), [paletteSource]);
  const paletteAudit = useMemo(
    () => auditPalette(parsedPalette, bgColor, paletteTarget),
    [parsedPalette, bgColor, paletteTarget],
  );

  const fgRgb = useMemo(() => hexToRgb(fgColor), [fgColor]);
  const bgRgb = useMemo(() => hexToRgb(bgColor), [bgColor]);
  const ratio = useMemo(() => calcRatio(fgRgb, bgRgb), [fgRgb, bgRgb]);
  const apcaLc = useMemo(() => calcApca(fgRgb, bgRgb), [fgRgb, bgRgb]);
  const classification = useMemo(() => classifyPair(fgRgb, bgRgb), [fgRgb, bgRgb]);
  const ramp = useMemo(() => buildRamp(fgRgb, bgRgb, 6), [fgRgb, bgRgb]);

  // Hue-preserving nearest passing color at AA normal (the fresh, high-utility behavior)
  const autoFix = useMemo(() => {
    if (ratio >= 4.5) return null;
    return autoFixColor(fgRgb, bgRgb, 4.5);
  }, [fgRgb, bgRgb, ratio]);

  const passesAaNormal = ratio >= 4.5;
  const passesAaaNormal = ratio >= 7.0;
  const passesAaLarge = ratio >= 3.0;

  const handleCopy = (text, key) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard?.writeText(text)?.catch?.(() => {});
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleSwap = () => {
    const tmp = fgColor;
    setFgColor(bgColor);
    setBgColor(tmp);
  };

  // Apply the hue-preserving auto-fix (nearest passing color) instead of snapping to pure black/white
  const handleRemediate = () => {
    if (autoFix) {
      setFgColor(autoFix.hex);
    } else if (!passesAaNormal) {
      const lBg = relLum(bgRgb.r, bgRgb.g, bgRgb.b);
      if (lBg < 0.5) setFgColor('#FFFFFF');
      else setFgColor('#090A0F');
    }
  };

  const jsonTelemetry = useMemo(() => {
    return {
      foreground: fgColor,
      background: bgColor,
      wcag_ratio: parseFloat(ratio.toFixed(2)),
      passes_aa_normal: passesAaNormal,
      passes_aaa_normal: passesAaaNormal,
      passes_aa_large: passesAaLarge,
      apca_lc: apcaLc,
      best_level: classification.best,
      auto_fix_hex: autoFix ? autoFix.hex : null,
      auto_fix_ratio: autoFix ? parseFloat(autoFix.ratio.toFixed(2)) : null,
      engine: 'WCAG 2.2 SC 1.4.3 & APCA 0.98G (+ pure engine v1.1.0)',
    };
  }, [fgColor, bgColor, ratio, passesAaNormal, passesAaaNormal, passesAaLarge, apcaLc, classification.best, autoFix]);

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, md: 3.5 },
        mb: 4,
        borderRadius: 3,
        bgcolor: isDark ? 'rgba(12,10,16,0.94)' : '#FFFFFF',
        border: `1px solid ${isDark ? 'rgba(56,189,248,0.35)' : 'rgba(2,132,199,0.28)'}`,
        boxShadow: isDark ? '0 24px 60px rgba(0,0,0,0.65)' : '0 12px 32px rgba(15,23,42,0.06)',
      }}
    >
      {/* Header & Actions */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'flex-start', md: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75 }}>
            <Chip
              icon={<VisibilityIcon sx={{ fontSize: '0.95rem !important', color: '#38BDF8 !important' }} />}
              label="WCAG & APCA CONTRAST GUARD · SOVEREIGN A11Y ENGINE"
              size="small"
              sx={{
                fontFamily: mono,
                fontWeight: 800,
                fontSize: '0.68rem',
                bgcolor: 'rgba(56,189,248,0.14)',
                color: '#38BDF8',
                border: '1px solid rgba(56,189,248,0.35)',
              }}
            />
            <Chip
              icon={
                passesAaNormal ? (
                  <CheckCircleIcon sx={{ fontSize: '0.95rem !important', color: '#34D399 !important' }} />
                ) : (
                  <CancelIcon sx={{ fontSize: '0.95rem !important', color: '#EF4444 !important' }} />
                )
              }
              label={passesAaaNormal ? 'WCAG AAA PASS' : passesAaNormal ? 'WCAG AA PASS' : 'WCAG AA FAIL'}
              size="small"
              sx={{
                fontFamily: mono,
                fontWeight: 800,
                fontSize: '0.68rem',
                bgcolor: passesAaNormal ? 'rgba(52,211,153,0.14)' : 'rgba(239,68,68,0.14)',
                color: passesAaNormal ? '#34D399' : '#EF4444',
              }}
            />
          </Stack>
          <Typography variant="h5" sx={{ ...titleBaseSx, fontFamily: display, fontWeight: 400 }}>
            Universal Contrast & <span style={{ color: '#38BDF8' }}>Perceptual Accessibility</span> Studio
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <Button
            size="small"
            variant="contained"
            href="https://buy.stripe.com/3cIfZg27PdKo2D64Ocfw40X"
            target="_blank"
            rel="noreferrer"
            sx={{
              bgcolor: '#D4AF37',
              color: '#000',
              fontWeight: 800,
              fontSize: '0.72rem',
              fontFamily: mono,
              '&:hover': { bgcolor: '#B8860B' }
            }}
          >
            ☕ Buy Us a Coffee
          </Button>
          <Button
            size="small"
            variant="outlined"
            onClick={() => handleCopy('GG2eQbVh8ut1BK6j1A2tz7pSySdLpD38BgyEhGcxdXoK', 'solTip')}
            sx={{
              borderColor: '#38BDF8',
              color: '#38BDF8',
              fontWeight: 700,
              fontSize: '0.72rem',
              fontFamily: mono
            }}
          >
            {copiedKey === 'solTip' ? 'COPIED SOL!' : '◎ TIP SOL'}
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<ContentCopyIcon />}
            onClick={() => handleCopy(JSON.stringify(jsonTelemetry, null, 2), 'wcagJson')}
            sx={{ fontFamily: mono, fontSize: '0.72rem', color: '#38BDF8', borderColor: 'rgba(56,189,248,0.4)' }}
          >
            {copiedKey === 'wcagJson' ? 'COPIED JSON' : 'Export JSON'}
          </Button>
          {isLocalRuntime() && (
          <Button
            size="small"
            variant="contained"
            component="a"
            href="http://127.0.0.1:8150"
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
            sx={{ fontFamily: mono, fontSize: '0.72rem', bgcolor: '#38BDF8', color: '#000', fontWeight: 800 }}
          >
            Launch Standalone (:8150)
          </Button>
          )}
        </Stack>
      </Stack>

      <SovereignEyebrow accent="#38BDF8" right="Accessibility & Visual Systems">
        {"wcag-contrast-guard"}
      </SovereignEyebrow>

      {/* Interactive Quick Contrast Workbench */}
      <Grid container spacing={2.5} sx={{ mt: 1, mb: 3 }}>
        <Grid xs={12} md={4}>
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Typography sx={{ fontFamily: mono, fontSize: '0.78rem', fontWeight: 800, color: '#38BDF8' }}>
              COLOR PAIR INPUTS
            </Typography>

            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 1,
                  bgcolor: fgColor,
                  border: '1px solid rgba(255,255,255,0.2)',
                  flexShrink: 0,
                }}
              />
              <TextField
                size="small"
                label="Foreground (Text)"
                value={fgColor}
                onChange={(e) => setFgColor(e.target.value)}
                inputProps={{ style: { fontFamily: mono, fontSize: '0.85rem' } }}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 1,
                  bgcolor: bgColor,
                  border: '1px solid rgba(255,255,255,0.2)',
                  flexShrink: 0,
                }}
              />
              <TextField
                size="small"
                label="Background"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                inputProps={{ style: { fontFamily: mono, fontSize: '0.85rem' } }}
                fullWidth
              />
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<SwapHorizIcon />}
                onClick={handleSwap}
                sx={{ fontFamily: mono, fontSize: '0.72rem', flex: 1 }}
              >
                Swap
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<AutoFixHighIcon />}
                onClick={handleRemediate}
                sx={{ fontFamily: mono, fontSize: '0.72rem', flex: 1, borderColor: '#34D399', color: '#34D399' }}
              >
                Auto-Fix
              </Button>
            </Stack>
          </Box>
        </Grid>

        <Grid xs={12} md={4}>
          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              height: '100%',
              justifyContent: 'center',
            }}
          >
            <Typography sx={{ fontFamily: mono, fontSize: '0.78rem', fontWeight: 800, color: '#38BDF8' }}>
              WCAG 2.2 RATIO & APCA SCORE
            </Typography>
            <Typography sx={{ fontFamily: mono, fontSize: '2.5rem', fontWeight: 800, lineHeight: 1 }}>
              {ratio.toFixed(2)} : 1
            </Typography>

            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip
                label={`Normal AA: ${passesAaNormal ? 'PASS (≥4.5)' : 'FAIL'}`}
                size="small"
                sx={{
                  fontFamily: mono,
                  fontWeight: 800,
                  fontSize: '0.65rem',
                  color: passesAaNormal ? '#34D399' : '#EF4444',
                  bgcolor: passesAaNormal ? 'rgba(52,211,153,0.1)' : 'rgba(239,68,68,0.1)',
                }}
              />
              <Chip
                label={`Large AA: ${passesAaLarge ? 'PASS (≥3.0)' : 'FAIL'}`}
                size="small"
                sx={{
                  fontFamily: mono,
                  fontWeight: 800,
                  fontSize: '0.65rem',
                  color: passesAaLarge ? '#34D399' : '#EF4444',
                  bgcolor: passesAaLarge ? 'rgba(52,211,153,0.1)' : 'rgba(239,68,68,0.1)',
                }}
              />
              <Chip
                label={`APCA: Lc ${apcaLc}`}
                size="small"
                sx={{
                  fontFamily: mono,
                  fontWeight: 800,
                  fontSize: '0.65rem',
                  color: '#38BDF8',
                  bgcolor: 'rgba(56,189,248,0.1)',
                }}
              />
            </Stack>
          </Box>
        </Grid>

        <Grid xs={12} md={4}>
          <Box
            sx={{
              p: 2.5,
              borderRadius: 2,
              bgcolor: bgColor,
              color: fgColor,
              border: '1px solid rgba(255,255,255,0.15)',
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              height: '100%',
              justifyContent: 'center',
            }}
          >
            <Typography sx={{ fontWeight: 700, fontSize: '1.2rem', lineHeight: 1.2 }}>
              The quick brown fox
            </Typography>
            <Typography sx={{ fontSize: '0.82rem', lineHeight: 1.5, opacity: 0.9 }}>
              Accessible typography guarantees mathematical clarity across mobile displays and high-contrast ambient modes.
            </Typography>
          </Box>
        </Grid>
      </Grid>

      {/* Accessible Ramp · Hue-Preserving Auto-Fix · Pair Classification */}
      <Box
        sx={{
          mt: 2,
          p: 2.5,
          borderRadius: 2,
          bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <PaletteIcon sx={{ fontSize: 20, color: '#38BDF8' }} />
            <Typography sx={{ fontFamily: mono, fontSize: '0.82rem', fontWeight: 800, color: 'text.primary' }}>
              ACCESSIBLE PALETTE RAMP · ENGINE v1.1.0
            </Typography>
          </Stack>
          <Chip
            label={`CLASSIFIED: ${classification.label}`}
            size="small"
            sx={{
              fontFamily: mono,
              fontWeight: 800,
              fontSize: '0.65rem',
              color: classification.passes['AA-N'] ? '#34D399' : classification.passes['AA-L'] ? '#FBBF24' : '#EF4444',
              bgcolor: classification.passes['AA-N'] ? 'rgba(52,211,153,0.1)' : classification.passes['AA-L'] ? 'rgba(251,191,36,0.1)' : 'rgba(239,68,68,0.1)',
            }}
          />
        </Stack>

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontFamily: mono, fontSize: '0.7rem', color: 'text.secondary', mb: 1 }}>
              RAMP · SAME HUE, INCREASING CONTRAST AGAINST {bgColor.toUpperCase()}
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mb: 0.5 }}>
              {ramp.map((step) => (
                <Box
                  key={step.hex}
                  sx={{
                    width: { xs: 'calc(50% - 4px)', sm: 'calc(33% - 6px)', md: 84 },
                    borderRadius: 1.5,
                    p: 1,
                    textAlign: 'center',
                    bgcolor: step.hex,
                    color: isDark ? '#FFFFFF' : '#090A0F',
                    border: '1px solid rgba(255,255,255,0.18)',
                    cursor: 'pointer',
                    '&:hover': { outline: '2px solid #38BDF8', outlineOffset: 1 },
                  }}
                  onClick={() => handleCopy(step.hex, `ramp-${step.hex}`)}
                  title={step.label}
                >
                  <Typography sx={{ fontFamily: mono, fontSize: '0.6rem', fontWeight: 800, textTransform: 'uppercase', mixBlendMode: 'difference' }}>
                    {step.hex}
                  </Typography>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.56rem', opacity: 0.85, mixBlendMode: 'difference' }}>
                    {step.ratio.toFixed(1)}:1
                  </Typography>
                </Box>
              ))}
            </Stack>
            <Typography sx={{ fontFamily: mono, fontSize: '0.62rem', color: 'text.secondary' }}>
              Click any swatch to copy its hex. The palette preserves the foreground hue while stepping toward accessible ratios against the chosen background.
            </Typography>
          </Box>

          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              p: 2,
              borderRadius: 2,
              bgcolor: autoFix ? 'rgba(56,189,248,0.08)' : 'rgba(52,211,153,0.08)',
              border: `1px solid ${autoFix ? 'rgba(56,189,248,0.35)' : 'rgba(52,211,153,0.35)'}`,
            }}
          >
            <Typography sx={{ fontFamily: mono, fontSize: '0.7rem', fontWeight: 800, color: autoFix ? '#38BDF8' : '#34D399', mb: 1 }}>
              {autoFix ? 'NEAREST PASSING COLOR (AA NORMAL)' : '✓ AA NORMAL ALREADY MET'}
            </Typography>
            {autoFix ? (
              <Stack spacing={1}>
                <Typography sx={{ fontFamily: mono, fontSize: '0.95rem', fontWeight: 800 }}>
                  Auto-fix hue-preserving: <Box component="span" sx={{ fontFamily: mono, color: isDark ? '#E2E8F0' : '#090A0F' }}>{autoFix.hex.toUpperCase()}</Box>
                </Typography>
                <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', color: 'text.secondary' }}>
                  Achieves {autoFix.ratio.toFixed(2)}:1 (target ≥ 4.5) while keeping the original hue — no crude snap to black or white.
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AutoFixHighIcon />}
                  sx={{ alignSelf: 'flex-start', textTransform: 'none', fontFamily: mono, fontWeight: 800 }}
                  onClick={handleRemediate}
                >
                  APPLY {autoFix.hex.toUpperCase()}
                </Button>
              </Stack>
            ) : (
              <Typography sx={{ fontFamily: mono, fontSize: '0.78rem', color: 'text.secondary' }}>
                Current pair clears WCAG 2.2 AA for normal text ({classification.ratio.toFixed(2)}:1 ≥ 4.5). Tested against APCA 0.98G too ({apcaLc} Lc).
              </Typography>
            )}
          </Box>
        </Stack>
      </Box>

      {/* Palette Auditor · whole-set WCAG / APCA screening */}
      <Box
        sx={{
          mt: 2,
          p: 2.5,
          borderRadius: 2,
          bgcolor: isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC',
          border: `1px solid ${paletteAudit.failCount === 0 ? 'rgba(52,211,153,0.35)' : 'rgba(239,68,68,0.35)'}`,
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <PaletteIcon sx={{ fontSize: 20, color: '#38BDF8' }} />
            <Typography sx={{ fontFamily: mono, fontSize: '0.82rem', fontWeight: 800, color: 'text.primary' }}>
              PALETTE AUDITOR · ENGINE v1.2.0
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Chip
              label={`READY ${paletteAudit.total} · PASS ${paletteAudit.passCount} · FAIL ${paletteAudit.failCount}`}
              size="small"
              sx={{
                fontFamily: mono, fontWeight: 800, fontSize: '0.65rem',
                color: paletteAudit.failCount === 0 ? '#34D399' : '#EF4444',
                bgcolor: paletteAudit.failCount === 0 ? 'rgba(52,211,153,0.1)' : 'rgba(239,68,68,0.1)',
              }}
            />
            <TextField
              select size="small" value={paletteTarget}
              SelectProps={{ native: true }}
              onChange={(e) => setPaletteTarget(e.target.value)}
              label="Target" sx={{ minWidth: 150 }}
              inputProps={{ style: { fontFamily: mono, fontSize: '0.72rem' } }}
            >
              <option value="AA-N">AA Normal · 4.5</option>
              <option value="AA-L">AA Large · 3.0</option>
              <option value="AAA-N">AAA Normal · 7.0</option>
              <option value="AAA-L">AAA Large · 4.5</option>
            </TextField>
          </Stack>
        </Stack>

        <Grid container spacing={2}>
          <Grid xs={12} md={5}>
            <Typography sx={{ fontFamily: mono, fontSize: '0.7rem', color: 'text.secondary', mb: 1 }}>
              PALETTE AGAINST {bgColor.toUpperCase()} · ONE HEX PER LINE (COMMAS OR SEMICOLONS OK)
            </Typography>
            <TextField
              value={paletteSource}
              onChange={(e) => setPaletteSource(e.target.value)}
              multiline minRows={9} maxRows={14} fullWidth
              placeholder={'#FFFFFF\n#64748B\n#EF4444'}
              inputProps={{ style: { fontFamily: mono, fontSize: '0.75rem' } }}
            />
            {parsedPalette.length === 0 && (
              <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', color: '#EF4444', mt: 1 }}>
                No valid hex colors parsed — check the palette.
              </Typography>
            )}
            <Button
              size="small" variant="outlined"
              startIcon={<ContentCopyIcon />}
              sx={{ fontFamily: mono, fontSize: '0.7rem', mt: 1.5, color: '#34D399', borderColor: 'rgba(52,211,153,0.4)' }}
              onClick={() => handleCopy(paletteAudit.conformant.join('\n'), 'paletteOk')}
              disabled={paletteAudit.conformant.length === 0}
            >
              {copiedKey === 'paletteOk' ? 'COPIED CONFORMANT' : `COPY ${paletteAudit.conformant.length} CONFORMANT`}
            </Button>
          </Grid>
          <Grid xs={12} md={7}>
            <Typography sx={{ fontFamily: mono, fontSize: '0.7rem', color: 'text.secondary', mb: 1 }}>
              PER-COLOR SCREEN · WCAG {paletteTarget} MIN {MIN_RATIOS[paletteTarget].toFixed(1)}:1
            </Typography>
            <Box sx={{ maxHeight: 320, overflowY: 'auto', pr: 0.5 }}>
              <Stack spacing={0.75}>
                {paletteAudit.rows.map((r) => (
                  <Stack
                    key={r.hex}
                    direction="row" spacing={1.25} alignItems="center"
                    sx={{
                      p: 0.75, borderRadius: 1.5,
                      bgcolor: r.pass ? 'rgba(52,211,153,0.07)' : 'rgba(239,68,68,0.07)',
                      border: `1px solid ${r.pass ? 'rgba(52,211,153,0.25)' : 'rgba(239,68,68,0.25)'}`,
                      cursor: 'pointer',
                      '&:hover': { outline: '1px solid #38BDF8' },
                    }}
                    onClick={() => { setFgColor(r.hex.toUpperCase()); }}
                  >
                    <Box sx={{ width: 26, height: 26, borderRadius: 1, bgcolor: r.hex, border: '1px solid rgba(255,255,255,0.2)', flexShrink: 0 }} />
                    <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 800, color: 'text.primary', width: 76, textTransform: 'uppercase' }}>
                      {r.hex}
                    </Typography>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', color: 'text.secondary', width: 64 }}>
                      {r.ratio.toFixed(2)}:1
                    </Typography>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.66rem', color: '#38BDF8', width: 64 }}>
                      Lc {Math.round(r.apca)}
                    </Typography>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.66rem', color: 'text.secondary', flex: 1, textAlign: 'right' }}>
                      {r.pass ? `✓ ${r.best}` : '✕ FAIL'}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
            {paletteAudit.worst && (
              <Typography sx={{ fontFamily: mono, fontSize: '0.66rem', color: '#FBBF24', mt: 1 }}>
                WORST FAILING: {paletteAudit.worst.hex.toUpperCase()} · {paletteAudit.worst.ratio.toFixed(2)}:1
              </Typography>
            )}
          </Grid>
        </Grid>
      </Box>

      {/* Embedded Live Sovereign Workstation (:8150) */}
      <Box sx={{ mt: 2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Typography sx={{ fontFamily: mono, fontSize: '0.78rem', fontWeight: 800, color: 'text.secondary' }}>
            EMBEDDED WORKSTATION · HTTP://127.0.0.1:8150
          </Typography>
          <Typography sx={{ fontFamily: mono, fontSize: '0.7rem', color: '#34D399' }}>
            ● LIVE EMBED
          </Typography>
        </Stack>
        <Box
          sx={{
            width: '100%',
            height: '780px',
            borderRadius: 2,
            overflow: 'hidden',
            border: `1px solid ${isDark ? 'rgba(56,189,248,0.2)' : 'rgba(0,0,0,0.1)'}`,
            bgcolor: isDark ? '#090A0F' : '#F8FAFC',
          }}
        >
          <iframe
            src="http://127.0.0.1:8150"
            title="WCAG Contrast Guard Studio Workstation"
            style={{ width: '100%', height: '100%', border: 'none' }}
            onLoad={() => setIframeLoaded(true)}
          />
        </Box>
      </Box>
    </Paper>
  );
}

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Unstable_Grid2 as Grid,
  Chip,
  Divider,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import DownloadIcon from '@mui/icons-material/Download';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';

import { HeroReveal, HeroItem, GlowLine } from '../components/MotionReveal';
import { SovereignCard, useCopy } from '../components/sovereign';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const display = '"Celtic Garamond", Georgia, "Times New Roman", serif';

const BRAND_ASSETS = [
  {
    name: 'Primary Lockup (Dark Bg)',
    file: '/brand/zoth-light.svg',
    bg: '#08080B',
    border: 'rgba(245,241,230,0.14)',
    desc: 'Gold aperture-Z mark + ivory wordmark for dark surfaces.',
    png: '/brand/zoth-lockup-dark-1200.png',
  },
  {
    name: 'Primary Lockup (Light Bg)',
    file: '/brand/zoth-dark.svg',
    bg: '#FAF8F3',
    border: 'rgba(16,24,40,0.14)',
    desc: 'Bronze gold mark + obsidian wordmark for light surfaces.',
    png: '/brand/zoth-lockup-light-1200.png',
  },
  {
    name: 'Standalone Mark (Gold)',
    file: '/brand/zoth-mark.svg',
    bg: '#08080B',
    border: 'rgba(245,241,230,0.14)',
    desc: 'Geometric aperture-Z monogram for compact spaces.',
  },
  {
    name: 'App Icon / Favicon',
    file: '/brand/zoth-icon.svg',
    bg: '#131620',
    border: 'rgba(245,241,230,0.14)',
    desc: 'Rounded square app icon for desktop, mobile, and browser tabs.',
    png: '/brand/zoth-icon-512.png',
  },
  {
    name: 'Monochrome White Lockup',
    file: '/brand/zoth-white.svg',
    bg: '#0E1015',
    border: 'rgba(245,241,230,0.14)',
    desc: 'Single-color lockup for dark photography or overlays.',
  },
  {
    name: 'Signal Accent Mark',
    file: '/brand/zoth-mark-signal.svg',
    bg: '#08080B',
    border: 'rgba(245,241,230,0.14)',
    desc: 'High-visibility #FF5935 mark for alerts and telemetry accents.',
  },
];

const PALETTE = [
  { name: 'Obsidian', hex: '#08080B', role: 'Dark surface & app icon base' },
  { name: 'Editorial Ivory', hex: '#FAF8F3', role: 'Light surface & print canvas' },
  { name: 'Sovereign Gold', hex: '#D4AF37', role: 'Primary dark-mode mark & accent' },
  { name: 'Burnished Gold', hex: '#7A5808', role: 'High-contrast light-mode text' },
  { name: 'Signal', hex: '#FF5935', role: 'Optional high-visibility accent' },
];

export default function BrandPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { copied, copy } = useCopy(1600);

  const gold = isDark ? '#D4AF37' : '#7A5808';
  const goldLine = isDark ? '#D4AF37' : '#B8860B';
  const primaryText = isDark ? '#F5F1E6' : '#101828';
  const secondaryText = isDark ? '#A3AAB8' : '#475467';
  const borderCol = isDark ? 'rgba(245, 241, 230, 0.12)' : 'rgba(16, 24, 40, 0.12)';
  const panelBg = isDark ? '#0D0F16' : '#FFFFFF';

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
            <Typography sx={{ mt: 2.5, mb: 1.25, fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.2em', color: gold, textTransform: 'uppercase' }}>
              Official Brand Kit · Zoth by NullAI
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
                mb: 4,
              }}
            >
              <Box>
                <Typography variant="h1" sx={{ fontFamily: display, fontWeight: 400, fontSize: { xs: '2.2rem', md: '3.2rem' }, lineHeight: 1.06, color: primaryText, mb: 1 }}>
                  The official{' '}
                  <Box component="span" sx={{ color: gold }}>
                    Zoth
                  </Box>{' '}
                  identity.
                </Typography>
                <Typography sx={{ color: secondaryText, maxWidth: 620, lineHeight: 1.65 }}>
                  Zoth is NullAI&apos;s local-first AI computing environment. Use the geometric aperture-Z mark and lockups below across web, desktop, mobile, and documentation.
                </Typography>
              </Box>
              <Button
                variant="contained"
                href="/brand/zoth.zip"
                download="zoth-brand-kit.zip"
                startIcon={<DownloadIcon />}
                sx={{
                  minHeight: 44,
                  px: 2.5,
                  textTransform: 'none',
                  fontWeight: 700,
                  bgcolor: isDark ? '#D4AF37' : '#101828',
                  color: isDark ? '#08080B' : '#FFFFFF',
                }}
              >
                Download Full Kit (.zip)
              </Button>
            </Box>
          </HeroItem>
        </HeroReveal>

        {/* OG Social Banner preview */}
        <SovereignCard sx={{ overflow: 'hidden', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 3, mb: 4 }}>
          <Box
            component="img"
            src="/brand/zoth-og.png"
            alt="Official Zoth OpenGraph social share banner — Build with AI on your own machine, by NullAI"
            sx={{ width: '100%', height: 'auto', display: 'block', borderBottom: `1px solid ${borderCol}` }}
          />
          <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
            <Typography sx={{ fontFamily: mono, fontSize: '0.74rem', color: secondaryText }}>
              Social Share Banner · 1200×630 (OpenGraph / Twitter)
            </Typography>
            <Button
              size="small"
              href="/brand/zoth-og.png"
              download="zoth-og.png"
              startIcon={<DownloadIcon />}
              sx={{ textTransform: 'none', fontWeight: 700, color: gold }}
            >
              Download PNG
            </Button>
          </Box>
        </SovereignCard>

        {/* SVG & PNG Logo Grid */}
        <Grid container spacing={2.5} sx={{ mb: 5 }}>
          {BRAND_ASSETS.map((asset) => (
            <Grid xs={12} sm={6} md={4} key={asset.file}>
              <SovereignCard sx={{ height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <Box
                  sx={{
                    height: 150,
                    bgcolor: asset.bg,
                    borderBottom: `1px solid ${asset.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    p: 3,
                  }}
                >
                  <Box
                    component="img"
                    src={asset.file}
                    alt={`Zoth ${asset.name}`}
                    sx={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                  />
                </Box>
                <Box sx={{ p: 2.25, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', color: primaryText, mb: 0.5 }}>
                    {asset.name}
                  </Typography>
                  <Typography sx={{ fontSize: '0.82rem', color: secondaryText, mb: 2, flex: 1 }}>
                    {asset.desc}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button size="small" variant="outlined" href={asset.file} download startIcon={<DownloadIcon />} sx={{ textTransform: 'none', fontFamily: mono, fontSize: '0.7rem', color: primaryText, borderColor: borderCol }}>
                      SVG
                    </Button>
                    {asset.png && (
                      <Button size="small" variant="outlined" href={asset.png} download startIcon={<DownloadIcon />} sx={{ textTransform: 'none', fontFamily: mono, fontSize: '0.7rem', color: gold, borderColor: borderCol }}>
                        PNG
                      </Button>
                    )}
                  </Box>
                </Box>
              </SovereignCard>
            </Grid>
          ))}
        </Grid>

        {/* Palette & Usage */}
        <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.18em', color: gold, textTransform: 'uppercase', mb: 2 }}>
          Core Color Palette
        </Typography>
        <Grid container spacing={2} sx={{ mb: 5 }}>
          {PALETTE.map((swatch) => (
            <Grid xs={6} sm={4} md={2.4} key={swatch.hex}>
              <SovereignCard
                onClick={() => copy(swatch.hex)}
                sx={{
                  p: 1.5,
                  cursor: 'pointer',
                  bgcolor: panelBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: 2,
                  '&:hover': { borderColor: gold },
                }}
              >
                <Box
                  sx={{
                    height: 64,
                    borderRadius: 1.25,
                    bgcolor: swatch.hex,
                    border: `1px solid ${borderCol}`,
                    mb: 1.25,
                  }}
                />
                <Typography sx={{ fontWeight: 700, fontSize: '0.86rem', color: primaryText }}>
                  {swatch.name}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5 }}>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.74rem', color: gold }}>
                    {swatch.hex}
                  </Typography>
                  {copied ? <CheckIcon sx={{ fontSize: 14, color: gold }} /> : <ContentCopyIcon sx={{ fontSize: 13, color: secondaryText }} />}
                </Box>
                <Typography sx={{ fontSize: '0.72rem', color: secondaryText, mt: 0.5 }}>
                  {swatch.role}
                </Typography>
              </SovereignCard>
            </Grid>
          ))}
        </Grid>

        <SovereignCard sx={{ p: 3, bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5 }}>
          <Typography sx={{ fontFamily: display, fontSize: '1.5rem', color: primaryText, mb: 1 }}>
            Usage Guidelines
          </Typography>
          <Divider sx={{ mb: 2, borderColor: borderCol }} />
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
            <Chip size="small" label="Min mark size: 16px" sx={{ fontFamily: mono, fontSize: '0.7rem', border: `1px solid ${borderCol}` }} />
            <Chip size="small" label="Min lockup width: 72px" sx={{ fontFamily: mono, fontSize: '0.7rem', border: `1px solid ${borderCol}` }} />
            <Chip size="small" label="Clear space: ≥ 25% mark height" sx={{ fontFamily: mono, fontSize: '0.7rem', border: `1px solid ${borderCol}` }} />
          </Box>
          <Typography sx={{ fontSize: '0.88rem', color: secondaryText, lineHeight: 1.7 }}>
            Do not stretch, rotate, add drop shadows, or recolor the aperture slash separately. Use the light wordmark on dark backgrounds, the dark wordmark on light backgrounds, and reserve the monochrome mark for single-color UI chrome and print.
          </Typography>
        </SovereignCard>
      </Container>
    </Box>
  );
}

import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Container, Typography, Link, Stack, IconButton, Button, Unstable_Grid2 as Grid } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import GitHubIcon from '@mui/icons-material/GitHub';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import ZothLogo from './ZothLogo';
import GhostByteMark from './GhostByteMark';
import { STRIPE_COFFEE_URL, SOLANA_TIP_ADDRESS, useCopy } from './sovereign';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';

export default function Footer() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { copied: solCopied, copy: copySol } = useCopy(2000);

  const gold = isDark ? '#D4AF37' : '#7A5808';
  const primaryText = isDark ? '#F5F1E6' : '#101828';
  const secondaryText = isDark ? '#A3AAB8' : '#475467';
  const borderCol = isDark ? 'rgba(245, 241, 230, 0.12)' : 'rgba(16, 24, 40, 0.12)';
  const footerBg = isDark ? '#06070B' : '#F3EFE6';

  const productLinks = [
    { label: 'Home', to: '/' },
    { label: 'Projects', to: '/projects' },
    { label: 'Tools', to: '/tools' },
    { label: 'Agents', to: '/swarm' },
    { label: 'Memory', to: '/memory' },
    { label: 'Devices & Network', to: '/devices' },
    { label: 'Get Zoth', to: '/get' },
  ];

  const runModes = [
    { label: 'Use on your computer', to: '/get' },
    { label: 'ZothOS Workstation', href: 'https://zothos.nullai.tech' },
    { label: 'ZothOS Lite (USB)', href: 'https://zothos-lite.nullai.tech' },
    { label: 'ZothNet Networking', href: 'https://zothnet.nullai.tech' },
    { label: 'Zoth Civilization (Labs)', href: 'https://zoth-civilization.netlify.app' },
    { label: 'FieldKit Open Standard', href: 'https://nullai.tech/fieldkit' },
  ];

  const resources = [
    { label: 'Documentation', to: '/docs' },
    { label: 'Official Brand Kit', to: '/brand' },
    { label: 'UI Kit (@zoth/ui)', to: '/ui-kit' },
    { label: 'FAQs', to: '/faqs' },
    { label: 'llms.txt', href: '/llms.txt' },
    { label: 'sitemap.xml', href: '/sitemap.xml' },
  ];

  const headingSx = {
    fontFamily: mono,
    fontWeight: 700,
    color: primaryText,
    display: 'block',
    mb: 2,
    letterSpacing: '0.12em',
    fontSize: '0.72rem',
    textTransform: 'uppercase',
  };

  const linkSx = {
    color: secondaryText,
    fontSize: '0.84rem',
    textDecoration: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 0.5,
    py: 0.25,
    '&:hover': {
      color: gold,
    },
  };

  return (
    <Box
      component="footer"
      sx={{
        mt: 'auto',
        borderTop: `1px solid ${borderCol}`,
        bgcolor: footerBg,
        color: secondaryText,
        pt: { xs: 6, md: 8 },
        pb: 5,
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid xs={12} md={4}>
            <Box sx={{ mb: 2 }}>
              <ZothLogo variant="lockup" height={28} alt="Zoth" />
            </Box>

            <Typography variant="body2" sx={{ color: secondaryText, lineHeight: 1.7, mb: 2.5, maxWidth: 330 }}>
              Zoth is{' '}
              <Link href="https://nullai.tech" target="_blank" rel="noopener noreferrer" sx={{ color: gold, fontWeight: 700 }}>
                NullAI
              </Link>
              &apos;s local-first AI workspace. Build with AI on your own machine — in a browser, on your computer, as a dedicated workstation, or from a temporary USB session.
            </Typography>

            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Link
                href="https://nullai.tech"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="NullAI — the lab behind Zoth"
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.9,
                  px: 1.2,
                  py: 0.45,
                  borderRadius: '10px',
                  border: `1px solid ${borderCol}`,
                  textDecoration: 'none',
                  color: primaryText,
                  fontFamily: mono,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  '&:hover': { borderColor: gold },
                }}
              >
                <GhostByteMark size={24} variant="hologram" interactive={false} showRings={false} ariaLabel="NullAI emblem" />
                <span>by NullAI</span>
              </Link>
              <IconButton
                component="a"
                href="https://github.com/NullAITech/zoth-studio-v2"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Zoth on GitHub"
                size="small"
                sx={{ border: `1px solid ${borderCol}`, color: primaryText, minWidth: 40, minHeight: 40 }}
              >
                <GitHubIcon fontSize="small" />
              </IconButton>
            </Box>
          </Grid>

          <Grid xs={6} sm={4} md={2.5}>
            <Typography sx={headingSx}>Product</Typography>
            <Stack spacing={1}>
              {productLinks.map((item) => (
                <Link key={item.to} component={RouterLink} to={item.to} sx={linkSx}>
                  {item.label}
                </Link>
              ))}
            </Stack>
          </Grid>

          <Grid xs={6} sm={4} md={3}>
            <Typography sx={headingSx}>Ways to Run Zoth</Typography>
            <Stack spacing={1}>
              {runModes.map((item) =>
                item.href ? (
                  <Link key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" sx={linkSx}>
                    {item.label}
                    <OpenInNewIcon sx={{ fontSize: '0.72rem', opacity: 0.65 }} />
                  </Link>
                ) : (
                  <Link key={item.label} component={RouterLink} to={item.to} sx={linkSx}>
                    {item.label}
                  </Link>
                ),
              )}
            </Stack>
          </Grid>

          <Grid xs={12} sm={4} md={2.5}>
            <Typography sx={headingSx}>Resources</Typography>
            <Stack spacing={1}>
              {resources.map((item) =>
                item.href ? (
                  <Link key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" sx={linkSx}>
                    {item.label}
                  </Link>
                ) : (
                  <Link key={item.to} component={RouterLink} to={item.to} sx={linkSx}>
                    {item.label}
                  </Link>
                ),
              )}
            </Stack>
          </Grid>
        </Grid>

        <Box
          sx={{
            mt: 5,
            pt: 3,
            borderTop: `1px solid ${borderCol}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5,
            fontFamily: mono,
            fontSize: '0.73rem',
            color: secondaryText,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
            <span>
              Engineered by Neal Frazier Tech (
              <Link
                href="https://github.com/1nc0gn30/zoth-studio-v2"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: primaryText, fontWeight: 700, textDecoration: 'none', '&:hover': { color: gold } }}
              >
                @1nc0gn30
              </Link>
              ) •{' '}
              <Link
                href="https://nullai.tech"
                target="_blank"
                rel="noopener noreferrer"
                sx={{ color: primaryText, fontWeight: 700, textDecoration: 'none', '&:hover': { color: gold } }}
              >
                NullAI Platform
              </Link>
            </span>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Button
              size="small"
              variant="outlined"
              href={STRIPE_COFFEE_URL}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                minHeight: { xs: 44, sm: 34 },
                px: 1.4,
                fontFamily: mono,
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'none',
                color: gold,
                borderColor: borderCol,
                '&:hover': { borderColor: gold },
              }}
            >
              ☕ Buy Us a Coffee
            </Button>
            <Button
              size="small"
              variant="outlined"
              onClick={() => copySol(SOLANA_TIP_ADDRESS)}
              sx={{
                minHeight: { xs: 44, sm: 34 },
                px: 1.4,
                fontFamily: mono,
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'none',
                color: isDark ? '#34D399' : '#047857',
                borderColor: borderCol,
                '&:hover': { borderColor: isDark ? '#34D399' : '#047857' },
              }}
            >
              {solCopied ? '✓ Copied Solana Tip' : '◎ Solana Tip'}
            </Button>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

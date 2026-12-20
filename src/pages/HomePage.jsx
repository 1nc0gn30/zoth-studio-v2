import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Unstable_Grid2 as Grid,
  Button,
  Chip,
  Divider,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink } from 'react-router-dom';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import WebIcon from '@mui/icons-material/Web';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import MemoryIcon from '@mui/icons-material/Memory';
import UsbIcon from '@mui/icons-material/Usb';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import ViewInArIcon from '@mui/icons-material/ViewInAr';

import ZothLogo from '../components/ZothLogo';
import { HeroReveal, HeroItem, GlowLine, RevealOnScroll } from '../components/MotionReveal';
import { SovereignCard, useCopy } from '../components/sovereign';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const display = '"Celtic Garamond", Georgia, "Times New Roman", serif';

const RUN_MODES = [
  { icon: WebIcon, label: 'Browser', desc: 'Open Zoth and start a project with nothing to install.', to: '/projects' },
  { icon: LaptopMacIcon, label: 'Desktop', desc: 'Run Zoth locally on your existing laptop or workstation.', to: '/get' },
  { icon: MemoryIcon, label: 'Workstation', desc: 'Boot directly into ZothOS when you want a dedicated machine.', to: '/zoth-os' },
  { icon: UsbIcon, label: 'Portable', desc: 'Carry a RAM-only temporary USB session (ZothOS Lite).', to: '/tools/zothos-lite' },
  { icon: SmartphoneIcon, label: 'Mobile', desc: 'Companion control and device access from your phone.', to: '/devices' },
  { icon: ViewInArIcon, label: 'Spatial', desc: 'Step into your workspace on a supported headset.', to: '/devices' },
];

const INSIDE_ZOTH = [
  { role: 'Workspace', name: 'Projects & Tools', formerly: 'Zoth Studio', desc: 'Create projects, run browser tools, and keep files and results together.', to: '/projects' },
  { role: 'Operating System', name: 'Workstation Mode', formerly: 'ZothOS', desc: 'Dedicated Debian Linux desktop that opens straight into Zoth.', to: '/zoth-os' },
  { role: 'Portable Mode', name: 'Temporary USB', formerly: 'ZothOS Lite', desc: 'RAM-only session with no automatic history or account linking.', to: '/tools/zothos-lite' },
  { role: 'Networking', name: 'Devices & Mesh', formerly: 'ZothNet', desc: 'Optional encrypted peer-to-peer connections — strictly opt-in.', to: '/devices' },
  { role: 'Intelligence', name: 'Agents', formerly: 'AutoBot · Bot OS · Hermes', desc: 'Choose assistants, review work, and manage permissions in one place.', to: '/swarm' },
  { role: 'History', name: 'Memory', formerly: 'Chronicle Vault · Neuro', desc: 'Project history and recall with explicit retention controls.', to: '/memory' },
  { role: 'Building', name: 'App Builder', formerly: 'Zoth Bolt · WebGen', desc: 'Continue a browser project locally into a full-stack app.', to: '/tools/zoth-bolt' },
  { role: 'Experiments', name: 'Labs', formerly: 'Zoth Civilization · Agora', desc: 'Optional agent worlds and research experiences outside onboarding.', to: '/agora' },
];

const QUICKSTART_CMDS = [
  { id: 'run', label: 'Run on your computer', cmd: 'npx @nullaitech/zoth studio' },
  { id: 'clone', label: 'Clone from source', cmd: 'git clone https://github.com/NullAITech/zoth-studio-v2.git' },
];

export default function HomePage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [cmdIdx, setCmdIdx] = useState(0);
  const { copied, copy } = useCopy(1800);

  const gold = isDark ? '#D4AF37' : '#7A5808';
  const goldLine = isDark ? '#D4AF37' : '#B8860B';
  const primaryText = isDark ? '#F5F1E6' : '#101828';
  const secondaryText = isDark ? '#A3AAB8' : '#475467';
  const panelBg = isDark ? '#0D0F16' : '#FFFFFF';
  const codeBg = isDark ? '#07090E' : '#F3EFE6';
  const borderCol = isDark ? 'rgba(245, 241, 230, 0.12)' : 'rgba(16, 24, 40, 0.12)';

  const activeCmd = QUICKSTART_CMDS[cmdIdx];

  return (
    <Box sx={{ pb: 8 }}>
      <Container maxWidth="lg" sx={{ pt: { xs: 5, md: 9 } }}>
        {/* 1. CLEAN UNIFIED HERO */}
        <HeroReveal>
          <Grid container spacing={{ xs: 4, md: 6 }} alignItems="center" sx={{ mb: { xs: 8, md: 11 } }}>
            <Grid xs={12} md={7}>
              <GlowLine
                height={2}
                color={goldLine}
                glowColor={isDark ? 'rgba(212,175,55,0.35)' : 'rgba(184,134,11,0.22)'}
              />

              <HeroItem>
                <Box sx={{ mt: 3, mb: 2, display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                  <ZothLogo variant="lockup" height={34} alt="Zoth" />
                  <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.16em', color: gold, textTransform: 'uppercase' }}>
                    by NullAI
                  </Typography>
                </Box>
              </HeroItem>

              <HeroItem>
                <Typography
                  variant="h1"
                  sx={{
                    fontFamily: display,
                    fontWeight: 400,
                    fontSize: { xs: '2.5rem', sm: '3.3rem', md: '4.1rem' },
                    lineHeight: 1.03,
                    letterSpacing: '-0.015em',
                    color: primaryText,
                    mb: 2,
                  }}
                >
                  Build with AI on{' '}
                  <Box component="span" sx={{ color: gold }}>
                    your own machine.
                  </Box>
                </Typography>
              </HeroItem>

              <HeroItem>
                <Typography
                  sx={{
                    fontSize: { xs: '1.02rem', md: '1.15rem' },
                    color: secondaryText,
                    lineHeight: 1.68,
                    maxWidth: 560,
                    mb: 3.5,
                  }}
                >
                  Start a project in your browser. Add local tools, agents, memory, and devices when you need them — all inside one calm, local-first workspace.
                </Typography>
              </HeroItem>

              <HeroItem>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Button
                    component={RouterLink}
                    to="/projects"
                    variant="contained"
                    size="large"
                    endIcon={<ArrowForwardIcon />}
                    sx={{
                      minHeight: 48,
                      px: 3,
                      borderRadius: 2,
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.96rem',
                      bgcolor: isDark ? '#D4AF37' : '#101828',
                      color: isDark ? '#08080B' : '#FFFFFF',
                      '&:hover': { bgcolor: isDark ? '#E5C158' : '#1E293B' },
                    }}
                  >
                    Open Zoth
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/get"
                    variant="outlined"
                    size="large"
                    sx={{
                      minHeight: 48,
                      px: 3,
                      borderRadius: 2,
                      textTransform: 'none',
                      fontWeight: 700,
                      fontSize: '0.96rem',
                      color: primaryText,
                      borderColor: borderCol,
                      '&:hover': { borderColor: gold, color: gold },
                    }}
                  >
                    Get Zoth
                  </Button>
                </Box>
              </HeroItem>
            </Grid>

            {/* Right: Official Brand Mark Card + Quick Launch */}
            <Grid xs={12} md={5}>
              <HeroItem>
                <SovereignCard
                  sx={{
                    p: { xs: 3, md: 3.5 },
                    bgcolor: panelBg,
                    border: `1px solid ${borderCol}`,
                    borderRadius: 3,
                  }}
                >
                  <Box
                    sx={{
                      py: 4,
                      px: 3,
                      mb: 2.5,
                      borderRadius: 2,
                      bgcolor: '#08080B',
                      border: '1px solid rgba(212,175,55,0.22)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 1.5,
                    }}
                  >
                    <ZothLogo variant="mark" height={72} alt="Zoth official mark" />
                    <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', letterSpacing: '0.2em', color: '#D4AF37', textTransform: 'uppercase' }}>
                      Intelligence you control
                    </Typography>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1, mb: 1.25, flexWrap: 'wrap' }}>
                    {QUICKSTART_CMDS.map((item, idx) => (
                      <Button
                        key={item.id}
                        size="small"
                        onClick={() => setCmdIdx(idx)}
                        sx={{
                          textTransform: 'none',
                          fontFamily: mono,
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          color: cmdIdx === idx ? gold : secondaryText,
                          borderBottom: `2px solid ${cmdIdx === idx ? gold : 'transparent'}`,
                          borderRadius: 0,
                          px: 0.75,
                          pb: 0.5,
                          minWidth: 0,
                        }}
                      >
                        {item.label}
                      </Button>
                    ))}
                  </Box>

                  <Box
                    sx={{
                      p: 1.4,
                      borderRadius: 1.5,
                      bgcolor: codeBg,
                      border: `1px solid ${borderCol}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Box
                      component="code"
                      sx={{
                        fontFamily: mono,
                        fontSize: '0.76rem',
                        color: primaryText,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {activeCmd.cmd}
                    </Box>
                    <Button
                      size="small"
                      onClick={() => copy(activeCmd.cmd)}
                      aria-label="Copy command"
                      sx={{ minWidth: 36, minHeight: 36, p: 0.5, color: gold, flexShrink: 0 }}
                    >
                      {copied ? <CheckIcon fontSize="small" /> : <ContentCopyIcon fontSize="small" />}
                    </Button>
                  </Box>

                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', color: secondaryText }}>
                      Free · Open access · Zero paywalls
                    </Typography>
                    <Button component={RouterLink} to="/brand" size="small" sx={{ textTransform: 'none', fontFamily: mono, fontSize: '0.7rem', fontWeight: 700, color: gold, p: 0 }}>
                      Brand kit →
                    </Button>
                  </Box>
                </SovereignCard>
              </HeroItem>
            </Grid>
          </Grid>
        </HeroReveal>

        {/* 2. ONE PRODUCT. SIX WAYS TO RUN IT. */}
        <RevealOnScroll>
          <Box sx={{ mb: { xs: 8, md: 11 } }}>
            <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.2em', color: gold, textTransform: 'uppercase', mb: 1.25 }}>
              One product · Multiple surfaces
            </Typography>
            <Typography variant="h2" sx={{ fontFamily: display, fontWeight: 400, fontSize: { xs: '1.9rem', md: '2.6rem' }, color: primaryText, mb: 3.5 }}>
              Run Zoth wherever you work.
            </Typography>

            <Grid container spacing={2}>
              {RUN_MODES.map((mode) => {
                const Icon = mode.icon;
                return (
                  <Grid xs={12} sm={6} md={4} key={mode.label}>
                    <SovereignCard
                      component={RouterLink}
                      to={mode.to}
                      sx={{
                        p: 2.5,
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        textDecoration: 'none',
                        bgcolor: panelBg,
                        border: `1px solid ${borderCol}`,
                        borderRadius: 2.5,
                        transition: 'border-color 0.2s ease',
                        '&:hover': { borderColor: gold },
                      }}
                    >
                      <Icon sx={{ color: gold, mb: 1.25 }} />
                      <Typography sx={{ fontWeight: 700, fontSize: '1.02rem', color: primaryText, mb: 0.5 }}>
                        {mode.label}
                      </Typography>
                      <Typography sx={{ fontSize: '0.86rem', color: secondaryText, lineHeight: 1.55 }}>
                        {mode.desc}
                      </Typography>
                    </SovereignCard>
                  </Grid>
                );
              })}
            </Grid>
          </Box>
        </RevealOnScroll>

        {/* 3. EVERYTHING YOU BUILT, TOGETHER */}
        <RevealOnScroll>
          <Box sx={{ mb: { xs: 8, md: 11 } }}>
            <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.2em', color: gold, textTransform: 'uppercase', mb: 1.25 }}>
              Unified architecture
            </Typography>
            <Typography variant="h2" sx={{ fontFamily: display, fontWeight: 400, fontSize: { xs: '1.9rem', md: '2.6rem' }, color: primaryText, mb: 1 }}>
              What lives inside Zoth.
            </Typography>
            <Typography sx={{ color: secondaryText, maxWidth: 620, lineHeight: 1.65, mb: 3.5 }}>
              Nothing was thrown away. Instead of separate products to figure out, every capability is now one clear area inside Zoth — and old names stay searchable with ⌘K.
            </Typography>

            <Grid container spacing={2}>
              {INSIDE_ZOTH.map((item) => (
                <Grid xs={12} sm={6} md={3} key={item.name}>
                  <SovereignCard
                    component={RouterLink}
                    to={item.to}
                    sx={{
                      p: 2.25,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      textDecoration: 'none',
                      bgcolor: panelBg,
                      border: `1px solid ${borderCol}`,
                      borderRadius: 2,
                      '&:hover': { borderColor: gold },
                    }}
                  >
                    <Typography sx={{ fontFamily: mono, fontSize: '0.64rem', fontWeight: 700, letterSpacing: '0.14em', color: gold, textTransform: 'uppercase', mb: 0.5 }}>
                      {item.role}
                    </Typography>
                    <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: primaryText, mb: 0.4 }}>
                      {item.name}
                    </Typography>
                    <Chip
                      size="small"
                      label={item.formerly}
                      sx={{
                        alignSelf: 'flex-start',
                        mb: 1.25,
                        height: 20,
                        fontFamily: mono,
                        fontSize: '0.62rem',
                        color: secondaryText,
                        bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(16,24,40,0.04)',
                      }}
                    />
                    <Typography sx={{ fontSize: '0.82rem', color: secondaryText, lineHeight: 1.55, flex: 1 }}>
                      {item.desc}
                    </Typography>
                  </SovereignCard>
                </Grid>
              ))}
            </Grid>
          </Box>
        </RevealOnScroll>

        {/* 4. SIMPLE CLOSING CTA */}
        <RevealOnScroll>
          <SovereignCard
            sx={{
              p: { xs: 3, md: 5 },
              bgcolor: panelBg,
              border: `1px solid ${borderCol}`,
              borderRadius: 3,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', md: 'center' },
              flexDirection: { xs: 'column', md: 'row' },
              gap: 3,
            }}
          >
            <Box>
              <Typography sx={{ fontFamily: display, fontSize: { xs: '1.7rem', md: '2.3rem' }, color: primaryText, lineHeight: 1.1, mb: 1 }}>
                NullAI is who builds it.{' '}
                <Box component="span" sx={{ color: gold }}>
                  Zoth is what you use.
                </Box>
              </Typography>
              <Typography sx={{ color: secondaryText, maxWidth: 560, lineHeight: 1.6 }}>
                Start a browser project right now, explore the tool directory, or grab the official Zoth brand kit.
              </Typography>
            </Box>
            <Divider flexItem orientation="vertical" sx={{ display: { xs: 'none', md: 'block' }, borderColor: borderCol }} />
            <Box sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', flexShrink: 0 }}>
              <Button
                component={RouterLink}
                to="/projects"
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                sx={{
                  minHeight: 46,
                  px: 2.75,
                  textTransform: 'none',
                  fontWeight: 700,
                  bgcolor: isDark ? '#D4AF37' : '#101828',
                  color: isDark ? '#08080B' : '#FFFFFF',
                }}
              >
                Open Zoth
              </Button>
              <Button
                component={RouterLink}
                to="/tools"
                variant="outlined"
                sx={{
                  minHeight: 46,
                  px: 2.5,
                  textTransform: 'none',
                  fontWeight: 700,
                  color: primaryText,
                  borderColor: borderCol,
                }}
              >
                Explore Tools
              </Button>
            </Box>
          </SovereignCard>
        </RevealOnScroll>
      </Container>
    </Box>
  );
}

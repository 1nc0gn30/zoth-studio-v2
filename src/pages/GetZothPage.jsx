import React, { useState } from 'react';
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
import { Link as RouterLink } from 'react-router-dom';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import LaptopMacIcon from '@mui/icons-material/LaptopMac';
import MemoryIcon from '@mui/icons-material/Memory';
import UsbIcon from '@mui/icons-material/Usb';
import PublicIcon from '@mui/icons-material/Public';

import { HeroReveal, HeroItem, GlowLine } from '../components/MotionReveal';
import { SovereignCard, useCopy } from '../components/sovereign';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const display = '"Celtic Garamond", Georgia, "Times New Roman", serif';

const INSTALL_COMMANDS = [
  {
    id: 'npx',
    label: 'Run Now (NPX)',
    cmd: 'npx @nullaitech/zoth studio',
    desc: 'Starts the full Zoth workspace on your machine at http://127.0.0.1:3000.',
  },
  {
    id: 'git',
    label: 'Clone Source',
    cmd: 'git clone https://github.com/NullAITech/zoth-studio-v2.git',
    desc: 'Run, modify, and audit every component from source.',
  },
];

export default function GetZothPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [cmdIdx, setCmdIdx] = useState(0);
  const { copied, copy } = useCopy(1800);

  const gold = isDark ? '#D4AF37' : '#7A5808';
  const goldLine = isDark ? '#D4AF37' : '#B8860B';
  const primaryText = isDark ? '#F5F1E6' : '#101828';
  const secondaryText = isDark ? '#A3AAB8' : '#475467';
  const borderCol = isDark ? 'rgba(245, 241, 230, 0.12)' : 'rgba(16, 24, 40, 0.12)';
  const panelBg = isDark ? '#0D0F16' : '#FFFFFF';
  const codeBg = isDark ? '#07090E' : '#F3EFE6';

  const activeCmd = INSTALL_COMMANDS[cmdIdx];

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
              Get Zoth · Choose How You Run It
            </Typography>
          </HeroItem>
          <HeroItem>
            <Typography
              variant="h1"
              sx={{
                fontFamily: display,
                fontWeight: 400,
                fontSize: { xs: '2.2rem', md: '3.2rem' },
                lineHeight: 1.06,
                color: primaryText,
                mb: 1.5,
                maxWidth: 720,
              }}
            >
              Start where you already are.{' '}
              <Box component="span" sx={{ color: gold }}>
                Go bare-metal when you want.
              </Box>
            </Typography>
            <Typography sx={{ color: secondaryText, maxWidth: 640, lineHeight: 1.68, mb: 4.5 }}>
              You do not need to install an operating system to use Zoth. Start on your existing laptop, or boot a dedicated Zoth workstation or temporary USB session later.
            </Typography>
          </HeroItem>
        </HeroReveal>

        {/* PRIMARY OPTION: Use my existing computer */}
        <SovereignCard
          sx={{
            p: { xs: 2.5, md: 4 },
            bgcolor: panelBg,
            border: `1.5px solid ${gold}`,
            borderRadius: 3,
            mb: 4,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 1.5, flexWrap: 'wrap' }}>
            <LaptopMacIcon sx={{ color: gold }} />
            <Chip
              size="small"
              label="RECOMMENDED FIRST STEP"
              sx={{ fontFamily: mono, fontSize: '0.66rem', fontWeight: 700, color: gold, bgcolor: isDark ? 'rgba(212,175,55,0.12)' : 'rgba(184,134,11,0.1)' }}
            />
          </Box>

          <Typography variant="h2" sx={{ fontFamily: display, fontWeight: 400, fontSize: { xs: '1.65rem', md: '2.2rem' }, color: primaryText, mb: 1 }}>
            Use my existing computer
          </Typography>
          <Typography sx={{ color: secondaryText, maxWidth: 640, lineHeight: 1.65, mb: 2.5 }}>
            Runs on Linux, macOS, or Windows with Node.js. Opens the same Zoth workspace locally on loopback with access to local models, CLI tools, and project bundles.
          </Typography>

          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1.5 }}>
            {INSTALL_COMMANDS.map((item, i) => (
              <Button
                key={item.id}
                size="small"
                variant={cmdIdx === i ? 'contained' : 'outlined'}
                onClick={() => setCmdIdx(i)}
                sx={{
                  minHeight: 36,
                  textTransform: 'none',
                  fontFamily: mono,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  bgcolor: cmdIdx === i ? (isDark ? '#D4AF37' : '#101828') : 'transparent',
                  color: cmdIdx === i ? (isDark ? '#08080B' : '#FFFFFF') : primaryText,
                  borderColor: borderCol,
                }}
              >
                {item.label}
              </Button>
            ))}
          </Box>

          <Box
            sx={{
              p: 1.75,
              borderRadius: 2,
              bgcolor: codeBg,
              border: `1px solid ${borderCol}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1.5,
              flexWrap: 'wrap',
              mb: 1.25,
            }}
          >
            <Box
              component="code"
              sx={{
                fontFamily: mono,
                fontSize: { xs: '0.8rem', md: '0.9rem' },
                color: primaryText,
                wordBreak: 'break-all',
              }}
            >
              {activeCmd.cmd}
            </Box>
            <Button
              size="small"
              variant="outlined"
              startIcon={copied ? <CheckIcon /> : <ContentCopyIcon />}
              onClick={() => copy(activeCmd.cmd)}
              sx={{ minHeight: 38, textTransform: 'none', fontFamily: mono, fontSize: '0.72rem', color: gold, borderColor: borderCol }}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </Box>

          <Typography sx={{ fontSize: '0.82rem', color: secondaryText, mb: 2.5 }}>
            {activeCmd.desc}
          </Typography>

          <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
            <Button
              component={RouterLink}
              to="/projects"
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              sx={{
                minHeight: 44,
                px: 2.5,
                textTransform: 'none',
                fontWeight: 700,
                bgcolor: isDark ? '#D4AF37' : '#101828',
                color: isDark ? '#08080B' : '#FFFFFF',
              }}
            >
              Open in Browser First
            </Button>
            <Button
              component={RouterLink}
              to="/tools"
              variant="outlined"
              sx={{ minHeight: 44, px: 2.5, textTransform: 'none', fontWeight: 700, color: primaryText, borderColor: borderCol }}
            >
              Browse Tools
            </Button>
          </Box>
        </SovereignCard>

        {/* SECONDARY OPTIONS */}
        <Grid container spacing={3}>
          <Grid xs={12} md={4}>
            <SovereignCard sx={{ p: 3, height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5, display: 'flex', flexDirection: 'column' }}>
              <MemoryIcon sx={{ color: gold, mb: 1.5 }} />
              <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, color: gold, letterSpacing: '0.14em', mb: 0.75 }}>
                WORKSTATION · ZOTHOS
              </Typography>
              <Typography variant="h3" sx={{ fontFamily: display, fontWeight: 400, fontSize: '1.5rem', color: primaryText, mb: 1 }}>
                Boot a dedicated workstation
              </Typography>
              <Typography sx={{ fontSize: '0.88rem', color: secondaryText, lineHeight: 1.65, mb: 2.5, flex: 1 }}>
                A persistent Debian Linux desktop pre-wired with Zoth, local inference, security utilities, and system-level automation out of the box.
              </Typography>
              <Divider sx={{ mb: 2, borderColor: borderCol }} />
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button component={RouterLink} to="/zoth-os" size="small" variant="contained" sx={{ minHeight: 40, textTransform: 'none', fontWeight: 700, bgcolor: isDark ? '#D4AF37' : '#101828', color: isDark ? '#08080B' : '#FFFFFF' }}>
                  Details
                </Button>
                <Button href="https://zothos.nullai.tech" target="_blank" rel="noopener noreferrer" size="small" variant="outlined" endIcon={<OpenInNewIcon />} sx={{ minHeight: 40, textTransform: 'none', color: primaryText, borderColor: borderCol }}>
                  Downloads
                </Button>
              </Box>
            </SovereignCard>
          </Grid>

          <Grid xs={12} md={4}>
            <SovereignCard sx={{ p: 3, height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5, display: 'flex', flexDirection: 'column' }}>
              <UsbIcon sx={{ color: isDark ? '#34D399' : '#047857', mb: 1.5 }} />
              <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, color: isDark ? '#34D399' : '#047857', letterSpacing: '0.14em', mb: 0.75 }}>
                PORTABLE · ZOTHOS LITE
              </Typography>
              <Typography variant="h3" sx={{ fontFamily: display, fontWeight: 400, fontSize: '1.5rem', color: primaryText, mb: 1 }}>
                Start a temporary USB session
              </Typography>
              <Typography sx={{ fontSize: '0.88rem', color: secondaryText, lineHeight: 1.65, mb: 2.5, flex: 1 }}>
                RAM-only session by default. No automatic history, account linking, or background sync. Bring projects in and out with explicit bundle export.
              </Typography>
              <Divider sx={{ mb: 2, borderColor: borderCol }} />
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button component={RouterLink} to="/tools/zothos-lite" size="small" variant="contained" sx={{ minHeight: 40, textTransform: 'none', fontWeight: 700, bgcolor: isDark ? '#34D399' : '#047857', color: isDark ? '#061510' : '#FFFFFF' }}>
                  Details
                </Button>
                <Button href="https://zothos-lite.nullai.tech" target="_blank" rel="noopener noreferrer" size="small" variant="outlined" endIcon={<OpenInNewIcon />} sx={{ minHeight: 40, textTransform: 'none', color: primaryText, borderColor: borderCol }}>
                  USB Image
                </Button>
              </Box>
            </SovereignCard>
          </Grid>

          <Grid xs={12} md={4}>
            <SovereignCard sx={{ p: 3, height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5, display: 'flex', flexDirection: 'column' }}>
              <PublicIcon sx={{ color: isDark ? '#38BDF8' : '#0369A1', mb: 1.5 }} />
              <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, color: isDark ? '#38BDF8' : '#0369A1', letterSpacing: '0.14em', mb: 0.75 }}>
                OPTIONAL · DEVICES &amp; NETWORK
              </Typography>
              <Typography variant="h3" sx={{ fontFamily: display, fontWeight: 400, fontSize: '1.5rem', color: primaryText, mb: 1 }}>
                Connect devices privately
              </Typography>
              <Typography sx={{ fontSize: '0.88rem', color: secondaryText, lineHeight: 1.65, mb: 2.5, flex: 1 }}>
                Add encrypted ZothNet networking, mobile companions, spatial desktop streaming, or FieldKit physical AI integration — strictly opt-in.
              </Typography>
              <Divider sx={{ mb: 2, borderColor: borderCol }} />
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button component={RouterLink} to="/devices" size="small" variant="contained" sx={{ minHeight: 40, textTransform: 'none', fontWeight: 700, bgcolor: isDark ? '#38BDF8' : '#0369A1', color: isDark ? '#06131F' : '#FFFFFF' }}>
                  Devices &amp; Network
                </Button>
                <Button href="https://zothnet.nullai.tech" target="_blank" rel="noopener noreferrer" size="small" variant="outlined" endIcon={<OpenInNewIcon />} sx={{ minHeight: 40, textTransform: 'none', color: primaryText, borderColor: borderCol }}>
                  ZothNet
                </Button>
              </Box>
            </SovereignCard>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}

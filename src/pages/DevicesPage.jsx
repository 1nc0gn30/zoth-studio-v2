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
import { Link as RouterLink } from 'react-router-dom';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import HubIcon from '@mui/icons-material/Hub';
import DevicesIcon from '@mui/icons-material/Devices';
import SecurityIcon from '@mui/icons-material/Security';
import ViewInArIcon from '@mui/icons-material/ViewInAr';

import { HeroReveal, HeroItem, GlowLine } from '../components/MotionReveal';
import { SovereignCard } from '../components/sovereign';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
const display = '"Celtic Garamond", Georgia, "Times New Roman", serif';

const DEVICE_SURFACES = [
  {
    group: 'Networking (Opt-In)',
    icon: HubIcon,
    accent: '#38BDF8',
    items: [
      {
        name: 'ZothNet',
        legacy: 'Formerly standalone product',
        mode: 'Local install / APK',
        desc: 'Encrypted peer-to-peer mesh networking and private transport. Never shares files or state unless you explicitly enable it.',
        route: '/tools/zothnet',
        external: 'https://zothnet.nullai.tech',
      },
      {
        name: 'Zoth Relay',
        legacy: 'Loopback relay bridge',
        mode: 'Local daemon',
        desc: 'Authenticated signal bridge connecting your authorized devices and agent sessions without centralized cloud brokers.',
        route: '/bridges',
      },
    ],
  },
  {
    group: 'Dedicated & Portable Environments',
    icon: SecurityIcon,
    accent: '#34D399',
    items: [
      {
        name: 'Workstation Mode',
        legacy: 'ZothOS',
        mode: 'Bootable Linux OS',
        desc: 'Persistent Debian workstation pre-configured with Zoth, local inference, and system automation.',
        route: '/zoth-os',
        external: 'https://zothos.nullai.tech',
      },
      {
        name: 'Temporary USB Mode',
        legacy: 'ZothOS Lite',
        mode: 'RAM-only Live USB',
        desc: 'Portable session with zero automatic history, account linking, or background sync. Export bundles explicitly.',
        route: '/tools/zothos-lite',
        external: 'https://zothos-lite.nullai.tech',
      },
    ],
  },
  {
    group: 'Mobile, Spatial & Physical AI',
    icon: ViewInArIcon,
    accent: '#D4AF37',
    items: [
      {
        name: 'Spatial Desk',
        legacy: 'Zoth VR Desk',
        mode: 'Meta Quest 3 / 3S',
        desc: 'Stream your desktop into a spatial workspace with hand tracking and low-latency decoding.',
        external: 'https://github.com/1nc0gn30/zoth-vr-desk',
      },
      {
        name: 'Pixel Cast & Companion',
        legacy: 'Mobile display tools',
        mode: 'Android / Browser',
        desc: 'Mirror, inspect, and control supported mobile devices from your Zoth workspace.',
        route: '/tools/pixel-cast',
      },
      {
        name: 'FieldKit Standard',
        legacy: 'Physical AI open spec',
        mode: 'Open standard',
        desc: 'Optional open standard for smart glasses and physical AI integration — never required to use Zoth.',
        external: 'https://nullai.tech/fieldkit',
      },
      {
        name: 'Vision & Glasses Tools',
        legacy: 'Zela & Vision Gesture',
        mode: 'Browser / Companion',
        desc: 'Gesture control experiments and smart-glasses configuration guides inside Zoth.',
        route: '/tools/vision-gesture-control',
      },
    ],
  },
];

export default function DevicesPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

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
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 2.5, mb: 1.25 }}>
              <DevicesIcon sx={{ fontSize: '1rem', color: gold }} />
              <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.2em', color: gold, textTransform: 'uppercase' }}>
                Zoth · Devices &amp; Network
              </Typography>
            </Box>
          </HeroItem>
          <HeroItem>
            <Typography
              variant="h1"
              sx={{
                fontFamily: display,
                fontWeight: 400,
                fontSize: { xs: '2.2rem', md: '3.1rem' },
                lineHeight: 1.06,
                color: primaryText,
                mb: 1.25,
                maxWidth: 740,
              }}
            >
              One workspace across your{' '}
              <Box component="span" sx={{ color: gold }}>
                computers, phones, and network.
              </Box>
            </Typography>
            <Typography sx={{ color: secondaryText, maxWidth: 640, lineHeight: 1.65, mb: 4 }}>
              Networking and device pairing are always explicit and opt-in. Nothing leaves this browser or connects to another device unless you turn it on.
            </Typography>
          </HeroItem>
        </HeroReveal>

        {DEVICE_SURFACES.map((section) => {
          const Icon = section.icon;
          const accent = isDark ? section.accent : gold;
          return (
            <Box key={section.group} sx={{ mb: 5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Icon sx={{ fontSize: '1.1rem', color: accent }} />
                <Typography sx={{ fontFamily: mono, fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: primaryText }}>
                  {section.group}
                </Typography>
              </Box>

              <Grid container spacing={2.5}>
                {section.items.map((item) => (
                  <Grid xs={12} md={6} key={item.name}>
                    <SovereignCard sx={{ p: 2.75, height: '100%', bgcolor: panelBg, border: `1px solid ${borderCol}`, borderRadius: 2.5, display: 'flex', flexDirection: 'column' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                        <Box>
                          <Typography variant="h3" sx={{ fontFamily: display, fontWeight: 400, fontSize: '1.45rem', color: primaryText, lineHeight: 1.15 }}>
                            {item.name}
                          </Typography>
                          <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', color: gold }}>
                            {item.legacy}
                          </Typography>
                        </Box>
                        <Chip size="small" label={item.mode} sx={{ fontFamily: mono, fontSize: '0.65rem', fontWeight: 700, border: `1px solid ${borderCol}`, color: primaryText }} />
                      </Box>

                      <Typography sx={{ fontSize: '0.88rem', color: secondaryText, lineHeight: 1.62, mb: 2.5, flex: 1 }}>
                        {item.desc}
                      </Typography>

                      <Divider sx={{ mb: 1.75, borderColor: borderCol }} />

                      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                        {item.route && (
                          <Button component={RouterLink} to={item.route} size="small" endIcon={<ArrowForwardIcon />} sx={{ textTransform: 'none', fontWeight: 700, color: gold, p: 0, minHeight: 36 }}>
                            Open in Zoth
                          </Button>
                        )}
                        {item.external && (
                          <Button href={item.external} target="_blank" rel="noopener noreferrer" size="small" endIcon={<OpenInNewIcon />} sx={{ textTransform: 'none', fontWeight: 600, color: secondaryText, p: 0, minHeight: 36 }}>
                            Dedicated site
                          </Button>
                        )}
                      </Box>
                    </SovereignCard>
                  </Grid>
                ))}
              </Grid>
            </Box>
          );
        })}
      </Container>
    </Box>
  );
}

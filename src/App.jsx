import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Box, ThemeProvider, CssBaseline, useTheme, createTheme } from '@mui/material';
import { theme as lightTheme, darkTheme } from './theme';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import ToolsPage from './pages/ToolsPage';
import ArsenalPage from './pages/ArsenalPage';
import WorkstationsPage from './pages/WorkstationsPage';
import RealToolWorkspacePage from './pages/RealToolWorkspacePage';
import ShortcutsHelp from './components/ShortcutsHelp';
import ErrorBoundary from './components/ErrorBoundary';
import SEO from './components/SEO';
import Footer from './components/Footer';
import { IntroDirector, PageStage } from './motion/IntroDirector';
import { RealityProvider, useReality } from './context/RealityContext';
import RealityBackgroundCanvas from './components/RealityBackgroundCanvas';

const SwarmPage = lazy(() => import('./pages/SwarmPage'));
const AutoBotShowcasePage = lazy(() => import('./pages/AutoBotShowcasePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const SwarmShowcasePage = lazy(() => import('./pages/SwarmShowcasePage'));
const WebGenPage = lazy(() => import('./pages/WebGenPage'));
const WebGenShowcasePage = lazy(() => import('./pages/WebGenShowcasePage'));
const HexStrikePage = lazy(() => import('./pages/HexStrikePage'));
const HexStrikeShowcasePage = lazy(() => import('./pages/HexStrikeShowcasePage'));
const ZothOSPage = lazy(() => import('./pages/ZothOSPage'));
const ZothOSShowcasePage = lazy(() => import('./pages/ZothOSShowcasePage'));
const MemoryPage = lazy(() => import('./pages/MemoryPage'));
const MemoryShowcasePage = lazy(() => import('./pages/MemoryShowcasePage'));
const DocsPage = lazy(() => import('./pages/DocsPage'));
const AdytumPage = lazy(() => import('./pages/AdytumPage'));
const AdytumShowcasePage = lazy(() => import('./pages/AdytumShowcasePage'));
const MathPillarDetailPage = lazy(() => import('./pages/MathPillarDetailPage'));
const MathPillarsPage = lazy(() => import('./pages/MathPillarsPage'));
const BridgesPage = lazy(() => import('./pages/BridgesPage'));
const ConsensusPage = lazy(() => import('./pages/ConsensusPage'));
const FaqsPage = lazy(() => import('./pages/FaqsPage'));
const AXPage = lazy(() => import('./pages/AXPage'));
const AXShowcasePage = lazy(() => import('./pages/AXShowcasePage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const VoiceStationPage = lazy(() => import('./pages/VoiceStationPage'));
const AgoraPage = lazy(() => import('./pages/AgoraPage'));
const VaelorPage = lazy(() => import('./pages/VaelorPage'));
const UiKitPage = lazy(() => import('./pages/UiKitPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const GetZothPage = lazy(() => import('./pages/GetZothPage'));
const DevicesPage = lazy(() => import('./pages/DevicesPage'));
const BrandPage = lazy(() => import('./pages/BrandPage'));

function RouteFallback() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  return (
    <Box
      sx={{
        flex: 1,
        minHeight: '50vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          border: `2px solid ${dark ? 'rgba(212, 175, 55, 0.2)' : 'rgba(122, 88, 8, 0.2)'}`,
          borderTopColor: dark ? '#D4AF37' : '#7A5808',
          animation: 'zoth-spin 0.9s linear infinite',
        }}
      />
      <Box
        sx={{
          fontFamily: '"JetBrains Mono", monospace',
          fontSize: '0.7rem',
          letterSpacing: '0.18em',
          color: dark ? '#D4AF37' : '#7A5808',
          textTransform: 'uppercase',
        }}
      >
        Loading Specification
      </Box>
    </Box>
  );
}

const STORAGE_KEY = 'zoth-studio-theme';

function getInitialMode() {
  try {
    const params = new URLSearchParams(window.location.search);
    const urlTheme = params.get('theme');
    if (urlTheme === 'light' || urlTheme === 'dark') return urlTheme;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (e) {
    /* ignore */
  }
  return 'light';
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }, [pathname]);

  return null;
}

function AppShell({ mode, onToggleTheme }) {
  const { pathname: routePath } = useLocation();
  const theme = useTheme();
  const { reality } = useReality();

  return (
    <IntroDirector>
      <RealityBackgroundCanvas />
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: 'transparent',
          color: theme.palette.text.primary,
          position: 'relative',
          zIndex: 2,
          '& .text-gradient-gold': {
            backgroundImage:
              theme.palette.mode === 'dark'
                ? `linear-gradient(135deg, ${reality.accent} 0%, ${reality.accentSoft} 50%, ${reality.accent} 100%)`
                : 'linear-gradient(135deg, #6E4B00 0%, #8A6508 50%, #5C3E00 100%)',
          },
          '& .section-kicker': {
            color: theme.palette.mode === 'dark' ? reality.accent : '#7A5808',
          },
        }}
      >
        <ScrollToTop />
        <SEO />
        <Navbar mode={mode} onToggleTheme={onToggleTheme} />
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
            zIndex: 2,
            minWidth: 0,
            overflowX: 'clip',
            '& > .MuiContainer-root, & > .page-stage > .MuiContainer-root': {
              flex: 1,
              width: '100%',
              minWidth: 0,
            },
            '& > .page-stage': {
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              minWidth: 0,
            },
          }}
        >
          <PageStage>
            <ErrorBoundary key={routePath}>
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/app" element={<Navigate to="/projects" replace />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/get" element={<GetZothPage />} />
                  <Route path="/devices" element={<DevicesPage />} />
                  <Route path="/brand" element={<BrandPage />} />
                  <Route path="/arsenal" element={<ArsenalPage />} />
                  <Route path="/adytum" element={<AdytumShowcasePage />} />
                  <Route path="/adytum/docs" element={<AdytumPage />} />
                  <Route path="/swarm" element={<SwarmShowcasePage />} />
                  <Route path="/swarm/docs" element={<SwarmPage />} />
                  <Route path="/autobot" element={<AutoBotShowcasePage />} />
                  <Route path="/voice" element={<VoiceStationPage />} />
                  <Route path="/bridges" element={<BridgesPage />} />
                  <Route path="/tools" element={<ToolsPage />} />
                  <Route path="/workstations" element={<WorkstationsPage />} />
                  <Route path="/workstations/:workstationId" element={<RealToolWorkspacePage />} />
                  <Route path="/templates" element={<Navigate to="/arsenal" replace />} />
                  <Route path="/tools/:toolId" element={<RealToolWorkspacePage />} />
                  <Route path="/memory" element={<MemoryShowcasePage />} />
                  <Route path="/memory/docs" element={<MemoryPage />} />
                  <Route path="/consensus" element={<ConsensusPage />} />
                  <Route path="/arena" element={<Navigate to="/workstations/consensus" replace />} />
                  <Route path="/webgen" element={<Navigate to="/tools/zoth-bolt" replace />} />
                  <Route path="/webgen/docs" element={<WebGenPage />} />
                  <Route path="/hexstrike" element={<HexStrikeShowcasePage />} />
                  <Route path="/hexstrike/docs" element={<HexStrikePage />} />
                  <Route path="/zothos" element={<Navigate to="/zoth-os" replace />} />
                  <Route path="/zoth-os" element={<ZothOSShowcasePage />} />
                  <Route path="/zoth-os/docs" element={<ZothOSPage />} />
                  <Route path="/docs" element={<DocsPage />} />
                  <Route path="/docs/math/:pillarId" element={<MathPillarDetailPage />} />
                  <Route path="/docs/math" element={<MathPillarsPage />} />
                  <Route path="/math-pillars" element={<Navigate to="/docs/math" replace />} />
                  <Route path="/faqs" element={<FaqsPage />} />
                  <Route path="/ax" element={<AXShowcasePage />} />
                  <Route path="/ax/docs" element={<AXPage />} />
                  <Route path="/gallery" element={<GalleryPage />} />
                  <Route path="/agora" element={<AgoraPage />} />
                  <Route path="/vaelor" element={<VaelorPage />} />
                  <Route path="/ui-kit" element={<UiKitPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
                <ShortcutsHelp />
              </Suspense>
            </ErrorBoundary>
          </PageStage>
        </Box>
        <Footer />
      </Box>
    </IntroDirector>
  );
}

function RealityThemedApp({ mode, onToggleTheme }) {
  const { reality } = useReality();
  const isDark = mode === 'dark';

  const activeTheme = useMemo(() => {
    const base = isDark ? darkTheme : lightTheme;
    return createTheme(base, {
      palette: {
        primary: {
          main: isDark ? reality.accent : '#101828',
          light: reality.accentSoft,
          dark: '#0B0F19',
        },
        background: {
          default: isDark ? reality.bgDark : '#FAF8F3',
          paper: isDark ? reality.cardBgDark : '#FFFFFF',
        },
      },
      shape: {
        borderRadius: parseInt(reality.cardRadius, 10) || 10,
      },
    });
  }, [isDark, reality]);

  useEffect(() => {
    const bg = isDark ? reality.bgDark : '#FAF8F3';
    const fg = isDark ? '#F5F1E6' : '#101828';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.documentElement.style.setProperty('--zoth-page-bg', bg);
    document.documentElement.style.setProperty('--zoth-page-fg', fg);
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
    document.body.style.color = fg;
  }, [isDark, reality]);

  return (
    <ThemeProvider theme={activeTheme}>
      <CssBaseline />
      <AppShell mode={mode} onToggleTheme={onToggleTheme} />
    </ThemeProvider>
  );
}

export default function App() {
  const [mode, setMode] = useState(getInitialMode);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch (e) {
      /* ignore */
    }
  }, [mode]);

  useEffect(() => {
    const preloader = document.getElementById('zoth-preloader');
    if (preloader) {
      preloader.classList.add('fade-out');
      const timer = setTimeout(() => {
        if (preloader.parentNode) {
          preloader.parentNode.removeChild(preloader);
        }
      }, 360);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleToggleTheme = () => {
    setMode((m) => (m === 'dark' ? 'light' : 'dark'));
  };

  return (
    <RealityProvider>
      <RealityThemedApp mode={mode} onToggleTheme={handleToggleTheme} />
    </RealityProvider>
  );
}

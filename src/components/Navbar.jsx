import React, { useState, useEffect } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  Chip,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Divider,
  Menu,
  MenuItem,
  Dialog,
  DialogContent,
  InputBase,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';

import ZothLogo from './ZothLogo';
import { microTools } from '../data/toolsData';
import { workstations } from '../data/workstations';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';

const primaryNav = [
  { label: 'Projects', path: '/projects' },
  { label: 'Tools', path: '/tools' },
  { label: 'Agents', path: '/swarm' },
  { label: 'Devices', path: '/devices' },
];

const moreSystemItems = [
  { label: 'Get Zoth', path: '/get', desc: 'Use your computer, boot a workstation, or start a USB session' },
  { label: 'Memory & Recall', path: '/memory', desc: 'Project history, Chronicle Vault & Neuro-Memory' },
  { label: 'AutoBot', path: '/autobot', desc: 'Context governor & specialist bot studio' },
  { label: 'Full Arsenal', path: '/arsenal', desc: 'Browse the complete tool directory' },
  { label: 'Workstations', path: '/workstations', desc: 'Dedicated cockpits & system modules' },
  { label: 'Network (ZothNet)', path: '/tools/zothnet', desc: 'Optional encrypted peer-to-peer networking' },
  { label: 'Build Apps (Bolt)', path: '/tools/zoth-bolt', desc: 'Local full-stack AI app builder' },
  { label: 'Security (HexStrike)', path: '/hexstrike', desc: 'Defensive audit & recon suite' },
  { label: 'Planning (Adytum)', path: '/adytum', desc: 'Architectural spec & invariant planner' },
  { label: 'Consensus', path: '/consensus', desc: 'Multi-model verification & quorum' },
  { label: 'Labs & Agora', path: '/agora', desc: 'Experimental agent worlds & discourse' },
  { label: 'Voice Station', path: '/voice', desc: 'Local speech & voice channels' },
  { label: 'Brand Kit', path: '/brand', desc: 'Official Zoth logos, colors & downloads' },
];

const docsMenuItems = [
  { label: 'Documentation', path: '/docs', desc: 'Guides, architecture & local setup' },
  { label: 'UI Kit (@zoth/ui)', path: '/ui-kit', desc: 'Shared components & project scaffolder' },
  { label: 'Six Math Pillars', path: '/docs/math', desc: 'Formal foundations & interactive labs' },
  { label: 'AX Protocol', path: '/ax', desc: 'Machine-readable agent discovery' },
  { label: 'FAQs', path: '/faqs', desc: 'Privacy, local execution & downloads' },
];

const ecosystemExternalItems = [
  { label: 'NullAI (Company & Lab)', href: 'https://nullai.tech' },
  { label: 'ZothOS Workstation', href: 'https://zothos.nullai.tech' },
  { label: 'ZothOS Lite (USB)', href: 'https://zothos-lite.nullai.tech' },
  { label: 'ZothNet Networking', href: 'https://zothnet.nullai.tech' },
  { label: 'Zoth Civilization (Labs)', href: 'https://zoth-civilization.netlify.app' },
  { label: 'FieldKit Standard', href: 'https://nullai.tech/fieldkit' },
];

// Legacy product name aliases so search always finds the right home inside Zoth
const LEGACY_SEARCH_ALIASES = [
  { terms: 'zoth studio workspace app home', label: 'Zoth Workspace (formerly Zoth Studio)', sub: 'Projects & browser tools', path: '/projects' },
  { terms: 'zothos workstation linux os debian', label: 'Workstation Mode (ZothOS)', sub: 'Bootable Debian workstation', path: '/zoth-os' },
  { terms: 'zothos lite usb portable amnesic toram', label: 'Temporary USB Mode (ZothOS Lite)', sub: 'RAM-only portable session', path: '/tools/zothos-lite' },
  { terms: 'zothnet mesh network relay privacy', label: 'Network (ZothNet)', sub: 'Opt-in encrypted networking inside Devices', path: '/devices' },
  { terms: 'autobot bot os hermes cursorz agents', label: 'Agents (AutoBot & Swarm)', sub: 'Choose assistants & manage permissions', path: '/autobot' },
  { terms: 'chronicle vault neuro memory recall history', label: 'Memory (Chronicle & Neuro-Memory)', sub: 'Project history & recall', path: '/memory' },
  { terms: 'bolt webgen app builder website', label: 'Zoth Bolt (formerly WebGen)', sub: 'Local full-stack app builder', path: '/tools/zoth-bolt' },
  { terms: 'civilization labs experimental', label: 'Labs (Zoth Civilization)', sub: 'Optional experimental worlds', path: '/agora' },
  { terms: 'logo brand kit svg icon download', label: 'Official Zoth Brand Kit', sub: 'Logos, app icons & palette', path: '/brand' },
  { terms: 'get download install npx', label: 'Get Zoth', sub: 'Computer · Workstation · USB', path: '/get' },
  { terms: 'fieldkit spatial desk vr quest glasses pixel cast', label: 'Devices & Spatial (FieldKit, Spatial Desk)', sub: 'Supported displays & companions', path: '/devices' },
];

export default function Navbar({ onToggleTheme }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreAnchor, setMoreAnchor] = useState(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const location = useLocation();
  const navigate = useNavigate();
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';

  const gold = dark ? '#D4AF37' : '#7A5808';
  const primaryText = dark ? '#F5F1E6' : '#101828';
  const mutedText = dark ? '#9CA3AF' : '#475467';
  const borderCol = dark ? 'rgba(245, 241, 230, 0.12)' : 'rgba(16, 24, 40, 0.11)';
  const surfaceBg = dark ? 'rgba(8, 8, 11, 0.92)' : 'rgba(250, 248, 243, 0.94)';

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const q = searchQuery.trim().toLowerCase();

  const filteredAliases = q
    ? LEGACY_SEARCH_ALIASES.filter(
        (a) => a.terms.includes(q) || a.label.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q),
      ).slice(0, 5)
    : LEGACY_SEARCH_ALIASES.slice(0, 4);

  const filteredTools = microTools
    .filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)),
    )
    .slice(0, 7);

  const filteredWorkstations = workstations
    .filter(
      (w) =>
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.band.toLowerCase().includes(q),
    )
    .slice(0, 4);

  const handleSelectRoute = (path) => {
    setPaletteOpen(false);
    setSearchQuery('');
    navigate(path);
  };

  const isMoreActive = [...moreSystemItems, ...docsMenuItems].some(
    (item) => location.pathname === item.path || location.pathname.startsWith(`${item.path}/`),
  );

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        top: 0,
        zIndex: 1100,
        bgcolor: surfaceBg,
        color: primaryText,
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${borderCol}`,
      }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ justifyContent: 'space-between', height: 68, gap: 1 }}>
          {/* Official Zoth Brand Lockup */}
          <Box
            component={RouterLink}
            to="/"
            aria-label="Zoth home"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              textDecoration: 'none',
              color: primaryText,
              flexShrink: 0,
              minHeight: 44,
            }}
          >
            <ZothLogo variant="lockup" height={26} alt="Zoth" />
            <Box
              component="span"
              sx={{
                display: { xs: 'none', sm: 'inline-block' },
                fontFamily: mono,
                fontSize: '0.62rem',
                fontWeight: 600,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: mutedText,
                pl: 1,
                borderLeft: `1px solid ${borderCol}`,
                lineHeight: 1,
              }}
            >
              by NullAI
            </Box>
          </Box>

          {/* Desktop Navigation */}
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center', gap: 0.5 }}>
            {primaryNav.map((item) => {
              const active =
                location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
              return (
                <Button
                  key={item.path}
                  component={RouterLink}
                  to={item.path}
                  sx={{
                    color: active ? primaryText : mutedText,
                    fontWeight: active ? 800 : 600,
                    fontSize: '0.86rem',
                    textTransform: 'none',
                    whiteSpace: 'nowrap',
                    px: 1.4,
                    py: 0.65,
                    borderRadius: 1.5,
                    bgcolor: active ? (dark ? 'rgba(212,175,55,0.14)' : 'rgba(16,24,40,0.06)') : 'transparent',
                    '&:hover': {
                      color: primaryText,
                      bgcolor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(16,24,40,0.04)',
                    },
                  }}
                >
                  {item.label}
                </Button>
              );
            })}

            <Button
              onClick={(e) => setMoreAnchor(e.currentTarget)}
              endIcon={<KeyboardArrowDownIcon sx={{ fontSize: '1rem !important' }} />}
              sx={{
                color: isMoreActive ? primaryText : mutedText,
                fontWeight: isMoreActive ? 800 : 600,
                fontSize: '0.86rem',
                textTransform: 'none',
                whiteSpace: 'nowrap',
                px: 1.4,
                py: 0.65,
                borderRadius: 1.5,
                bgcolor: isMoreActive ? (dark ? 'rgba(212,175,55,0.14)' : 'rgba(16,24,40,0.06)') : 'transparent',
                '&:hover': {
                  color: primaryText,
                  bgcolor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(16,24,40,0.04)',
                },
              }}
            >
              More
            </Button>
          </Box>

          {/* Right Controls */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.85, flexShrink: 0 }}>
            <Button
              size="small"
              onClick={() => setPaletteOpen(true)}
              startIcon={<SearchIcon sx={{ fontSize: '1rem !important', color: mutedText }} />}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                color: mutedText,
                border: `1px solid ${borderCol}`,
                bgcolor: dark ? '#0D0F16' : '#FFFFFF',
                borderRadius: 1.5,
                px: 1.35,
                py: 0.55,
                minHeight: 38,
                fontSize: '0.75rem',
                fontFamily: mono,
                textTransform: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                '&:hover': { borderColor: gold, color: primaryText },
              }}
            >
              Search ⌘K
            </Button>

            <IconButton
              size="small"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search Zoth (⌘K)"
              sx={{
                display: { xs: 'inline-flex', sm: 'none' },
                color: primaryText,
                border: `1px solid ${borderCol}`,
                borderRadius: 1.5,
                minWidth: 44,
                minHeight: 44,
              }}
            >
              <SearchIcon fontSize="small" />
            </IconButton>

            <Button
              size="small"
              variant="contained"
              component={RouterLink}
              to="/get"
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                bgcolor: dark ? '#D4AF37' : '#101828',
                color: dark ? '#08080B' : '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.8rem',
                textTransform: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                px: 1.8,
                minHeight: 38,
                borderRadius: 1.5,
                '&:hover': { bgcolor: dark ? '#E5C158' : '#1E293B' },
              }}
            >
              Get Zoth
            </Button>

            <IconButton
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={onToggleTheme}
              sx={{
                color: primaryText,
                border: `1px solid ${borderCol}`,
                bgcolor: dark ? '#0D0F16' : '#FFFFFF',
                borderRadius: 1.5,
                minWidth: { xs: 44, sm: 38 },
                minHeight: { xs: 44, sm: 38 },
                '&:hover': { borderColor: gold },
              }}
            >
              {dark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
            </IconButton>

            <IconButton
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              sx={{
                display: { xs: 'inline-flex', lg: 'none' },
                color: primaryText,
                border: `1px solid ${borderCol}`,
                borderRadius: 1.5,
                minWidth: 44,
                minHeight: 44,
              }}
            >
              <MenuIcon fontSize="small" />
            </IconButton>
          </Box>
        </Toolbar>
      </Container>

      {/* More Dropdown */}
      <Menu
        anchorEl={moreAnchor}
        open={Boolean(moreAnchor)}
        onClose={() => setMoreAnchor(null)}
        PaperProps={{
          elevation: 0,
          sx: {
            mt: 1,
            width: 360,
            maxWidth: 'calc(100vw - 24px)',
            maxHeight: '82vh',
            p: 1,
            borderRadius: 2,
            bgcolor: dark ? '#0E1017' : '#FFFFFF',
            border: `1px solid ${borderCol}`,
            boxShadow: dark ? '0 16px 40px rgba(0,0,0,0.65)' : '0 12px 32px rgba(16,24,40,0.1)',
          },
        }}
      >
        <Typography
          sx={{
            px: 1.5,
            py: 0.75,
            fontFamily: mono,
            fontSize: '0.66rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: gold,
          }}
        >
          Inside Zoth
        </Typography>
        {moreSystemItems.map((item) => (
          <MenuItem
            key={item.path}
            component={RouterLink}
            to={item.path}
            onClick={() => setMoreAnchor(null)}
            sx={{ borderRadius: 1.5, py: 0.75, px: 1.5, display: 'block' }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, color: primaryText }}>
              {item.label}
            </Typography>
            <Typography variant="caption" sx={{ color: mutedText, display: 'block', whiteSpace: 'normal' }}>
              {item.desc}
            </Typography>
          </MenuItem>
        ))}

        <Divider sx={{ my: 1, borderColor: borderCol }} />

        <Typography
          sx={{
            px: 1.5,
            py: 0.75,
            fontFamily: mono,
            fontSize: '0.66rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: gold,
          }}
        >
          Docs &amp; Standards
        </Typography>
        {docsMenuItems.map((item) => (
          <MenuItem
            key={item.path}
            component={RouterLink}
            to={item.path}
            onClick={() => setMoreAnchor(null)}
            sx={{ borderRadius: 1.5, py: 0.75, px: 1.5, display: 'block' }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, color: primaryText }}>
              {item.label}
            </Typography>
            <Typography variant="caption" sx={{ color: mutedText, display: 'block', whiteSpace: 'normal' }}>
              {item.desc}
            </Typography>
          </MenuItem>
        ))}

        <Divider sx={{ my: 1, borderColor: borderCol }} />

        <Typography
          sx={{
            px: 1.5,
            py: 0.75,
            fontFamily: mono,
            fontSize: '0.66rem',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: gold,
          }}
        >
          NullAI &amp; Standalone Downloads
        </Typography>
        {ecosystemExternalItems.map((item) => (
          <MenuItem
            key={item.href}
            component="a"
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMoreAnchor(null)}
            sx={{ borderRadius: 1.5, py: 0.7, px: 1.5, display: 'flex', justifyContent: 'space-between', gap: 1 }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.82rem', color: primaryText }}>
              {item.label}
            </Typography>
            <OpenInNewIcon sx={{ fontSize: '0.8rem', color: gold, flexShrink: 0 }} />
          </MenuItem>
        ))}
      </Menu>

      {/* Universal Command Palette (⌘K) — understands old product names */}
      <Dialog
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          elevation: 0,
          sx: {
            bgcolor: dark ? '#0D0F16' : '#FFFFFF',
            border: `1px solid ${borderCol}`,
            borderRadius: 2.5,
          },
        }}
      >
        <DialogContent sx={{ p: 0 }}>
          <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.25, borderBottom: `1px solid ${borderCol}` }}>
            <SearchIcon sx={{ color: gold }} />
            <InputBase
              autoFocus
              fullWidth
              placeholder="Search Zoth, tools, or old names (ZothOS, Lite, ZothNet, Bolt)…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ color: primaryText, fontSize: '0.95rem' }}
            />
            <IconButton size="small" aria-label="Close search" onClick={() => setPaletteOpen(false)} sx={{ color: mutedText }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          <Box sx={{ maxHeight: 400, overflowY: 'auto', p: 1.25 }}>
            {filteredAliases.length > 0 && (
              <>
                <Typography sx={{ px: 1.5, py: 0.5, fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, color: gold }}>
                  ZOTH AREAS &amp; PRODUCT NAMES
                </Typography>
                <List dense disablePadding>
                  {filteredAliases.map((a) => (
                    <ListItem key={a.label} disablePadding>
                      <ListItemButton onClick={() => handleSelectRoute(a.path)} sx={{ borderRadius: 1.5 }}>
                        <ListItemText
                          primary={a.label}
                          secondary={a.sub}
                          primaryTypographyProps={{ fontWeight: 700, fontSize: '0.88rem', color: primaryText }}
                          secondaryTypographyProps={{ fontFamily: mono, fontSize: '0.7rem', color: mutedText }}
                        />
                        <Chip
                          label="Go"
                          size="small"
                          sx={{
                            height: 20,
                            fontFamily: mono,
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            bgcolor: dark ? 'rgba(212,175,55,0.12)' : '#FAF6EB',
                            color: gold,
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
                <Divider sx={{ my: 1, borderColor: borderCol }} />
              </>
            )}

            <Typography sx={{ px: 1.5, py: 0.5, fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, color: gold }}>
              TOOLS ({filteredTools.length})
            </Typography>
            <List dense disablePadding>
              {filteredTools.map((t) => (
                <ListItem key={t.id} disablePadding>
                  <ListItemButton onClick={() => handleSelectRoute(`/tools/${t.id}`)} sx={{ borderRadius: 1.5 }}>
                    <ListItemText
                      primary={t.name}
                      secondary={t.category}
                      primaryTypographyProps={{ fontWeight: 700, fontSize: '0.88rem', color: primaryText }}
                      secondaryTypographyProps={{ fontFamily: mono, fontSize: '0.7rem', color: mutedText }}
                    />
                    <Chip
                      label="Open"
                      size="small"
                      sx={{
                        height: 20,
                        fontFamily: mono,
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        bgcolor: dark ? 'rgba(212,175,55,0.12)' : '#FAF6EB',
                        color: gold,
                      }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>

            {filteredWorkstations.length > 0 && (
              <>
                <Divider sx={{ my: 1, borderColor: borderCol }} />
                <Typography sx={{ px: 1.5, py: 0.5, fontFamily: mono, fontSize: '0.68rem', fontWeight: 700, color: gold }}>
                  WORKSTATIONS ({filteredWorkstations.length})
                </Typography>
                <List dense disablePadding>
                  {filteredWorkstations.map((w) => (
                    <ListItem key={w.id} disablePadding>
                      <ListItemButton onClick={() => handleSelectRoute(`/workstations/${w.id}`)} sx={{ borderRadius: 1.5 }}>
                        <ListItemText
                          primary={w.name}
                          secondary={w.band}
                          primaryTypographyProps={{ fontWeight: 700, fontSize: '0.86rem', color: primaryText }}
                          secondaryTypographyProps={{ fontFamily: mono, fontSize: '0.7rem', color: mutedText }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              </>
            )}
          </Box>
        </DialogContent>
      </Dialog>

      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        PaperProps={{
          sx: {
            width: 'min(340px, 88vw)',
            bgcolor: dark ? '#0B0D13' : '#FAF8F3',
            borderRight: `1px solid ${borderCol}`,
          },
        }}
      >
        <Box sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
            <ZothLogo variant="lockup" height={24} alt="Zoth" />
            <IconButton
              size="small"
              aria-label="Close drawer"
              onClick={() => setMobileOpen(false)}
              sx={{ color: mutedText, minWidth: 44, minHeight: 44 }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          <Button
            fullWidth
            variant="contained"
            component={RouterLink}
            to="/get"
            onClick={() => setMobileOpen(false)}
            sx={{
              mb: 2,
              minHeight: 44,
              bgcolor: dark ? '#D4AF37' : '#101828',
              color: dark ? '#08080B' : '#FFFFFF',
              fontWeight: 700,
              textTransform: 'none',
            }}
          >
            Get Zoth
          </Button>

          <Divider sx={{ mb: 1.5, borderColor: borderCol }} />

          <Box sx={{ flex: 1, overflowY: 'auto' }}>
            <List dense>
              {[{ label: 'Home', path: '/' }, ...primaryNav, ...moreSystemItems, ...docsMenuItems].map((item) => {
                const selected = location.pathname === item.path;
                return (
                  <ListItem key={item.path} disablePadding>
                    <ListItemButton
                      component={RouterLink}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      selected={selected}
                      sx={{ borderRadius: 1.5, py: 0.9, minHeight: 44 }}
                    >
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{
                          fontWeight: selected ? 800 : 600,
                          color: selected ? gold : primaryText,
                          fontSize: '0.88rem',
                        }}
                      />
                    </ListItemButton>
                  </ListItem>
                );
              })}
            </List>

            <Divider sx={{ my: 1.5, borderColor: borderCol }} />
            <Typography sx={{ px: 1.5, pb: 0.75, fontFamily: mono, fontSize: '0.66rem', fontWeight: 700, color: gold }}>
              NULLAI &amp; DOWNLOADS
            </Typography>
            <List dense>
              {ecosystemExternalItems.map((item) => (
                <ListItem key={item.href} disablePadding>
                  <ListItemButton
                    component="a"
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileOpen(false)}
                    sx={{ borderRadius: 1.5, py: 0.85, minHeight: 44 }}
                  >
                    <ListItemText
                      primary={item.label}
                      primaryTypographyProps={{ fontWeight: 600, color: primaryText, fontSize: '0.84rem' }}
                    />
                    <OpenInNewIcon sx={{ fontSize: '0.8rem', color: gold }} />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>
        </Box>
      </Drawer>
    </AppBar>
  );
}

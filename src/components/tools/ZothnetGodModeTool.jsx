import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { isLocalRuntime } from '../../utils/sovereignRuntime';
import {
  SPHINX_MTU_BYTES,
  SECURITY_SHIELDS,
  PLUGGABLE_TRANSPORTS,
  DEFAULT_ISOLATED_DOMAINS,
  generateEphemeralIdentity,
  buildSphinxCircuit,
  computeChaffProfile,
  isolateDomainStream,
  rotateAllDomainStreams,
  getSecurityShield,
  getPluggableTransport,
} from '../../utils/zothnetMixnetEngine';
import {
  Box,
  Paper,
  Typography,
  Chip,
  Button,
  Stack,
  Slider,
  TextField,
  Tabs,
  Tab,
  Alert,
  IconButton,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Unstable_Grid2 as Grid,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import TerminalIcon from '@mui/icons-material/Terminal';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import RefreshIcon from '@mui/icons-material/Refresh';
import SendIcon from '@mui/icons-material/Send';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import HubIcon from '@mui/icons-material/Hub';
import CloudOffIcon from '@mui/icons-material/CloudOff';
import SecurityIcon from '@mui/icons-material/Security';
import ShieldIcon from '@mui/icons-material/Shield';
import StorageIcon from '@mui/icons-material/Storage';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import AndroidIcon from '@mui/icons-material/Android';
import CodeIcon from '@mui/icons-material/Code';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import LockIcon from '@mui/icons-material/Lock';
import RouterIcon from '@mui/icons-material/Router';
import WavesIcon from '@mui/icons-material/Waves';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import VisibilityIcon from '@mui/icons-material/Visibility';

import SovereignBand from '../sovereign/SovereignBand.jsx';
import { SovereignEyebrow } from '../sovereign/typography.jsx';
import { SovereignSupportBar } from '../sovereign/SovereignPrimitives.jsx';
import { useCopy } from '../sovereign/hooks.js';

const mono = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';

const BUILTIN_APPS = [
  { slug: 'welcome', name: 'ZothNet Portal', desc: 'Onboarding & interactive ping', icon: '⣿' },
  { slug: 'ghost-notes', name: 'Ghost Notes Vault', desc: '1-Bit amnesic scratchpad', icon: '☵' },
  { slug: 'mesh-board', name: 'Mesh Bulletin Board', desc: 'GossipSub #general forum', icon: '◈' },
  { slug: 'storefront', name: 'Sovereign Storefront', desc: 'Merchant bazaar & checkout', icon: '◈' },
  { slug: 'zoth-drive', name: 'ZothDrive Vault', desc: '1,280B CAS chunked vault', icon: '💾' },
  { slug: 'zoth-radio', name: 'ZothRadio Synth', desc: 'Procedural darknet audio', icon: '📻' },
  { slug: 'zoth-chat', name: 'ZothChat E2EE', desc: '3/5-Hop Sphinx burn messenger', icon: '💬' },
  { slug: 'zoth-wallet', name: 'ZothWallet & DAG', desc: 'Feeless Vaelor L1 lattice', icon: '◈' },
  { slug: 'names', name: 'ZNS Sovereign Names', desc: 'Decentralized .zoth domains', icon: '🏷️' },
  { slug: 'zoth-vault', name: 'ZothVault Vault', desc: 'Client-side AES-256 notebook', icon: '🔐' },
  { slug: 'zoth-pub', name: 'ZothPub Press', desc: 'Markdown sovereign press', icon: '¶' },
];

export default function ZothnetGodModeTool() {
  const theme = useTheme();
  const dark = theme.palette.mode === 'dark';
  const gold = dark ? '#D4AF37' : '#B8860B';
  const emerald = dark ? '#00FFA3' : '#059669';
  const sky = dark ? '#38BDF8' : '#0284C7';
  const panelBg = dark ? 'rgba(11, 14, 22, 0.85)' : '#FFFFFF';
  const subPanelBg = dark ? '#070A12' : '#F8F7F3';
  const borderHairline = dark ? 'rgba(255,255,255,0.09)' : 'rgba(16,24,40,0.12)';

  const { copied, copy } = useCopy();

  // ── Mixnet Simulator & Live Anonymity Controller State ──
  const [identity, setIdentity] = useState(() => generateEphemeralIdentity(0));
  const [hopCount, setHopCount] = useState(3);
  const [guardPinned, setGuardPinned] = useState(true);
  const [shieldId, setShieldId] = useState('safer');
  const [transportId, setTransportId] = useState('chacha-obfs4');
  const [chaffIntensity, setChaffIntensity] = useState(140);
  const [isolatedStreams, setIsolatedStreams] = useState(() => {
    const initId = generateEphemeralIdentity(0);
    return rotateAllDomainStreams(
      DEFAULT_ISOLATED_DOMAINS.map((d) => ({ domain: d })),
      {
        hopCount: 3,
        guardPinned: true,
        pinnedGuardId: initId.pinnedGuardId,
        shieldId: 'safer',
        transportId: 'chacha-obfs4',
        epoch: initId.epoch,
      }
    );
  });
  const [focusedDomain, setFocusedDomain] = useState('vault.zoth');
  const [newDomainInput, setNewDomainInput] = useState('');
  const [streamError, setStreamError] = useState(null);
  const [identityNotice, setIdentityNotice] = useState(null);

  // ── Live Local Daemon State (opt-in probe on local runtime so zero ERR_CONNECTION_REFUSED spam) ──
  const [liveStatus, setLiveStatus] = useState(null);
  const [daemonProbing, setDaemonProbing] = useState(false);
  const [daemonMode, setDaemonMode] = useState('sim'); // 'sim' | 'live'

  // ── Secondary Tabs State (Vaelor L1, ZNS, CAS, Apps, CLI) ──
  const [activeTab, setActiveTab] = useState(0);
  const [vaelorAccount, setVaelorAccount] = useState({ balance: 250, frontier: '8a4e91f0c3b27d11e04c2a1b', simulated: true });
  const [sendTo, setSendTo] = useState('');
  const [sendAmount, setSendAmount] = useState('10');
  const [txNotice, setTxNotice] = useState(null);
  const [znsDomain, setZnsDomain] = useState('vault.zoth');
  const [znsResult, setZnsResult] = useState(null);
  const [casInput, setCasInput] = useState('Sphinx 1,280B constant-MTU payload from Zoth Studio v2');
  const [publishedCID, setPublishedCID] = useState(null);

  const canvasRef = useRef(null);

  const activeShield = useMemo(() => getSecurityShield(shieldId), [shieldId]);
  const activeTransport = useMemo(() => getPluggableTransport(transportId), [transportId]);
  const resolveTone = useCallback(
    (hex) => {
      if (dark) return hex;
      if (hex === '#00FFA3') return '#059669';
      if (hex === '#D4AF37') return '#B8860B';
      if (hex === '#38BDF8') return '#0284C7';
      return hex;
    },
    [dark]
  );

  const activeStream = useMemo(
    () => isolatedStreams.find((s) => s.domain === focusedDomain) || isolatedStreams[0],
    [isolatedStreams, focusedDomain]
  );

  const activeCircuit = useMemo(() => {
    if (activeStream?.circuit) return activeStream.circuit;
    return buildSphinxCircuit({
      hopCount,
      guardPinned,
      pinnedGuardId: identity.pinnedGuardId,
      shieldId,
      transportId,
      domain: focusedDomain,
      epoch: identity.epoch,
    });
  }, [activeStream, hopCount, guardPinned, identity.pinnedGuardId, identity.epoch, shieldId, transportId, focusedDomain]);

  const chaffProfile = useMemo(
    () =>
      computeChaffProfile({
        shieldId,
        transportId,
        intensityPct: chaffIntensity,
        activeStreams: isolatedStreams.length,
      }),
    [shieldId, transportId, chaffIntensity, isolatedStreams.length]
  );

  // Rebuild stream circuits when hopCount, guardPinned, shieldId, or transportId change
  const rebuildCircuits = useCallback(
    (nextOpts = {}) => {
      const nextHopCount = nextOpts.hopCount ?? hopCount;
      const nextGuardPinned = nextOpts.guardPinned ?? guardPinned;
      const nextShieldId = nextOpts.shieldId ?? shieldId;
      const nextTransportId = nextOpts.transportId ?? transportId;
      const nextIdentity = nextOpts.identity ?? identity;

      setIsolatedStreams((prev) =>
        rotateAllDomainStreams(prev, {
          hopCount: nextHopCount,
          guardPinned: nextGuardPinned,
          pinnedGuardId: nextIdentity.pinnedGuardId,
          shieldId: nextShieldId,
          transportId: nextTransportId,
          epoch: nextIdentity.epoch,
        })
      );
    },
    [hopCount, guardPinned, shieldId, transportId, identity]
  );

  // One-click New Identity (real WebCrypto key regeneration + circuit rotation + optional live daemon call)
  const handleNewIdentity = async () => {
    const fresh = generateEphemeralIdentity(identity.epoch);
    setIdentity(fresh);
    rebuildCircuits({ identity: fresh });

    let daemonSyncNote = 'In-browser WebCrypto keys rotated';
    if (daemonMode === 'live' && isLocalRuntime()) {
      try {
        const res = await fetch('http://127.0.0.1:9900/api/identity/rotate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hops: hopCount,
            shield: shieldId,
            transport: transportId,
            guard_pinned: guardPinned,
          }),
        });
        if (res.ok) {
          daemonSyncNote = 'Synced with live ZothNet daemon (:9900)';
        }
      } catch (_e) {
        // Graceful fallback to in-browser simulation
      }
    }

    setIdentityNotice(
      `Epoch #${fresh.epoch} active · ${fresh.sessionKeyFingerprint} · ${isolatedStreams.length} domain circuits rotated (${daemonSyncNote}).`
    );
  };

  const handleSelectShield = (nextId) => {
    const shieldObj = getSecurityShield(nextId);
    setShieldId(nextId);
    const nextHops = nextId === 'safest' ? 5 : hopCount;
    if (nextId === 'safest' && hopCount !== 5) {
      setHopCount(5);
    }
    rebuildCircuits({ shieldId: nextId, hopCount: nextHops });
  };

  const handleSelectTransport = (nextTransportId) => {
    setTransportId(nextTransportId);
    rebuildCircuits({ transportId: nextTransportId });
  };

  const handleSelectHopCount = (nextHops) => {
    setHopCount(nextHops);
    rebuildCircuits({ hopCount: nextHops });
  };

  const handleToggleGuardPinned = () => {
    const nextVal = !guardPinned;
    setGuardPinned(nextVal);
    rebuildCircuits({ guardPinned: nextVal });
  };

  const handleIsolateDomain = (e) => {
    if (e?.preventDefault) e.preventDefault();
    const res = isolateDomainStream(isolatedStreams, newDomainInput, {
      hopCount,
      guardPinned,
      pinnedGuardId: identity.pinnedGuardId,
      shieldId,
      transportId,
      epoch: identity.epoch,
    });
    if (!res.ok) {
      setStreamError(res.error);
      return;
    }
    setStreamError(null);
    setIsolatedStreams(res.streams);
    setFocusedDomain(res.stream.domain);
    setNewDomainInput('');
  };

  const handleRotateSingleStream = (domain) => {
    const res = isolateDomainStream(isolatedStreams, domain, {
      hopCount,
      guardPinned,
      pinnedGuardId: identity.pinnedGuardId,
      shieldId,
      transportId,
      epoch: identity.epoch,
    });
    if (res.ok) {
      setIsolatedStreams(res.streams);
      setFocusedDomain(domain);
    }
  };

  // Explicit opt-in live daemon probe (only runs when user clicks Probe Daemon on local runtime)
  const probeLocalDaemon = async () => {
    if (!isLocalRuntime()) return;
    setDaemonProbing(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1600);
      const res = await fetch('http://127.0.0.1:9900/api/status', { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const json = await res.json();
        setLiveStatus(json);
        setDaemonMode('live');
        try {
          const accRes = await fetch('http://127.0.0.1:9900/api/ledger/account');
          if (accRes.ok) {
            const acc = await accRes.json();
            setVaelorAccount({ ...acc, simulated: false });
          }
        } catch (_e) {}
      } else {
        setLiveStatus(null);
        setDaemonMode('sim');
      }
    } catch (_e) {
      setLiveStatus(null);
      setDaemonMode('sim');
    } finally {
      setDaemonProbing(false);
    }
  };

  const handleFaucet = async () => {
    if (daemonMode === 'live' && isLocalRuntime()) {
      try {
        const res = await fetch('http://127.0.0.1:9900/api/ledger/faucet', { method: 'POST' });
        if (res.ok) {
          const json = await res.json();
          setTxNotice(`+50 VLR disbursed via :9900 · Block ${json.block_hash || 'confirmed'}`);
          probeLocalDaemon();
          return;
        }
      } catch (_e) {}
    }
    const fakeHash = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
    setVaelorAccount((prev) => ({
      balance: (prev?.balance || 0) + 50,
      frontier: fakeHash,
      simulated: true,
    }));
    setTxNotice(`+50 VLR disbursed (in-browser DAG) · Frontier ${fakeHash}`);
  };

  const handleSendVLR = async () => {
    const amt = parseInt(sendAmount, 10);
    if (!sendTo.trim() || Number.isNaN(amt) || amt <= 0) return;
    if (daemonMode === 'live' && isLocalRuntime()) {
      try {
        const res = await fetch('http://127.0.0.1:9900/api/ledger/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: sendTo.trim(), amount: amt }),
        });
        const json = await res.json();
        if (res.ok) {
          setTxNotice(`Sent ${amt} VLR via :9900 · Hash ${json.block_hash}`);
          probeLocalDaemon();
          return;
        }
        setTxNotice(`Transfer failed: ${json.error || 'insufficient funds'}`);
        return;
      } catch (_e) {}
    }
    if ((vaelorAccount?.balance || 0) < amt) {
      setTxNotice('Insufficient VLR balance. Use +50 VLR Faucet first.');
      return;
    }
    const fakeHash = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
    setVaelorAccount((prev) => ({
      balance: prev.balance - amt,
      frontier: fakeHash,
      simulated: true,
    }));
    setTxNotice(`Sent ${amt} VLR to ${sendTo.trim()} over ${activeCircuit.circuitId} (0.00% fee) · Hash ${fakeHash}`);
  };

  const handleZNSLookup = async () => {
    if (!znsDomain.trim()) return;
    if (daemonMode === 'live' && isLocalRuntime()) {
      try {
        const res = await fetch(`http://127.0.0.1:9900/api/names/resolve?domain=${encodeURIComponent(znsDomain.trim())}`);
        if (res.ok) {
          setZnsResult(await res.json());
          return;
        }
      } catch (_e) {}
    }
    const target = znsDomain.trim().toLowerCase().endsWith('.zoth')
      ? znsDomain.trim().toLowerCase()
      : `${znsDomain.trim().toLowerCase()}.zoth`;
    const matched = isolatedStreams.find((s) => s.domain === target);
    setZnsResult({
      domain: target,
      resolved_via: 'Kademlia DHT (alpha=3, zero-ICANN)',
      pubkey: matched ? matched.sessionKey : identity.sessionKeyFingerprint,
      isolated_circuit: matched ? matched.circuitId : activeCircuit.circuitId,
      exit_relay: matched ? matched.exitAlias : activeCircuit.hops[activeCircuit.hops.length - 1].alias,
      ttl_seconds: 300,
    });
  };

  const handleCASPublish = async () => {
    if (!casInput.trim()) return;
    if (daemonMode === 'live' && isLocalRuntime()) {
      try {
        const res = await fetch('http://127.0.0.1:9900/api/blocks/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: 'studio-snippet.txt', content: casInput }),
        });
        if (res.ok) {
          const json = await res.json();
          setPublishedCID(json.root_cid);
          return;
        }
      } catch (_e) {}
    }
    const enc = new TextEncoder().encode(casInput);
    const digest = await crypto.subtle.digest('SHA-256', enc);
    const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    const chunks = Math.max(1, Math.ceil(enc.byteLength / 1200));
    setPublishedCID(`zoth-cidv1-sha256-${hex.slice(0, 32)} (${chunks} × 1,280B Sphinx cell${chunks > 1 ? 's' : ''})`);
  };

  // ── Animated 3-Hop / 5-Hop Sphinx Circuit Canvas (with interleaved 1,280B Chaff pulses) ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let animId;
    let t = 0;

    const render = () => {
      t += 0.018;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || 640;
      const ch = canvas.clientHeight || 190;
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = dark ? '#06080F' : '#F4F2EB';
      ctx.fillRect(0, 0, cw, ch);

      // Subtle dot grid
      ctx.fillStyle = dark ? 'rgba(212, 175, 55, 0.08)' : 'rgba(184, 134, 11, 0.12)';
      for (let gx = 16; gx < cw; gx += 24) {
        for (let gy = 26; gy < ch - 18; gy += 22) {
          ctx.fillRect(gx, gy, 1, 1);
        }
      }

      // Build dynamic node coordinates: You -> Hop 1..N -> .zoth Destination
      const nodes = [
        { label: 'YOU', sub: `Epoch #${identity.epoch}`, kind: 'origin', latency: null },
        ...activeCircuit.hops.map((h) => ({
          label: h.shortRole.toUpperCase(),
          sub: `${h.country} · ${h.latencyMs}ms`,
          kind: h.roleType,
          latency: h.latencyMs,
        })),
        { label: activeCircuit.domain.toUpperCase(), sub: 'ISOLATED', kind: 'dest', latency: null },
      ];

      const padX = Math.max(42, cw * 0.08);
      const spanX = cw - padX * 2;
      const midY = ch * 0.52;
      const coords = nodes.map((n, idx) => {
        const frac = idx / Math.max(1, nodes.length - 1);
        const waveY = idx === 0 || idx === nodes.length - 1 ? 0 : (idx % 2 === 1 ? -22 : 20);
        return {
          ...n,
          x: padX + spanX * frac,
          y: midY + waveY,
        };
      });

      // Draw circuit links + directional dashed cover channel
      for (let i = 0; i < coords.length - 1; i += 1) {
        const a = coords[i];
        const b = coords[i + 1];

        ctx.save();
        ctx.strokeStyle = dark ? 'rgba(212, 175, 55, 0.34)' : 'rgba(184, 134, 11, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Cover-traffic parallel wave line
        ctx.strokeStyle = dark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(2, 132, 199, 0.25)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 5]);
        ctx.lineDashOffset = -t * 28;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + 6);
        ctx.lineTo(b.x, b.y + 6);
        ctx.stroke();
        ctx.restore();
      }

      // Animated real Sphinx payload cell (emerald) + 2 interleaved dummy chaff cells (gold)
      const segCount = coords.length - 1;
      const drawPulse = (offset, color, radius) => {
        const p = ((t * 0.55 + offset) % segCount + segCount) % segCount;
        const si = Math.floor(p);
        const sf = p - si;
        const a = coords[si];
        const b = coords[si + 1];
        const px = a.x + (b.x - a.x) * sf;
        const py = a.y + (b.y - a.y) * sf;

        ctx.save();
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      drawPulse(0, emerald, 4.4);
      drawPulse(segCount * 0.36, gold, 3.2);
      drawPulse(segCount * 0.71, sky, 3.0);

      // Draw nodes
      coords.forEach((n) => {
        const color =
          n.kind === 'origin' || n.kind === 'dest'
            ? gold
            : n.kind === 'guard'
            ? emerald
            : n.kind === 'exit'
            ? '#C084FC'
            : sky;

        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.kind === 'origin' || n.kind === 'dest' ? 8 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = dark ? '#0B0E17' : '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.stroke();

        ctx.font = `800 9px ${mono}`;
        ctx.fillStyle = dark ? '#F8FAFC' : '#101828';
        ctx.textAlign = 'center';
        ctx.fillText(n.label.slice(0, 14), n.x, n.y - 14);

        ctx.font = `600 8px ${mono}`;
        ctx.fillStyle = dark ? '#94A3B8' : '#475467';
        ctx.fillText(n.sub, n.x, n.y + 18);
        ctx.restore();
      });

      // Top HUD strip
      ctx.fillStyle = dark ? 'rgba(6, 8, 15, 0.92)' : 'rgba(244, 242, 235, 0.94)';
      ctx.fillRect(0, 0, cw, 22);
      ctx.font = `700 9px ${mono}`;
      ctx.fillStyle = gold;
      ctx.textAlign = 'left';
      ctx.fillText(
        `CIRCUIT ${activeCircuit.circuitId} // ${activeCircuit.hopCount}-HOP SPHINX // ${activeTransport.label.toUpperCase()}`,
        10,
        14
      );
      ctx.fillStyle = emerald;
      ctx.textAlign = 'right';
      ctx.fillText(`RTT ${activeCircuit.totalLatencyMs}ms · 1,280B CONSTANT MTU`, cw - 10, 14);

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [dark, gold, emerald, sky, activeCircuit, activeTransport.label, identity.epoch]);

  return (
    <Box sx={{ width: '100%', pb: 5 }}>
      {/* Header Eyebrow + Action Row */}
      <Box sx={{ mb: 2.5 }}>
        <SovereignEyebrow accent={gold} right="v2.0 · TOR-SURPASSING MIXNET · 1,280B CONSTANT MTU">
          ZOTHNET // SOVEREIGN SPHINX ONION ROUTER
        </SovereignEyebrow>
        <Box
          sx={{
            mt: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                fontFamily: mono,
                letterSpacing: '-0.02em',
                fontSize: { xs: '1.35rem', sm: '1.75rem' },
              }}
            >
              ZothNet Mixnet &amp; Anonymity Controller
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.4 }}>
              3-Hop / 5-Hop Sphinx onion routing, Curve25519 ephemeral key rotation, Poisson 1,280B cover traffic, and per-domain .zoth stream isolation.
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<AutorenewIcon />}
              onClick={handleNewIdentity}
              sx={{
                bgcolor: `${emerald} !important`,
                color: '#050609 !important',
                fontFamily: mono,
                fontWeight: 800,
                fontSize: '0.74rem',
              }}
            >
              New Identity (Epoch #{identity.epoch})
            </Button>

            {isLocalRuntime() && (
              <Button
                variant="outlined"
                size="small"
                disabled={daemonProbing}
                startIcon={<RefreshIcon />}
                onClick={probeLocalDaemon}
                sx={{
                  fontFamily: mono,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  borderColor: dark ? 'rgba(212,175,55,0.45)' : '#B8860B',
                  color: gold,
                }}
              >
                {daemonProbing ? 'Probing :9900…' : daemonMode === 'live' ? 'Daemon :9900 Live' : 'Probe Daemon (:9900)'}
              </Button>
            )}

            {isLocalRuntime() && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<OpenInNewIcon />}
                href="http://127.0.0.1:9900"
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  fontFamily: mono,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  borderColor: borderHairline,
                  color: 'text.primary',
                }}
              >
                Native Deck (:9900)
              </Button>
            )}
          </Box>
        </Box>
      </Box>

      {/* Ephemeral Identity & Daemon Telemetry Strip */}
      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2.5,
          border: '1px solid',
          borderColor: daemonMode === 'live' ? 'rgba(0, 255, 163, 0.35)' : 'rgba(212, 175, 55, 0.32)',
          bgcolor: panelBg,
          borderRadius: 2,
        }}
      >
        <Grid container spacing={2} alignItems="center">
          <Grid xs={12} sm={6} md={3}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: mono, display: 'block' }}>
              CONTROLLER MODE
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.3 }}>
              <Box
                sx={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  bgcolor: daemonMode === 'live' ? emerald : gold,
                  boxShadow: `0 0 8px ${daemonMode === 'live' ? emerald : gold}`,
                  flexShrink: 0,
                }}
              />
              <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: mono, fontSize: '0.78rem' }}>
                {daemonMode === 'live'
                  ? `LIVE DAEMON (UDP :${liveStatus?.listen_udp || 42069})`
                  : 'WEBCRYPTO MIXNET ENGINE'}
              </Typography>
            </Box>
          </Grid>

          <Grid xs={12} sm={6} md={4}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: mono, display: 'block' }}>
              EPHEMERAL SESSION IDENTITY
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.25, flexWrap: 'wrap' }}>
              <Typography
                variant="body2"
                sx={{ fontWeight: 700, fontFamily: mono, fontSize: '0.75rem', color: emerald, wordBreak: 'break-all' }}
              >
                {liveStatus?.node_id || identity.sessionKeyFingerprint}
              </Typography>
              <Tooltip title="Copy ephemeral key fingerprint">
                <IconButton
                  size="small"
                  aria-label="Copy ephemeral session identity"
                  onClick={() => copy(liveStatus?.node_id || identity.sessionKeyFingerprint, 'session-fp')}
                  sx={{ color: gold, p: 0.3 }}
                >
                  {copied === 'session-fp' ? <CheckIcon sx={{ fontSize: 14 }} /> : <ContentCopyIcon sx={{ fontSize: 14 }} />}
                </IconButton>
              </Tooltip>
            </Box>
          </Grid>

          <Grid xs={6} sm={6} md={2}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: mono, display: 'block' }}>
              ACTIVE SHIELD
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: mono, fontSize: '0.78rem', color: resolveTone(activeShield.accent) }}>
              {activeShield.label}
            </Typography>
          </Grid>

          <Grid xs={6} sm={6} md={3}>
            <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: mono, display: 'block' }}>
              ANONYMITY POSTURE
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: mono, fontSize: '0.78rem', color: sky }}>
              {activeCircuit.distinctAsns} ASNs · {isolatedStreams.length} Isolated Circuits
            </Typography>
          </Grid>
        </Grid>

        {identityNotice && (
          <Alert
            severity="success"
            onClose={() => setIdentityNotice(null)}
            sx={{
              mt: 1.5,
              py: 0.3,
              fontFamily: mono,
              fontSize: '0.74rem',
              bgcolor: dark ? 'rgba(0,255,163,0.08)' : 'rgba(5,150,105,0.08)',
              color: dark ? '#A7F3D0' : '#065F46',
              border: '1px solid rgba(0,255,163,0.28)',
            }}
          >
            {identityNotice}
          </Alert>
        )}
      </Paper>

      {/* Primary Section: Live 3-Hop / 5-Hop Sphinx Circuit Path Visualizer */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          mb: 3,
          border: '1px solid',
          borderColor: 'rgba(212, 175, 55, 0.3)',
          bgcolor: panelBg,
          borderRadius: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5,
            mb: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <RouterIcon sx={{ color: gold, fontSize: 20 }} />
            <Box>
              <Typography variant="subtitle1" sx={{ fontFamily: mono, fontWeight: 800, fontSize: '0.92rem' }}>
                SPHINX MIXNET CIRCUIT PATH VISUALIZER
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontFamily: mono }}>
                You → {guardPinned ? 'Pinned Guard' : 'Entry Guard'} → {hopCount === 5 ? '3× Mix Relays' : 'Mix Relay'} → Exit → {activeCircuit.domain}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {[3, 5].map((n) => (
              <Button
                key={n}
                size="small"
                variant={hopCount === n ? 'contained' : 'outlined'}
                onClick={() => handleSelectHopCount(n)}
                sx={{
                  fontFamily: mono,
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  bgcolor: hopCount === n ? `${gold} !important` : 'transparent',
                  color: hopCount === n ? '#050609 !important' : 'text.primary',
                  borderColor: hopCount === n ? gold : borderHairline,
                }}
              >
                {n}-Hop Sphinx
              </Button>
            ))}
            <Button
              size="small"
              variant="outlined"
              onClick={handleToggleGuardPinned}
              startIcon={<LockIcon sx={{ fontSize: 14 }} />}
              sx={{
                fontFamily: mono,
                fontSize: '0.72rem',
                fontWeight: 700,
                borderColor: guardPinned ? emerald : borderHairline,
                color: guardPinned ? emerald : 'text.secondary',
              }}
            >
              Guard {guardPinned ? 'Pinned' : 'Floating'}
            </Button>
          </Box>
        </Box>

        {/* Live Animated Circuit Canvas */}
        <Box
          sx={{
            width: '100%',
            height: { xs: 175, sm: 195 },
            borderRadius: 1.5,
            overflow: 'hidden',
            border: `1px solid ${borderHairline}`,
            mb: 2,
          }}
        >
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
        </Box>

        {/* Per-Hop Cryptographic Cards (Latency + Curve25519 Ephemeral Key Fingerprints) */}
        <Grid container spacing={1.5}>
          {activeCircuit.hops.map((hop) => {
            const roleColor =
              hop.roleType === 'guard' ? emerald : hop.roleType === 'exit' ? '#C084FC' : sky;
            return (
              <Grid xs={12} sm={6} md={hopCount === 5 ? 4 : 4} key={`${activeCircuit.circuitId}-${hop.id}`}>
                <Box
                  sx={{
                    p: 1.5,
                    height: '100%',
                    borderRadius: 1.5,
                    bgcolor: subPanelBg,
                    border: `1px solid ${borderHairline}`,
                    borderLeft: `3px solid ${roleColor}`,
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 0.6 }}>
                    <Chip
                      label={`HOP ${hop.hopIndex} · ${hop.role.toUpperCase()}`}
                      size="small"
                      sx={{
                        height: 20,
                        fontFamily: mono,
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        bgcolor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(16,24,40,0.06)',
                        color: roleColor,
                      }}
                    />
                    <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 800, color: gold }}>
                      {hop.latencyMs} ms
                    </Typography>
                  </Box>

                  <Typography sx={{ fontFamily: mono, fontSize: '0.78rem', fontWeight: 700 }}>
                    {hop.alias}
                  </Typography>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.66rem', color: 'text.secondary', mb: 0.8 }}>
                    {hop.city}, {hop.country} · {hop.asn} · {hop.sphinxLayer}
                  </Typography>

                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 0.5,
                      px: 1,
                      py: 0.45,
                      borderRadius: 1,
                      bgcolor: dark ? 'rgba(0,0,0,0.4)' : 'rgba(16,24,40,0.04)',
                      border: `1px solid ${borderHairline}`,
                    }}
                  >
                    <Typography
                      sx={{
                        fontFamily: mono,
                        fontSize: '0.66rem',
                        color: dark ? '#E2E8F0' : '#1E293B',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {hop.ephemeralKey}
                    </Typography>
                    <IconButton
                      size="small"
                      aria-label={`Copy key fingerprint for ${hop.alias}`}
                      onClick={() => copy(hop.ephemeralKey, `hop-${hop.hopIndex}`)}
                      sx={{ color: gold, p: 0.25 }}
                    >
                      {copied === `hop-${hop.hopIndex}` ? (
                        <CheckIcon sx={{ fontSize: 13 }} />
                      ) : (
                        <ContentCopyIcon sx={{ fontSize: 13 }} />
                      )}
                    </IconButton>
                  </Box>
                </Box>
              </Grid>
            );
          })}
        </Grid>
      </Paper>

      {/* Secondary Grid: Security Shield + Pluggable Transport + Cover Traffic Chaff Shaper */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {/* Left: Security Shield & Pluggable Transport */}
        <Grid xs={12} lg={6}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, md: 2.5 },
              height: '100%',
              border: `1px solid ${borderHairline}`,
              bgcolor: panelBg,
              borderRadius: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 2.5,
            }}
          >
            {/* Security Shield Selector */}
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.2 }}>
                <ShieldIcon sx={{ color: resolveTone(activeShield.accent), fontSize: 19 }} />
                <Typography variant="subtitle2" sx={{ fontFamily: mono, fontWeight: 800 }}>
                  SECURITY SHIELD POSTURE
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                {SECURITY_SHIELDS.map((s) => {
                  const selected = s.id === shieldId;
                  const tone = resolveTone(s.accent);
                  return (
                    <Button
                      key={s.id}
                      size="small"
                      variant={selected ? 'contained' : 'outlined'}
                      onClick={() => handleSelectShield(s.id)}
                      sx={{
                        fontFamily: mono,
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        textTransform: 'none',
                        bgcolor: selected ? `${tone} !important` : 'transparent',
                        color: selected ? (dark ? '#050609 !important' : '#FFFFFF !important') : 'text.primary',
                        borderColor: selected ? tone : borderHairline,
                      }}
                    >
                      {s.label}
                    </Button>
                  );
                })}
              </Box>
              <Box sx={{ p: 1.5, borderRadius: 1.5, bgcolor: subPanelBg, border: `1px solid ${borderHairline}` }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1 }}>
                  {activeShield.summary}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  <Chip label={activeShield.jsPolicy} size="small" sx={{ fontFamily: mono, fontSize: '0.64rem' }} />
                  <Chip label={activeShield.webrtcPolicy} size="small" sx={{ fontFamily: mono, fontSize: '0.64rem' }} />
                  <Chip label={activeShield.fingerprintDefense} size="small" sx={{ fontFamily: mono, fontSize: '0.64rem' }} />
                </Box>
              </Box>
            </Box>

            {/* Pluggable Transport Selector */}
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.2 }}>
                <SecurityIcon sx={{ color: resolveTone(activeTransport.accent), fontSize: 19 }} />
                <Typography variant="subtitle2" sx={{ fontFamily: mono, fontWeight: 800 }}>
                  PLUGGABLE TRANSPORT (ANTI-DPI)
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 1.5 }}>
                {PLUGGABLE_TRANSPORTS.map((tr) => {
                  const selected = tr.id === transportId;
                  const tone = resolveTone(tr.accent);
                  return (
                    <Button
                      key={tr.id}
                      size="small"
                      variant={selected ? 'contained' : 'outlined'}
                      onClick={() => handleSelectTransport(tr.id)}
                      sx={{
                        fontFamily: mono,
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        textTransform: 'none',
                        bgcolor: selected ? `${tone} !important` : 'transparent',
                        color: selected ? (dark ? '#050609 !important' : '#FFFFFF !important') : 'text.primary',
                        borderColor: selected ? tone : borderHairline,
                      }}
                    >
                      {tr.label}
                    </Button>
                  );
                })}
              </Box>
              <Box sx={{ p: 1.5, borderRadius: 1.5, bgcolor: subPanelBg, border: `1px solid ${borderHairline}` }}>
                <Grid container spacing={1}>
                  <Grid xs={6}>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.62rem', color: 'text.secondary' }}>
                      WIRE PROTOCOL
                    </Typography>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700 }}>
                      {activeTransport.protocol}
                    </Typography>
                  </Grid>
                  <Grid xs={6}>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.62rem', color: 'text.secondary' }}>
                      SHANNON ENTROPY / OVERHEAD
                    </Typography>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, color: emerald }}>
                      {activeTransport.entropyBitsPerByte} b/B · +{activeTransport.overheadMs}ms
                    </Typography>
                  </Grid>
                  <Grid xs={12}>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.66rem', color: 'text.secondary', mt: 0.4 }}>
                      DPI Signature: <strong>{activeTransport.dpiStealth}</strong> · SNI: {activeTransport.sniLeak}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            </Box>
          </Paper>
        </Grid>

        {/* Right: Cover Traffic Chaff Shaper */}
        <Grid xs={12} lg={6}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, md: 2.5 },
              height: '100%',
              border: `1px solid ${borderHairline}`,
              bgcolor: panelBg,
              borderRadius: 2,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <WavesIcon sx={{ color: gold, fontSize: 19 }} />
                  <Typography variant="subtitle2" sx={{ fontFamily: mono, fontWeight: 800 }}>
                    COVER TRAFFIC CHAFF SHAPER (1,280B MTU)
                  </Typography>
                </Box>
                <Chip
                  label={`TIMING DEFENSE ${chaffProfile.timingDefenseScore}/100`}
                  size="small"
                  sx={{
                    fontFamily: mono,
                    fontSize: '0.64rem',
                    fontWeight: 800,
                    bgcolor: dark ? 'rgba(0,255,163,0.14)' : 'rgba(5,150,105,0.12)',
                    color: emerald,
                  }}
                />
              </Box>

              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', mb: 1.5 }}>
                Injects Poisson-timed 1,280-byte dummy Sphinx cells so a global passive adversary cannot distinguish active payloads from idle silence.
              </Typography>

              {/* Interactive Chaff Cadence Intensity Slider */}
              <Box sx={{ px: 0.5, mb: 1.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.68rem', color: 'text.secondary' }}>
                    CHAFF CADENCE INTENSITY
                  </Typography>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 800, color: gold }}>
                    {chaffIntensity}% · {chaffProfile.totalCellsPerSec} cells/s ({chaffProfile.coverBandwidthKbps} KB/s)
                  </Typography>
                </Box>
                <Slider
                  size="small"
                  min={60}
                  max={240}
                  step={10}
                  value={chaffIntensity}
                  onChange={(_e, v) => setChaffIntensity(Number(v))}
                  aria-label="Cover traffic chaff intensity"
                  sx={{ color: gold }}
                />
              </Box>

              {/* 24-Slot Constant-MTU Cell Cadence Meter */}
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 1.5,
                  bgcolor: subPanelBg,
                  border: `1px solid ${borderHairline}`,
                }}
              >
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.64rem', color: gold, fontWeight: 700 }}>
                    CONSTANT 1,280B CELL CADENCE WINDOW (24 SLOTS)
                  </Typography>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.64rem', color: 'text.secondary' }}>
                    Δt̄ = {chaffProfile.meanInterArrivalMs} ms
                  </Typography>
                </Box>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(24, minmax(0, 1fr))',
                    gap: '3px',
                    alignItems: 'end',
                    height: 68,
                    pb: 0.5,
                  }}
                >
                  {chaffProfile.slots.map((slot) => (
                    <Tooltip
                      key={slot.slot}
                      title={`Slot #${slot.slot}: ${slot.kind === 'chaff' ? 'Dummy Chaff Cell' : 'Real Sphinx Payload'} (${slot.bytes}B)`}
                    >
                      <Box
                        sx={{
                          height: `${slot.heightPct}%`,
                          borderRadius: '2px 2px 0 0',
                          bgcolor: slot.kind === 'chaff' ? gold : emerald,
                          opacity: slot.kind === 'chaff' ? 0.8 : 0.95,
                          transition: 'height 0.18s ease',
                        }}
                      />
                    </Tooltip>
                  ))}
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.65rem', color: emerald }}>
                    ■ Real Payload: {chaffProfile.realCellsPerSec} cells/s
                  </Typography>
                  <Typography sx={{ fontFamily: mono, fontSize: '0.65rem', color: gold }}>
                    ■ Dummy Chaff: {chaffProfile.dummyCellsPerSec} cells/s ({chaffProfile.dummyRatioPct}%)
                  </Typography>
                </Box>
              </Box>
            </Box>

            {/* KPI Strip for Chaff Geometry */}
            <Grid container spacing={1}>
              {[
                { label: 'WIRE MTU', val: `${SPHINX_MTU_BYTES} B` },
                { label: 'COVER FLOOR', val: `${chaffProfile.coverBandwidthKbps} KB/s` },
                { label: 'DUMMY RATIO', val: `${chaffProfile.dummyRatioPct}%` },
                { label: 'DPI LEAKAGE', val: '0 BYTES' },
              ].map((kpi) => (
                <Grid xs={6} sm={3} key={kpi.label}>
                  <Box sx={{ p: 1, borderRadius: 1, bgcolor: subPanelBg, border: `1px solid ${borderHairline}`, textAlign: 'center' }}>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.58rem', color: 'text.secondary' }}>
                      {kpi.label}
                    </Typography>
                    <Typography sx={{ fontFamily: mono, fontSize: '0.78rem', fontWeight: 800, color: gold }}>
                      {kpi.val}
                    </Typography>
                  </Box>
                </Grid>
              ))}
            </Grid>
          </Paper>
        </Grid>
      </Grid>

      {/* Per-Domain Stream Isolation Table */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, md: 2.5 },
          mb: 3,
          border: '1px solid',
          borderColor: 'rgba(56, 189, 248, 0.3)',
          bgcolor: panelBg,
          borderRadius: 2,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 1.5,
            mb: 2,
          }}
        >
          <Box>
            <Typography variant="subtitle1" sx={{ fontFamily: mono, fontWeight: 800, fontSize: '0.92rem' }}>
              PER-DOMAIN STREAM ISOLATION (.ZOTH COMPARTMENTALIZATION)
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              Each .zoth destination receives a dedicated Sphinx circuit, distinct exit relay, and unlinked Curve25519 session keys.
            </Typography>
          </Box>

          <Box
            component="form"
            onSubmit={handleIsolateDomain}
            sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center', width: { xs: '100%', md: 'auto' } }}
          >
            <TextField
              size="small"
              placeholder="e.g. store.zoth, press.zoth"
              value={newDomainInput}
              onChange={(e) => setNewDomainInput(e.target.value)}
              inputProps={{ 'aria-label': 'Isolate .zoth domain hostname' }}
              sx={{
                minWidth: { xs: '100%', sm: 230 },
                flex: { xs: 1, sm: 'unset' },
                '& input': { fontFamily: mono, fontSize: '0.78rem' },
              }}
            />
            <Button
              type="submit"
              variant="contained"
              size="small"
              startIcon={<AddCircleOutlineIcon />}
              sx={{
                bgcolor: `${sky} !important`,
                color: '#050609 !important',
                fontFamily: mono,
                fontWeight: 800,
                fontSize: '0.72rem',
              }}
            >
              Isolate Stream
            </Button>
          </Box>
        </Box>

        {streamError && (
          <Alert severity="warning" onClose={() => setStreamError(null)} sx={{ mb: 1.5, fontFamily: mono, fontSize: '0.75rem' }}>
            {streamError}
          </Alert>
        )}

        <TableContainer
          sx={{
            borderRadius: 1.5,
            border: `1px solid ${borderHairline}`,
            bgcolor: subPanelBg,
            overflowX: 'auto',
          }}
        >
          <Table
            size="small"
            aria-label="Per-domain stream isolation circuits"
            sx={{ '& .MuiTableCell-root': { px: 1.15, py: 0.9 } }}
          >
            <TableHead>
              <TableRow>
                {['.zoth Domain', 'Circuit ID', 'Guard → Exit', 'Ephemeral Key', 'RTT', 'Actions'].map((h) => (
                  <TableCell
                    key={h}
                    sx={{
                      fontFamily: mono,
                      fontSize: '0.66rem',
                      fontWeight: 800,
                      color: gold,
                      borderColor: borderHairline,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {isolatedStreams.map((stream) => {
                const isFocused = activeCircuit.domain === stream.domain;
                return (
                  <TableRow
                    key={stream.domain}
                    sx={{
                      bgcolor: isFocused
                        ? dark
                          ? 'rgba(212, 175, 55, 0.08)'
                          : 'rgba(184, 134, 11, 0.08)'
                        : 'transparent',
                    }}
                  >
                    <TableCell sx={{ fontFamily: mono, fontSize: '0.74rem', fontWeight: 800, borderColor: borderHairline, whiteSpace: 'nowrap' }}>
                      {stream.domain}
                      {isFocused && (
                        <Chip
                          label="VIEWING"
                          size="small"
                          sx={{
                            ml: 1,
                            height: 17,
                            fontFamily: mono,
                            fontSize: '0.56rem',
                            fontWeight: 800,
                            bgcolor: dark ? 'rgba(0,255,163,0.16)' : 'rgba(5,150,105,0.14)',
                            color: emerald,
                          }}
                        />
                      )}
                    </TableCell>
                    <TableCell sx={{ fontFamily: mono, fontSize: '0.71rem', color: sky, borderColor: borderHairline, whiteSpace: 'nowrap' }}>
                      {stream.circuitId}
                    </TableCell>
                    <TableCell sx={{ fontFamily: mono, fontSize: '0.7rem', color: 'text.secondary', borderColor: borderHairline, whiteSpace: 'nowrap' }}>
                      {stream.guardAlias} → {stream.exitAlias} ({stream.exitCountry})
                    </TableCell>
                    <TableCell sx={{ fontFamily: mono, fontSize: '0.68rem', borderColor: borderHairline, whiteSpace: 'nowrap' }}>
                      {stream.sessionKey}
                    </TableCell>
                    <TableCell sx={{ fontFamily: mono, fontSize: '0.72rem', fontWeight: 700, color: gold, borderColor: borderHairline, whiteSpace: 'nowrap' }}>
                      {stream.totalLatencyMs} ms
                    </TableCell>
                    <TableCell sx={{ borderColor: borderHairline, whiteSpace: 'nowrap' }}>
                      <Box sx={{ display: 'flex', gap: 0.75 }}>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<VisibilityIcon sx={{ fontSize: 13 }} />}
                          onClick={() => setFocusedDomain(stream.domain)}
                          sx={{
                            fontFamily: mono,
                            fontSize: '0.64rem',
                            py: 0.2,
                            px: 0.9,
                            minWidth: 0,
                            borderColor: isFocused ? gold : borderHairline,
                            color: isFocused ? gold : 'text.primary',
                          }}
                        >
                          Inspect
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<AutorenewIcon sx={{ fontSize: 13 }} />}
                          onClick={() => handleRotateSingleStream(stream.domain)}
                          sx={{
                            fontFamily: mono,
                            fontSize: '0.64rem',
                            py: 0.2,
                            px: 0.9,
                            minWidth: 0,
                            borderColor: borderHairline,
                            color: emerald,
                          }}
                        >
                          Rotate
                        </Button>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Multi-Engine Mesh Control Tabs (Vaelor L1, ZNS, CAS Swarm, 11 ZothApps, CLI & MCP) */}
      <Paper
        elevation={0}
        sx={{
          border: `1px solid ${borderHairline}`,
          bgcolor: panelBg,
          borderRadius: 2,
          overflow: 'hidden',
          mb: 3,
        }}
      >
        <Tabs
          value={activeTab}
          onChange={(_e, v) => setActiveTab(v)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            borderBottom: `1px solid ${borderHairline}`,
            '& .MuiTab-root': { fontFamily: mono, fontSize: '0.76rem', minHeight: 48 },
            '& .Mui-selected': { color: `${gold} !important` },
            '& .MuiTabs-indicator': { backgroundColor: gold },
          }}
        >
          <Tab label="◈ Vaelor L1 DAG" icon={<AccountBalanceWalletIcon fontSize="small" />} iconPosition="start" />
          <Tab label="ZNS Names" icon={<HubIcon fontSize="small" />} iconPosition="start" />
          <Tab label="CAS Swarm" icon={<StorageIcon fontSize="small" />} iconPosition="start" />
          <Tab label="11 ZothApps" icon={<CloudOffIcon fontSize="small" />} iconPosition="start" />
          <Tab label="CLI & MCP" icon={<TerminalIcon fontSize="small" />} iconPosition="start" />
        </Tabs>

        <Box sx={{ p: { xs: 2, md: 2.5 } }}>
          {/* Tab 0: Vaelor L1 DAG */}
          {activeTab === 0 && (
            <Stack spacing={2}>
              <Box sx={{ p: 2, bgcolor: subPanelBg, borderRadius: 1.5, border: '1px solid rgba(212,175,55,0.22)' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                  <Box>
                    <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary' }}>
                      VAELOR L1 BALANCE ({vaelorAccount?.simulated ? 'IN-BROWSER DAG' : 'LIVE :9900'})
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: mono, color: emerald }}>
                      {vaelorAccount ? `${vaelorAccount.balance} ◈ VLR` : '0 ◈ VLR'}
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    size="small"
                    onClick={handleFaucet}
                    sx={{ bgcolor: `${emerald} !important`, color: '#050609 !important', fontWeight: 800, fontFamily: mono }}
                  >
                    +50 VLR Faucet
                  </Button>
                </Box>
                <Typography variant="caption" sx={{ fontFamily: mono, color: 'text.secondary', display: 'block', mt: 1 }}>
                  Frontier Block: {vaelorAccount?.frontier ? `${String(vaelorAccount.frontier).slice(0, 16)}…` : 'genesis'} · Finality: &lt;20ms · 0.00% Gas Forever
                </Typography>
              </Box>

              {txNotice && (
                <Alert severity="info" onClose={() => setTxNotice(null)} sx={{ fontFamily: mono, fontSize: '0.78rem' }}>
                  {txNotice}
                </Alert>
              )}

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                <TextField
                  size="small"
                  placeholder="Recipient zoth:<pubkey> or store.zoth"
                  value={sendTo}
                  onChange={(e) => setSendTo(e.target.value)}
                  sx={{ flex: 1, minWidth: 200, '& input': { fontFamily: mono, fontSize: '0.8rem' } }}
                />
                <TextField
                  size="small"
                  placeholder="Amount"
                  type="number"
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  sx={{ width: 110, '& input': { fontFamily: mono, fontSize: '0.8rem' } }}
                />
                <Button
                  variant="contained"
                  onClick={handleSendVLR}
                  startIcon={<SendIcon />}
                  sx={{ bgcolor: `${gold} !important`, color: '#050609 !important', fontWeight: 800, fontFamily: mono }}
                >
                  Send VLR
                </Button>
              </Box>
            </Stack>
          )}

          {/* Tab 1: ZNS Names */}
          {activeTab === 1 && (
            <Stack spacing={2}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Decentralized .zoth domain names resolve mathematically to cryptographic public keys with zero ICANN registrars.
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                <TextField
                  size="small"
                  placeholder="e.g. vault.zoth or radio.zoth"
                  value={znsDomain}
                  onChange={(e) => setZnsDomain(e.target.value)}
                  sx={{ flex: 1, minWidth: 200, '& input': { fontFamily: mono, fontSize: '0.8rem' } }}
                />
                <Button
                  variant="contained"
                  onClick={handleZNSLookup}
                  sx={{ bgcolor: `${sky} !important`, color: '#050609 !important', fontWeight: 800, fontFamily: mono }}
                >
                  Resolve .zoth
                </Button>
              </Box>

              {znsResult && (
                <Box sx={{ p: 1.5, bgcolor: subPanelBg, borderRadius: 1, border: '1px solid rgba(56,189,248,0.25)' }}>
                  <Typography variant="caption" sx={{ fontFamily: mono, color: sky, display: 'block', mb: 0.5 }}>
                    ZNS RESOLUTION RECORD
                  </Typography>
                  <Box component="pre" sx={{ m: 0, fontFamily: mono, fontSize: '0.72rem', overflowX: 'auto' }}>
                    {JSON.stringify(znsResult, null, 2)}
                  </Box>
                </Box>
              )}
            </Stack>
          )}

          {/* Tab 2: CAS Swarm */}
          {activeTab === 2 && (
            <Stack spacing={2}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Files are chopped into 1,200B payload blocks inside 1,280B Sphinx envelopes, hashed with SHA-256, and distributed via parallel swarm workers (c=6).
              </Typography>
              <TextField
                multiline
                rows={3}
                size="small"
                value={casInput}
                onChange={(e) => setCasInput(e.target.value)}
                placeholder="Enter payload to hash & chunk into 1,280B Sphinx CAS cells..."
                sx={{ '& textarea': { fontFamily: mono, fontSize: '0.8rem' } }}
              />
              <Button
                variant="contained"
                onClick={handleCASPublish}
                sx={{ bgcolor: `${gold} !important`, color: '#050609 !important', fontWeight: 800, fontFamily: mono, alignSelf: 'flex-start' }}
              >
                Publish to CAS Swarm
              </Button>

              {publishedCID && (
                <Box sx={{ p: 1.5, bgcolor: subPanelBg, borderRadius: 1, border: '1px solid rgba(0,255,163,0.3)' }}>
                  <Typography variant="caption" sx={{ fontFamily: mono, color: emerald, display: 'block' }}>
                    PUBLISHED MERKLE ROOT CID
                  </Typography>
                  <Typography variant="body2" sx={{ fontFamily: mono, fontWeight: 700, wordBreak: 'break-all' }}>
                    {publishedCID}
                  </Typography>
                </Box>
              )}
            </Stack>
          )}

          {/* Tab 3: 11 Sovereign ZothApps */}
          {activeTab === 3 && (
            <Grid container spacing={1.5}>
              {BUILTIN_APPS.map((app) => (
                <Grid xs={12} sm={6} md={4} key={app.slug}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 1.5,
                      border: `1px solid ${borderHairline}`,
                      bgcolor: subPanelBg,
                      borderRadius: 1.5,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: mono, fontSize: '0.78rem' }}>
                        {app.icon} {app.name}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                        {app.desc}
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => {
                        const res = isolateDomainStream(isolatedStreams, `${app.slug}.zoth`, {
                          hopCount,
                          guardPinned,
                          pinnedGuardId: identity.pinnedGuardId,
                          shieldId,
                          transportId,
                          epoch: identity.epoch,
                        });
                        if (res.ok) {
                          setIsolatedStreams(res.streams);
                          setFocusedDomain(res.stream.domain);
                        }
                      }}
                      sx={{
                        fontFamily: mono,
                        fontSize: '0.62rem',
                        minWidth: 0,
                        px: 1,
                        borderColor: borderHairline,
                        color: gold,
                        flexShrink: 0,
                      }}
                    >
                      Isolate
                    </Button>
                  </Paper>
                </Grid>
              ))}
            </Grid>
          )}

          {/* Tab 4: CLI & MCP Control */}
          {activeTab === 4 && (
            <Stack spacing={2}>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Control ZothNet mixnet circuits, transports, and stream isolation directly from ZothOS CLI or MCP JSON-RPC.
              </Typography>

              <Box sx={{ p: 1.5, bgcolor: '#080C14', borderRadius: 1.5, border: `1px solid ${borderHairline}` }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                  <Typography variant="caption" sx={{ fontFamily: mono, color: '#00FFA3' }}>
                    # ZothNet Mixnet CLI &amp; Ephemeral Identity Rotation
                  </Typography>
                  <Button
                    size="small"
                    onClick={() =>
                      copy(
                        `zothnet run --alias "Studio-Node" --hops ${hopCount} --shield ${shieldId} --transport ${transportId}\nzothnet identity rotate --json\nzothnet status --json\nzothnet mcp`,
                        'cli-block'
                      )
                    }
                    startIcon={copied === 'cli-block' ? <CheckIcon sx={{ fontSize: 13 }} /> : <ContentCopyIcon sx={{ fontSize: 13 }} />}
                    sx={{ fontFamily: mono, fontSize: '0.66rem', color: '#D4AF37', py: 0 }}
                  >
                    {copied === 'cli-block' ? 'Copied' : 'Copy'}
                  </Button>
                </Box>
                <Box component="pre" sx={{ m: 0, fontFamily: mono, fontSize: '0.72rem', color: '#F8FAFC', overflowX: 'auto' }}>
{`zothnet run --alias "Studio-Node" --hops ${hopCount} --shield ${shieldId} --transport ${transportId}
zothnet identity rotate --json
zothnet status --json
zothnet mcp`}
                </Box>
              </Box>

              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<AndroidIcon />}
                  href="https://zothnet.nullai.tech/downloads/zothnet-arm64.apk"
                  sx={{ borderColor: emerald, color: emerald, fontFamily: mono, fontSize: '0.72rem' }}
                >
                  Android APK (2.9 MB)
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<CodeIcon />}
                  href="https://zothnet.nullai.tech"
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ borderColor: borderHairline, color: 'text.primary', fontFamily: mono, fontSize: '0.72rem' }}
                >
                  zothnet.nullai.tech ↗
                </Button>
              </Box>
            </Stack>
          )}
        </Box>
      </Paper>

      {/* Sovereign Band & Zero-Paywall Support Bar */}
      <SovereignBand
        seed="zothnet"
        eyebrow="Swarm & Core · Mixnet"
        caption="ZothNet Sphinx 1,280B Mixnet & Vaelor L1 DAG"
        label="ZothNet Sovereign Mixnet Visualisation"
      />
      <Box sx={{ mt: 2 }}>
        <SovereignSupportBar />
      </Box>
    </Box>
  );
}

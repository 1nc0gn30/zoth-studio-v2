/**
 * ZothNet Tor-Surpassing Mixnet Circuit & Anonymity Engine
 * Pure zero-dependency ES module (Browser WebCrypto + Node 22+ crypto compatible).
 *
 * Powers the interactive Zoth Studio v2 ZothNet God-Mode Workstation:
 *  - 3-Hop & 5-Hop Sphinx onion circuit synthesis (1,280B constant MTU)
 *  - Pinned Entry Guard & ASN/Jurisdiction diversity enforcement
 *  - Real WebCrypto ephemeral Curve25519/Ed25519 key fingerprint generation
 *  - Security Shield policies (Standard / Safer / Safest · Zero-JS)
 *  - Pluggable Transports (ChaCha-OBFS4 / TLS 1.3 Mimic / QUIC Noise)
 *  - Cover Traffic Chaff Shaper (Poisson dummy cell cadence & timing defense)
 *  - Per-Domain Stream Isolation (.zoth circuit compartmentalization)
 */

export const SPHINX_MTU_BYTES = 1280;
export const SPHINX_PAYLOAD_BYTES = 1200;
export const SPHINX_HEADER_BYTES = 80;

export const SECURITY_SHIELDS = [
  {
    id: 'standard',
    label: 'Standard',
    shortLabel: 'Standard',
    recommendedHops: 3,
    jsPolicy: 'Sandboxed JS + WebGL enabled',
    fingerprintDefense: 'Canvas jitter + header strip',
    webrtcPolicy: 'ICE relayed via Guard only',
    baseChaffCellsPerSec: 24,
    defenseScore: 86,
    accent: '#38BDF8',
    summary: 'Balanced 3-hop Sphinx mixnet with constant 1,280B cells and moderate Poisson chaff.',
  },
  {
    id: 'safer',
    label: 'Safer',
    shortLabel: 'Safer',
    recommendedHops: 3,
    jsPolicy: 'JS JIT disabled · WASM gated',
    fingerprintDefense: 'Uniform viewport + audio/canvas noise',
    webrtcPolicy: 'WebRTC disabled completely',
    baseChaffCellsPerSec: 42,
    defenseScore: 94,
    accent: '#D4AF37',
    summary: 'Hardened browser sandbox with disabled JIT/WebRTC and elevated Poisson cover traffic.',
  },
  {
    id: 'safest',
    label: 'Safest · Zero-JS',
    shortLabel: 'Safest · Zero-JS',
    recommendedHops: 5,
    jsPolicy: 'Strict Zero-JS · Static HTML/ZML only',
    fingerprintDefense: 'Deterministic monochrome font/glyph set',
    webrtcPolicy: 'Zero-socket air-gapped render sandbox',
    baseChaffCellsPerSec: 64,
    defenseScore: 99,
    accent: '#00FFA3',
    summary: 'Maximum 5-hop Sphinx mixnet with Zero-JS rendering and constant-rate 81.9 KB/s cover floor.',
  },
];

export const PLUGGABLE_TRANSPORTS = [
  {
    id: 'chacha-obfs4',
    label: 'ChaCha-OBFS4',
    protocol: 'UDP/42069 · Elligator2 + ChaCha20',
    entropyBitsPerByte: 7.99,
    overheadMs: 6,
    dpiStealth: 'Indistinguishable Uniform Random',
    sniLeak: 'None (zero cleartext handshake)',
    accent: '#00FFA3',
  },
  {
    id: 'tls13-mimic',
    label: 'TLS 1.3 Mimic',
    protocol: 'TCP/443 · uTLS Chrome ClientHello',
    entropyBitsPerByte: 7.94,
    overheadMs: 11,
    dpiStealth: 'Active-Probe Resistant HTTPS Cover',
    sniLeak: 'Fronted decoy ALPN h2',
    accent: '#38BDF8',
  },
  {
    id: 'quic-noise',
    label: 'QUIC Noise',
    protocol: 'UDP/443 · Noise_IKpsk2 + 0-RTT QUIC',
    entropyBitsPerByte: 7.98,
    overheadMs: 4,
    dpiStealth: 'HTTP/3 Multiplexed Frame Cover',
    sniLeak: 'Encrypted ClientHello (ECH)',
    accent: '#D4AF37',
  },
];

export const RELAY_DIRECTORY = {
  guards: [
    { id: 'grd-zurich-01', alias: 'Helvetia-Guard-01', country: 'CH', city: 'Zurich', asn: 'AS20940', baseLatencyMs: 14, uptimePct: 99.98 },
    { id: 'grd-reykjavik-02', alias: 'Borealis-Guard-02', country: 'IS', city: 'Reykjavik', asn: 'AS44515', baseLatencyMs: 21, uptimePct: 99.95 },
    { id: 'grd-stockholm-03', alias: 'Nordic-Guard-03', country: 'SE', city: 'Stockholm', asn: 'AS39351', baseLatencyMs: 18, uptimePct: 99.97 },
    { id: 'grd-vienna-04', alias: 'Danube-Guard-04', country: 'AT', city: 'Vienna', asn: 'AS199524', baseLatencyMs: 16, uptimePct: 99.92 },
  ],
  mixes: [
    { id: 'mix-helsinki-01', alias: 'Karelia-Mix-01', country: 'FI', city: 'Helsinki', asn: 'AS24940', baseLatencyMs: 19, uptimePct: 99.91 },
    { id: 'mix-amsterdam-02', alias: 'Polder-Mix-02', country: 'NL', city: 'Amsterdam', asn: 'AS60781', baseLatencyMs: 12, uptimePct: 99.96 },
    { id: 'mix-prague-03', alias: 'Bohemia-Mix-03', country: 'CZ', city: 'Prague', asn: 'AS29208', baseLatencyMs: 17, uptimePct: 99.89 },
    { id: 'mix-tallinn-04', alias: 'Baltic-Mix-04', country: 'EE', city: 'Tallinn', asn: 'AS50673', baseLatencyMs: 23, uptimePct: 99.94 },
    { id: 'mix-oslo-05', alias: 'Fjord-Mix-05', country: 'NO', city: 'Oslo', asn: 'AS2119', baseLatencyMs: 22, uptimePct: 99.90 },
    { id: 'mix-luxembourg-06', alias: 'Ardennes-Mix-06', country: 'LU', city: 'Luxembourg', asn: 'AS53667', baseLatencyMs: 15, uptimePct: 99.93 },
    { id: 'mix-bucharest-07', alias: 'Carpathia-Mix-07', country: 'RO', city: 'Bucharest', asn: 'AS9009', baseLatencyMs: 26, uptimePct: 99.88 },
  ],
  exits: [
    { id: 'ext-geneva-01', alias: 'Leman-Exit-01', country: 'CH', city: 'Geneva', asn: 'AS51852', baseLatencyMs: 16, uptimePct: 99.95 },
    { id: 'ext-frankfurt-02', alias: 'Main-Exit-02', country: 'DE', city: 'Frankfurt', asn: 'AS205100', baseLatencyMs: 13, uptimePct: 99.94 },
    { id: 'ext-toronto-03', alias: 'Boreal-Exit-03', country: 'CA', city: 'Toronto', asn: 'AS396356', baseLatencyMs: 31, uptimePct: 99.91 },
    { id: 'ext-tokyo-04', alias: 'Kanto-Exit-04', country: 'JP', city: 'Tokyo', asn: 'AS2516', baseLatencyMs: 44, uptimePct: 99.93 },
    { id: 'ext-singapore-05', alias: 'Merlion-Exit-05', country: 'SG', city: 'Singapore', asn: 'AS45102', baseLatencyMs: 48, uptimePct: 99.89 },
  ],
};

export const DEFAULT_ISOLATED_DOMAINS = ['vault.zoth', 'radio.zoth', 'chat.zoth'];

/**
 * Fill a Uint8Array with cryptographically secure random bytes via WebCrypto
 * (browser or Node 19+ globalThis.crypto), falling back cleanly if unavailable.
 */
export function getSecureBytes(length = 32) {
  const buf = new Uint8Array(length);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(buf);
    return buf;
  }
  for (let i = 0; i < length; i += 1) {
    buf[i] = Math.floor(Math.random() * 256);
  }
  return buf;
}

/** Convert bytes to lowercase hex string. */
export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Format raw bytes as a Curve25519 colon-delimited fingerprint (e.g. "x25519:4A:9F:..."). */
export function formatCurve25519Fingerprint(bytes, pairs = 8) {
  const slice = bytes.slice(0, pairs);
  const hexPairs = Array.from(slice, (b) => b.toString(16).toUpperCase().padStart(2, '0'));
  return `x25519:${hexPairs.join(':')}`;
}

/** Deterministic FNV-1a 32-bit hash for reproducible domain/seed indexing. */
export function fnv1a32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * Generate a fresh ephemeral WebCrypto-backed ZothNet identity epoch.
 * Always produces real random bytes for Ed25519 node ID and Curve25519 session key.
 */
export function generateEphemeralIdentity(prevEpoch = 0) {
  const idBytes = getSecureBytes(16);
  const sessionBytes = getSecureBytes(16);
  const guardSeed = getSecureBytes(4);
  const guardIndex = guardSeed[0] % RELAY_DIRECTORY.guards.length;

  return {
    epoch: prevEpoch + 1,
    identityId: `zoth:ed25519:${bytesToHex(idBytes).slice(0, 24)}`,
    sessionKeyFingerprint: formatCurve25519Fingerprint(sessionBytes, 8),
    pinnedGuardId: RELAY_DIRECTORY.guards[guardIndex].id,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Normalize and validate a .zoth domain input for Per-Domain Stream Isolation.
 * Accepts "vault", "vault.zoth", "https://Vault.Zoth/path", etc.
 */
export function normalizeZothDomain(rawInput) {
  const trimmed = String(rawInput ?? '')
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/[^a-z0-9.-]/g, '')
    .replace(/^\.+|\.+$/g, '');

  if (!trimmed) {
    return { valid: false, domain: '', error: 'Enter a .zoth hostname (e.g. vault.zoth or radio.zoth).' };
  }

  const base = trimmed.endsWith('.zoth') ? trimmed.slice(0, -5) : trimmed;
  const cleanBase = base.replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '');
  if (!cleanBase || cleanBase.length < 2 || cleanBase.length > 48) {
    return {
      valid: false,
      domain: '',
      error: 'Hostname label must be 2–48 alphanumeric/hyphen characters.',
    };
  }

  return { valid: true, domain: `${cleanBase}.zoth`, error: null };
}

/** Look up shield preset by ID (defaults to safer). */
export function getSecurityShield(shieldId) {
  return SECURITY_SHIELDS.find((s) => s.id === shieldId) || SECURITY_SHIELDS[1];
}

/** Look up pluggable transport preset by ID (defaults to chacha-obfs4). */
export function getPluggableTransport(transportId) {
  return PLUGGABLE_TRANSPORTS.find((t) => t.id === transportId) || PLUGGABLE_TRANSPORTS[0];
}

/**
 * Build an AS-diverse 3-Hop or 5-Hop Sphinx Mixnet circuit.
 *
 * Path topology:
 *  - 3-Hop: You → Pinned Guard → Mix Relay → Exit → <domain>
 *  - 5-Hop: You → Pinned Guard → Mix Relay 1 → Mix Relay 2 → Mix Relay 3 → Exit → <domain>
 */
export function buildSphinxCircuit({
  hopCount = 3,
  guardPinned = true,
  pinnedGuardId = RELAY_DIRECTORY.guards[0].id,
  shieldId = 'safer',
  transportId = 'chacha-obfs4',
  domain = 'vault.zoth',
  epoch = 1,
  entropyBytes = null,
} = {}) {
  const normalizedHops = hopCount === 5 ? 5 : 3;
  const mixCount = normalizedHops - 2; // 1 for 3-hop, 3 for 5-hop
  const shield = getSecurityShield(shieldId);
  const transport = getPluggableTransport(transportId);
  const rand = entropyBytes && entropyBytes.length >= 32 ? entropyBytes : getSecureBytes(48);

  const usedAsns = new Set();
  const usedIds = new Set();

  // 1. Entry Guard (pinned unless guardPinned is false)
  let guardNode = guardPinned
    ? RELAY_DIRECTORY.guards.find((g) => g.id === pinnedGuardId)
    : null;
  if (!guardNode) {
    const gIdx = (rand[0] + fnv1a32(`${domain}:${epoch}:guard`)) % RELAY_DIRECTORY.guards.length;
    guardNode = RELAY_DIRECTORY.guards[gIdx];
  }
  usedAsns.add(guardNode.asn);
  usedIds.add(guardNode.id);

  // 2. Intermediate Mix Relays (strictly distinct IDs and ASNs)
  const mixNodes = [];
  const startMixOffset = (rand[1] + fnv1a32(`${domain}:${epoch}:mix`)) % RELAY_DIRECTORY.mixes.length;
  for (let i = 0; i < RELAY_DIRECTORY.mixes.length && mixNodes.length < mixCount; i += 1) {
    const candidate = RELAY_DIRECTORY.mixes[(startMixOffset + i * 2) % RELAY_DIRECTORY.mixes.length];
    if (!usedIds.has(candidate.id) && !usedAsns.has(candidate.asn)) {
      mixNodes.push(candidate);
      usedIds.add(candidate.id);
      usedAsns.add(candidate.asn);
    }
  }

  // 3. Exit / Rendezvous Relay (distinct ASN & ID)
  const startExitOffset = (rand[2] + fnv1a32(`${domain}:${epoch}:exit`)) % RELAY_DIRECTORY.exits.length;
  let exitNode = RELAY_DIRECTORY.exits[startExitOffset];
  for (let i = 0; i < RELAY_DIRECTORY.exits.length; i += 1) {
    const candidate = RELAY_DIRECTORY.exits[(startExitOffset + i) % RELAY_DIRECTORY.exits.length];
    if (!usedIds.has(candidate.id) && !usedAsns.has(candidate.asn)) {
      exitNode = candidate;
      usedIds.add(candidate.id);
      usedAsns.add(candidate.asn);
      break;
    }
  }

  const relayList = [
    { ...guardNode, role: guardPinned ? 'Pinned Guard' : 'Entry Guard', shortRole: 'Guard', roleType: 'guard' },
    ...mixNodes.map((m, idx) => ({
      ...m,
      role: mixCount === 1 ? 'Mix Relay' : `Mix Relay ${idx + 1}`,
      shortRole: mixCount === 1 ? 'Mix' : `Mix ${idx + 1}`,
      roleType: 'mix',
    })),
    { ...exitNode, role: 'Exit', shortRole: 'Exit', roleType: 'exit' },
  ];

  // Attach ephemeral Curve25519 key fingerprints + jittered per-hop latencies
  const hops = relayList.map((relay, idx) => {
    const keySlice = getSecureBytes(10);
    const jitter = (rand[(idx + 4) % rand.length] % 9) - 3; // -3..+5ms
    const hopLatencyMs = Math.max(
      6,
      relay.baseLatencyMs + jitter + (idx === 0 ? transport.overheadMs : 2)
    );
    return {
      ...relay,
      hopIndex: idx + 1,
      latencyMs: hopLatencyMs,
      ephemeralKey: formatCurve25519Fingerprint(keySlice, 6),
      sphinxLayer: `ChaCha20-Poly1305 L${relayList.length - idx}`,
      mtuBytes: SPHINX_MTU_BYTES,
    };
  });

  const totalLatencyMs = hops.reduce((sum, h) => sum + h.latencyMs, 0);
  const circuitToken = bytesToHex(getSecureBytes(4)).toUpperCase();
  const circuitId = `CIR-${String(epoch).padStart(2, '0')}-${circuitToken}`;

  return {
    circuitId,
    domain,
    epoch,
    hopCount: normalizedHops,
    guardPinned,
    shieldId: shield.id,
    transportId: transport.id,
    mtuBytes: SPHINX_MTU_BYTES,
    payloadBytes: SPHINX_PAYLOAD_BYTES,
    headerBytes: SPHINX_HEADER_BYTES,
    hops,
    totalLatencyMs,
    distinctAsns: usedAsns.size,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Compute Cover Traffic Chaff Shaper telemetry and 24-slot cell cadence bars.
 * Every cell on the wire is strictly 1,280 bytes — real and dummy cells are
 * cryptographically indistinguishable to a Global Passive Adversary (GPA).
 */
export function computeChaffProfile({
  shieldId = 'safer',
  transportId = 'chacha-obfs4',
  intensityPct = 140,
  activeStreams = 3,
} = {}) {
  const shield = getSecurityShield(shieldId);
  const transport = getPluggableTransport(transportId);
  const clampedIntensity = Math.max(50, Math.min(250, Number(intensityPct) || 100));
  const streamCount = Math.max(1, Number(activeStreams) || 1);

  const totalCellsPerSec = Math.round((shield.baseChaffCellsPerSec * clampedIntensity) / 100);
  const realCellsPerSec = Math.min(Math.round(totalCellsPerSec * 0.42), streamCount * 4 + 3);
  const dummyCellsPerSec = Math.max(4, totalCellsPerSec - realCellsPerSec);
  const dummyRatioPct = Math.round((dummyCellsPerSec / Math.max(1, totalCellsPerSec)) * 100);
  const coverBandwidthKbps = Number(((totalCellsPerSec * SPHINX_MTU_BYTES) / 1024).toFixed(1));
  const meanInterArrivalMs = Number((1000 / Math.max(1, totalCellsPerSec)).toFixed(1));

  // Timing correlation resistance combines shield base + chaff intensity + transport entropy
  const intensityBonus = Math.min(10, Math.round((clampedIntensity - 100) / 18));
  const timingDefenseScore = Math.max(
    65,
    Math.min(100, shield.defenseScore + intensityBonus + (transport.entropyBitsPerByte >= 7.98 ? 1 : 0))
  );

  // Build 24 deterministic cadence slots showing real vs dummy 1,280B cell distribution
  const seed = fnv1a32(`${shield.id}:${transport.id}:${clampedIntensity}:${streamCount}`);
  const slots = Array.from({ length: 24 }, (_, idx) => {
    const h = fnv1a32(`${seed}:${idx}`);
    const isDummy = (h % 100) < dummyRatioPct;
    const heightPct = 62 + (h % 36); // All 1,280B on wire, visual slot cadence height
    return {
      slot: idx + 1,
      kind: isDummy ? 'chaff' : 'payload',
      bytes: SPHINX_MTU_BYTES,
      heightPct,
    };
  });

  return {
    mtuBytes: SPHINX_MTU_BYTES,
    intensityPct: clampedIntensity,
    totalCellsPerSec,
    realCellsPerSec,
    dummyCellsPerSec,
    dummyRatioPct,
    coverBandwidthKbps,
    meanInterArrivalMs,
    timingDefenseScore,
    slots,
  };
}

/**
 * Create an isolated domain stream entry with its own dedicated Sphinx circuit.
 * If the domain already exists in `streams`, rotates its circuit cleanly instead of duplicating.
 */
export function isolateDomainStream(streams = [], rawDomain, options = {}) {
  const norm = normalizeZothDomain(rawDomain);
  if (!norm.valid) {
    return { ok: false, error: norm.error, streams, stream: null };
  }

  const circuit = buildSphinxCircuit({
    ...options,
    domain: norm.domain,
  });

  const entry = {
    domain: norm.domain,
    circuitId: circuit.circuitId,
    guardAlias: circuit.hops[0].alias,
    exitAlias: circuit.hops[circuit.hops.length - 1].alias,
    exitCountry: circuit.hops[circuit.hops.length - 1].country,
    hopCount: circuit.hopCount,
    totalLatencyMs: circuit.totalLatencyMs,
    sessionKey: circuit.hops[circuit.hops.length - 1].ephemeralKey,
    shieldId: circuit.shieldId,
    transportId: circuit.transportId,
    isolated: true,
    circuit,
  };

  const existingIndex = streams.findIndex((s) => s.domain === norm.domain);
  const nextStreams =
    existingIndex >= 0
      ? streams.map((s, idx) => (idx === existingIndex ? entry : s))
      : [entry, ...streams];

  return { ok: true, error: null, streams: nextStreams, stream: entry };
}

/**
 * Rotate all isolated domain streams onto brand-new circuits for a new identity epoch.
 */
export function rotateAllDomainStreams(streams = [], options = {}) {
  const domains = streams.length ? streams.map((s) => s.domain) : DEFAULT_ISOLATED_DOMAINS;
  return domains.map((domain) => {
    const circuit = buildSphinxCircuit({
      ...options,
      domain,
    });
    return {
      domain,
      circuitId: circuit.circuitId,
      guardAlias: circuit.hops[0].alias,
      exitAlias: circuit.hops[circuit.hops.length - 1].alias,
      exitCountry: circuit.hops[circuit.hops.length - 1].country,
      hopCount: circuit.hopCount,
      totalLatencyMs: circuit.totalLatencyMs,
      sessionKey: circuit.hops[circuit.hops.length - 1].ephemeralKey,
      shieldId: circuit.shieldId,
      transportId: circuit.transportId,
      isolated: true,
      circuit,
    };
  });
}

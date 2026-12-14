/**
 * Zoth Red/Blue Team Wing — 100% Browser-Local PCAP / PCAPNG / Zeek Flow & Beacon Analyzer
 *
 * Pure ESM, zero dependencies, runs identically in browser memory and Node.js.
 * Implements:
 *   - Binary libpcap (.pcap, microsecond & nanosecond, LE & BE) and PCAPNG (SHB/EPB) parsing
 *   - Ethernet II (with 802.1Q VLAN), Linux SLL, Loopback, Raw IPv4/IPv6, TCP/UDP decoding
 *   - Inline L7 dissectors: DNS wire-format QNAME + Shannon entropy, HTTP headers, TLS ClientHello SNI + MD5 JA3
 *   - Zeek TSV (#separator / #fields conn.log/dns.log/ssl.log/http.log) & Zeek JSON/NDJSON parsing
 *   - RITA-style statistical C2 beacon detection (CV, Bowley skewness, interval & payload uniformity)
 *   - DNS tunneling / DGA, outbound exfil asymmetry, port scan / sweep, and JA3 intelligence matching
 *   - Defensive Sigma Network YAML + Suricata SID rule synthesis
 *   - Byte-accurate synthetic .pcap and Zeek TSV specimens for zero-setup testing
 */

// ---------------------------------------------------------------------------
// PURE-JS RFC 1321 MD5 (for authentic JA3 fingerprint hashes)
// ---------------------------------------------------------------------------
function md5Hex(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const origLen = bytes.length;
  const paddedLen = (((origLen + 8) >> 6) + 1) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[origLen] = 0x80;
  const dv = new DataView(buf.buffer);
  const bitLenLo = (origLen << 3) >>> 0;
  const bitLenHi = (origLen >>> 29) >>> 0;
  dv.setUint32(paddedLen - 8, bitLenLo, true);
  dv.setUint32(paddedLen - 4, bitLenHi, true);

  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < paddedLen; offset += 64) {
    const M = new Uint32Array(16);
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(offset + j * 4, true);
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i++) {
      let F;
      let g;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) & 15;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) & 15;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) & 15;
      }
      const sum = (F + A + K[i] + M[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      const rot = (sum << S[i]) | (sum >>> (32 - S[i]));
      B = (B + rot) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const odv = new DataView(out.buffer);
  odv.setUint32(0, a0, true);
  odv.setUint32(4, b0, true);
  odv.setUint32(8, c0, true);
  odv.setUint32(12, d0, true);
  return [...out].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------------------
// SHANNON ENTROPY & STRING HELPERS
// ---------------------------------------------------------------------------
export function stringEntropy(str) {
  if (!str || str.length === 0) return 0;
  const counts = new Map();
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  let h = 0;
  const len = str.length;
  for (const c of counts.values()) {
    const p = c / len;
    h -= p * Math.log2(p);
  }
  return Number(h.toFixed(4));
}

function ip4ToString(bytes, offset) {
  return `${bytes[offset]}.${bytes[offset + 1]}.${bytes[offset + 2]}.${bytes[offset + 3]}`;
}

function ip6ToString(bytes, offset) {
  const parts = [];
  for (let i = 0; i < 16; i += 2) {
    parts.push(((bytes[offset + i] << 8) | bytes[offset + i + 1]).toString(16));
  }
  return parts.join(':');
}

function isPrivateIp(ip) {
  if (!ip) return false;
  return (
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    ip.startsWith('127.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(ip) ||
    ip === '::1' ||
    ip.startsWith('fe80:') ||
    ip.startsWith('fc') ||
    ip.startsWith('fd')
  );
}

function extractBaseDomain(qname) {
  const clean = String(qname || '').toLowerCase().replace(/\.$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  return parts.slice(-2).join('.');
}

function extractSubdomain(qname) {
  const clean = String(qname || '').toLowerCase().replace(/\.$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return '';
  return parts.slice(0, -2).join('.');
}

// ---------------------------------------------------------------------------
// JA3 INTELLIGENCE & GREASE FILTERING
// ---------------------------------------------------------------------------
const TLS_GREASE = new Set([
  0x0a0a, 0x1a1a, 0x2a2a, 0x3a3a, 0x4a4a, 0x5a5a, 0x6a6a, 0x7a7a,
  0x8a8a, 0x9a9a, 0xaaaa, 0xbaba, 0xcaca, 0xdada, 0xeaea, 0xfafa,
]);

// Known JA3 signatures (classic fingerprints + synthetic lab specimen profiles)
const JA3_INTEL = new Map([
  ['a0e9f5d64349fb13191bc781f81f42e1', { label: 'Cobalt Strike / Malleable C2 Profile', severity: 'high', techniques: ['T1071.001', 'T1573'] }],
  ['72a589da586844d7f0818ce684948eea', { label: 'Cobalt Strike Beacon (WinHTTP)', severity: 'high', techniques: ['T1071.001', 'T1573'] }],
  ['473cd7cb9faa642487833865d516e578', { label: 'Go net/http Client (Sliver / Custom Implant)', severity: 'medium', techniques: ['T1071.001', 'T1573'] }],
  ['c12f54a3f91dc7bafd92cb59fe009a35', { label: 'Sliver / Go TLS Client (Minimal Extensions)', severity: 'high', techniques: ['T1071.001', 'T1573'] }],
  ['3b5074b1b5d032e5620f69f9f700ff0e', { label: 'Python urllib/requests Client', severity: 'medium', techniques: ['T1071.001'] }],
  ['e7d705a3286e19ea42f587b344ee6865', { label: 'Tor Client TLS Profile', severity: 'medium', techniques: ['T1090.003'] }],
  ['cd08e31494f9531f560d64c695473da9', { label: 'Modern Browser Baseline (TLS 1.3)', severity: 'clean', techniques: [] }],
]);

// Compute our synthetic Go/Implant ClientHello JA3 hash dynamically too so it is 100% authentic
const SPECIMEN_IMPLANT_JA3_STR = '771,49195-49199-49196-49200-52393-52392-49171-49172,0-5-10-11-13-23-65281,29-23-24,0';
const SPECIMEN_IMPLANT_JA3_HASH = md5Hex(SPECIMEN_IMPLANT_JA3_STR);
JA3_INTEL.set(SPECIMEN_IMPLANT_JA3_HASH, {
  label: 'Go TLS / Sliver-like Implant Profile (Minimal ALPN/Extensions)',
  severity: 'high',
  techniques: ['T1071.001', 'T1573'],
});

const SPECIMEN_BROWSER_JA3_STR = '771,4865-4866-4867-49195-49199-49196-49200-52393-52392,0-5-10-11-13-16-23-35-43-45-51-65281,29-23-24-25,0';
const SPECIMEN_BROWSER_JA3_HASH = md5Hex(SPECIMEN_BROWSER_JA3_STR);
JA3_INTEL.set(SPECIMEN_BROWSER_JA3_HASH, {
  label: 'Standard Desktop Browser (TLS 1.3 / ALPN)',
  severity: 'clean',
  techniques: [],
});

// ---------------------------------------------------------------------------
// L7 PROTOCOL DISSECTORS (DNS, HTTP, TLS ClientHello + JA3)
// ---------------------------------------------------------------------------
const DNS_QTYPES = {
  1: 'A',
  2: 'NS',
  5: 'CNAME',
  6: 'SOA',
  10: 'NULL',
  12: 'PTR',
  15: 'MX',
  16: 'TXT',
  28: 'AAAA',
  33: 'SRV',
  255: 'ANY',
};

function parseDnsPayload(payload) {
  if (!payload || payload.length < 13) return null;
  const dv = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const txid = dv.getUint16(0, false);
  const flags = dv.getUint16(2, false);
  const isResponse = (flags & 0x8000) !== 0;
  const qdcount = dv.getUint16(4, false);
  if (qdcount === 0 || qdcount > 20) return null;

  let pos = 12;
  const labels = [];
  let jumps = 0;
  let endPos = -1;
  while (pos < payload.length && jumps < 10) {
    const len = payload[pos];
    if (len === 0) {
      if (endPos === -1) endPos = pos + 1;
      break;
    }
    if ((len & 0xc0) === 0xc0) {
      if (pos + 1 >= payload.length) break;
      if (endPos === -1) endPos = pos + 2;
      pos = ((len & 0x3f) << 8) | payload[pos + 1];
      jumps++;
      continue;
    }
    pos++;
    if (pos + len > payload.length) break;
    let lbl = '';
    for (let i = 0; i < len; i++) {
      const c = payload[pos + i];
      lbl += c >= 32 && c <= 126 ? String.fromCharCode(c) : '?';
    }
    labels.push(lbl);
    pos += len;
  }

  if (labels.length === 0) return null;
  const qname = labels.join('.');
  let qtypeNum = 1;
  if (endPos > 0 && endPos + 2 <= payload.length) {
    qtypeNum = dv.getUint16(endPos, false);
  }
  return {
    txid: `0x${txid.toString(16).padStart(4, '0')}`,
    isResponse,
    qname,
    qtype: DNS_QTYPES[qtypeNum] || `TYPE${qtypeNum}`,
  };
}

function parseTlsClientHello(payload) {
  // TLS Record Header: type=0x16 (Handshake), ver=0x03 0x00..0x04, len
  if (!payload || payload.length < 44) return null;
  if (payload[0] !== 0x16 || payload[1] !== 0x03) return null;
  if (payload[5] !== 0x01) return null; // HandshakeType.client_hello

  const dv = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  let pos = 9; // 5 (record) + 4 (handshake header)
  if (pos + 34 > payload.length) return null;
  const clientVersion = dv.getUint16(pos, false);
  pos += 2 + 32; // version + random

  if (pos >= payload.length) return null;
  const sessionIdLen = payload[pos++];
  pos += sessionIdLen;

  if (pos + 2 > payload.length) return null;
  const cipherLen = dv.getUint16(pos, false);
  pos += 2;
  if (pos + cipherLen > payload.length) return null;
  const ciphers = [];
  for (let i = 0; i + 1 < cipherLen; i += 2) {
    const cs = dv.getUint16(pos + i, false);
    if (!TLS_GREASE.has(cs)) ciphers.push(cs);
  }
  pos += cipherLen;

  if (pos >= payload.length) return null;
  const compLen = payload[pos++];
  pos += compLen;

  const extensions = [];
  const curves = [];
  const ecPointFormats = [];
  let sni = '';

  if (pos + 2 <= payload.length) {
    const extTotalLen = dv.getUint16(pos, false);
    pos += 2;
    const extEnd = Math.min(payload.length, pos + extTotalLen);
    while (pos + 4 <= extEnd) {
      const extType = dv.getUint16(pos, false);
      const extLen = dv.getUint16(pos + 2, false);
      pos += 4;
      if (pos + extLen > extEnd) break;
      if (!TLS_GREASE.has(extType)) extensions.push(extType);

      if (extType === 0x0000 && extLen >= 5) {
        // Server Name Indication
        const nameType = payload[pos + 2];
        const nameLen = dv.getUint16(pos + 3, false);
        if (nameType === 0 && pos + 5 + nameLen <= extEnd) {
          sni = new TextDecoder().decode(payload.subarray(pos + 5, pos + 5 + nameLen));
        }
      } else if (extType === 0x000a && extLen >= 2) {
        // Supported Groups (Elliptic Curves)
        const listLen = dv.getUint16(pos, false);
        for (let i = 2; i + 1 < Math.min(extLen, listLen + 2); i += 2) {
          const g = dv.getUint16(pos + i, false);
          if (!TLS_GREASE.has(g)) curves.push(g);
        }
      } else if (extType === 0x000b && extLen >= 1) {
        const listLen = payload[pos];
        for (let i = 1; i < Math.min(extLen, listLen + 1); i++) {
          ecPointFormats.push(payload[pos + i]);
        }
      }
      pos += extLen;
    }
  }

  const ja3String = `${clientVersion},${ciphers.join('-')},${extensions.join('-')},${curves.join('-')},${ecPointFormats.join('-')}`;
  const ja3Hash = md5Hex(ja3String);
  return {
    tlsVersion: `0x${clientVersion.toString(16)}`,
    sni,
    ja3String,
    ja3Hash,
    cipherCount: ciphers.length,
    extensionCount: extensions.length,
  };
}

function parseHttpRequest(payload) {
  if (!payload || payload.length < 14) return null;
  const head = new TextDecoder('latin1').decode(payload.subarray(0, Math.min(payload.length, 512)));
  const m = head.match(/^(GET|POST|PUT|DELETE|HEAD|OPTIONS|PATCH)\s+(\S+)\s+HTTP\/1\.[01]\r?\n/i);
  if (!m) return null;
  const hostMatch = head.match(/\r?\nHost:\s*([^\r\n]+)/i);
  const uaMatch = head.match(/\r?\nUser-Agent:\s*([^\r\n]+)/i);
  return {
    method: m[1].toUpperCase(),
    uri: m[2],
    host: hostMatch ? hostMatch[1].trim() : '',
    userAgent: uaMatch ? uaMatch[1].trim() : '',
  };
}

// ---------------------------------------------------------------------------
// PACKET FRAME DECODER (Ethernet / SLL / Loopback / Raw IP -> IPv4/6 -> TCP/UDP)
// ---------------------------------------------------------------------------
function decodeLinkPacket(raw, linkType, tsSec) {
  let offset = 0;
  let etherType = 0;

  if (linkType === 1) {
    // DLT_EN10MB (Ethernet II)
    if (raw.length < 14) return null;
    etherType = (raw[12] << 8) | raw[13];
    offset = 14;
    // Strip 802.1Q VLAN tag(s)
    while (etherType === 0x8100 || etherType === 0x88a8) {
      if (offset + 4 > raw.length) return null;
      etherType = (raw[offset + 2] << 8) | raw[offset + 3];
      offset += 4;
    }
  } else if (linkType === 113) {
    // DLT_LINUX_SLL
    if (raw.length < 16) return null;
    etherType = (raw[14] << 8) | raw[15];
    offset = 16;
  } else if (linkType === 0) {
    // DLT_NULL (BSD loopback)
    if (raw.length < 4) return null;
    const fam = raw[0] | (raw[1] << 8) | (raw[2] << 16) | (raw[3] << 24);
    etherType = fam === 2 ? 0x0800 : 0x86dd;
    offset = 4;
  } else if (linkType === 101 || linkType === 12) {
    // DLT_RAW
    if (raw.length < 20) return null;
    const ver = raw[0] >> 4;
    etherType = ver === 6 ? 0x86dd : 0x0800;
    offset = 0;
  } else {
    return null;
  }

  let srcIp = '';
  let dstIp = '';
  let protoNum = 0;
  let ipPayloadOffset = 0;
  let ipEndOffset = raw.length;

  if (etherType === 0x0800) {
    if (offset + 20 > raw.length) return null;
    const ihl = (raw[offset] & 0x0f) * 4;
    if (ihl < 20 || offset + ihl > raw.length) return null;
    const totalLen = (raw[offset + 2] << 8) | raw[offset + 3];
    protoNum = raw[offset + 9];
    srcIp = ip4ToString(raw, offset + 12);
    dstIp = ip4ToString(raw, offset + 16);
    ipPayloadOffset = offset + ihl;
    ipEndOffset = totalLen > ihl ? Math.min(raw.length, offset + totalLen) : raw.length;
  } else if (etherType === 0x86dd) {
    if (offset + 40 > raw.length) return null;
    const payloadLen = (raw[offset + 4] << 8) | raw[offset + 5];
    protoNum = raw[offset + 6];
    srcIp = ip6ToString(raw, offset + 8);
    dstIp = ip6ToString(raw, offset + 24);
    ipPayloadOffset = offset + 40;
    ipEndOffset = Math.min(raw.length, ipPayloadOffset + payloadLen);
  } else {
    return null;
  }

  let proto = protoNum === 6 ? 'tcp' : protoNum === 17 ? 'udp' : protoNum === 1 ? 'icmp' : `ip-${protoNum}`;
  let srcPort = 0;
  let dstPort = 0;
  let tcpFlags = 0;
  let appPayload = new Uint8Array(0);

  if (protoNum === 6 && ipPayloadOffset + 20 <= ipEndOffset) {
    srcPort = (raw[ipPayloadOffset] << 8) | raw[ipPayloadOffset + 1];
    dstPort = (raw[ipPayloadOffset + 2] << 8) | raw[ipPayloadOffset + 3];
    const dataOffset = ((raw[ipPayloadOffset + 12] >> 4) & 0x0f) * 4;
    tcpFlags = raw[ipPayloadOffset + 13];
    const pStart = ipPayloadOffset + Math.max(20, dataOffset);
    if (pStart < ipEndOffset) appPayload = raw.subarray(pStart, ipEndOffset);
  } else if (protoNum === 17 && ipPayloadOffset + 8 <= ipEndOffset) {
    srcPort = (raw[ipPayloadOffset] << 8) | raw[ipPayloadOffset + 1];
    dstPort = (raw[ipPayloadOffset + 2] << 8) | raw[ipPayloadOffset + 3];
    const pStart = ipPayloadOffset + 8;
    if (pStart < ipEndOffset) appPayload = raw.subarray(pStart, ipEndOffset);
  }

  let dns = null;
  let tls = null;
  let http = null;
  if (appPayload.length > 0) {
    if (proto === 'udp' && (dstPort === 53 || srcPort === 53)) {
      dns = parseDnsPayload(appPayload);
    } else if (proto === 'tcp') {
      tls = parseTlsClientHello(appPayload);
      if (!tls) http = parseHttpRequest(appPayload);
    }
  }

  return {
    ts: tsSec,
    srcIp,
    srcPort,
    dstIp,
    dstPort,
    proto,
    length: raw.length,
    payloadBytes: appPayload.length,
    tcpFlags,
    dns,
    tls,
    http,
  };
}

// ---------------------------------------------------------------------------
// BINARY PCAP & PCAPNG PARSERS
// ---------------------------------------------------------------------------
function parseClassicPcap(bytes) {
  if (bytes.length < 24) return { error: 'File too small for PCAP global header (<24 bytes)' };
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magicLE = dv.getUint32(0, true);
  let littleEndian = true;
  let nano = false;

  if (magicLE === 0xa1b2c3d4) {
    littleEndian = true;
    nano = false;
  } else if (magicLE === 0xd4c3b2a1) {
    littleEndian = false;
    nano = false;
  } else if (magicLE === 0xa1b23c4d) {
    littleEndian = true;
    nano = true;
  } else if (magicLE === 0x4d3cb2a1) {
    littleEndian = false;
    nano = true;
  } else {
    return null;
  }

  const versionMajor = dv.getUint16(4, littleEndian);
  const versionMinor = dv.getUint16(6, littleEndian);
  const snaplen = dv.getUint32(16, littleEndian);
  const linkType = dv.getUint32(20, littleEndian);

  const packets = [];
  let offset = 24;
  while (offset + 16 <= bytes.length && packets.length < 50000) {
    const tsSec = dv.getUint32(offset, littleEndian);
    const tsSub = dv.getUint32(offset + 4, littleEndian);
    const inclLen = dv.getUint32(offset + 8, littleEndian);
    const origLen = dv.getUint32(offset + 12, littleEndian);
    offset += 16;
    if (inclLen === 0 || offset + inclLen > bytes.length) break;
    const raw = bytes.subarray(offset, offset + inclLen);
    offset += inclLen;
    const ts = tsSec + tsSub / (nano ? 1e9 : 1e6);
    const decoded = decodeLinkPacket(raw, linkType, ts);
    if (decoded) {
      decoded.wireLength = origLen;
      packets.push(decoded);
    }
  }

  return {
    format: `PCAP v${versionMajor}.${versionMinor} (${nano ? 'ns' : 'us'}, ${littleEndian ? 'LE' : 'BE'})`,
    linkType,
    snaplen,
    packets,
  };
}

function parsePcapNg(bytes) {
  if (bytes.length < 28) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== 0x0a0d0d0a) return null;

  // Byte-order magic at offset 8 inside SHB
  const bomLE = dv.getUint32(8, true);
  const littleEndian = bomLE === 0x1a2b3c4d;
  const ifaceLinkTypes = [];
  const packets = [];

  let offset = 0;
  while (offset + 12 <= bytes.length && packets.length < 50000) {
    const blockType = dv.getUint32(offset, littleEndian);
    const blockLen = dv.getUint32(offset + 4, littleEndian);
    if (blockLen < 12 || offset + blockLen > bytes.length) break;

    if (blockType === 0x00000001 && blockLen >= 20) {
      // Interface Description Block (IDB)
      const linkType = dv.getUint16(offset + 8, littleEndian);
      ifaceLinkTypes.push(linkType);
    } else if (blockType === 0x00000006 && blockLen >= 32) {
      // Enhanced Packet Block (EPB)
      const ifaceId = dv.getUint32(offset + 8, littleEndian);
      const tsHi = dv.getUint32(offset + 12, littleEndian);
      const tsLo = dv.getUint32(offset + 16, littleEndian);
      const capLen = dv.getUint32(offset + 20, littleEndian);
      const origLen = dv.getUint32(offset + 24, littleEndian);
      const pktStart = offset + 28;
      if (pktStart + capLen <= offset + blockLen - 4) {
        const tsMicros = tsHi * 4294967296 + tsLo;
        const ts = tsMicros / 1e6;
        const linkType = ifaceLinkTypes[ifaceId] ?? 1;
        const decoded = decodeLinkPacket(bytes.subarray(pktStart, pktStart + capLen), linkType, ts);
        if (decoded) {
          decoded.wireLength = origLen;
          packets.push(decoded);
        }
      }
    }
    offset += blockLen;
  }

  return {
    format: `PCAPNG (${littleEndian ? 'LE' : 'BE'}, ${ifaceLinkTypes.length || 1} iface)`,
    linkType: ifaceLinkTypes[0] ?? 1,
    packets,
  };
}

// ---------------------------------------------------------------------------
// ZEEK TSV & ZEEK JSON / NDJSON PARSER
// ---------------------------------------------------------------------------
function parseZeekText(text) {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // 1. JSON array or NDJSON
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let rows = [];
    try {
      if (trimmed.startsWith('[')) {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) rows = parsed;
      } else {
        for (const line of trimmed.split(/\r?\n/)) {
          const l = line.trim();
          if (!l || !l.startsWith('{')) continue;
          rows.push(JSON.parse(l));
        }
      }
    } catch {
      rows = [];
    }
    if (rows.length > 0) {
      return {
        format: 'Zeek JSON / NDJSON Flow Log',
        zeekRecords: rows.map(normalizeZeekRow).filter(Boolean),
      };
    }
  }

  // 2. Zeek TSV (#separator / #fields) or headered TSV/CSV
  const lines = trimmed.split(/\r?\n/);
  let sep = '\t';
  let fields = null;
  let logPath = 'conn';
  const records = [];

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line) continue;
    if (line.startsWith('#separator')) {
      const val = line.slice('#separator'.length).trim();
      sep = val === '\\x09' ? '\t' : val || '\t';
      continue;
    }
    if (line.startsWith('#path')) {
      logPath = line.split(/\s+/)[1] || 'conn';
      continue;
    }
    if (line.startsWith('#fields')) {
      fields = line.split(sep).slice(1).map((f) => f.trim());
      if (fields.length <= 1) fields = line.replace(/^#fields\s+/, '').split(/\s+/);
      continue;
    }
    if (line.startsWith('#')) continue;

    if (!fields) {
      // Fallback: treat first non-comment line as header if it contains id.orig_h or src_ip
      if (/id\.orig_h|src_ip|orig_h/i.test(line)) {
        sep = line.includes('\t') ? '\t' : ',';
        fields = line.split(sep).map((f) => f.trim());
        continue;
      }
      continue;
    }

    const cols = line.split(sep);
    const obj = { _path: logPath };
    for (let i = 0; i < fields.length; i++) {
      const v = cols[i];
      obj[fields[i]] = v === undefined || v === '-' || v === '(empty)' ? '' : v;
    }
    const norm = normalizeZeekRow(obj);
    if (norm) records.push(norm);
  }

  if (records.length === 0) return null;
  return {
    format: `Zeek TSV (${logPath}.log)`,
    zeekRecords: records,
  };
}

function normalizeZeekRow(r) {
  const srcIp = r['id.orig_h'] || r.src_ip || r.srcIp || r.orig_h || '';
  const dstIp = r['id.resp_h'] || r.dst_ip || r.dstIp || r.resp_h || '';
  if (!srcIp || !dstIp) return null;
  const tsRaw = Number(r.ts ?? r.timestamp ?? 0);
  const ts = Number.isFinite(tsRaw) ? tsRaw : Date.parse(String(r.ts || r.timestamp || '')) / 1000 || 0;
  return {
    ts,
    uid: r.uid || '',
    srcIp,
    srcPort: Number(r['id.orig_p'] ?? r.src_port ?? r.srcPort ?? 0) || 0,
    dstIp,
    dstPort: Number(r['id.resp_p'] ?? r.dst_port ?? r.dstPort ?? 0) || 0,
    proto: String(r.proto || 'tcp').toLowerCase(),
    service: String(r.service || '').toLowerCase(),
    duration: Number(r.duration) || 0,
    origBytes: Number(r.orig_bytes ?? r.orig_ip_bytes ?? r.bytes_out ?? 0) || 0,
    respBytes: Number(r.resp_bytes ?? r.resp_ip_bytes ?? r.bytes_in ?? 0) || 0,
    connState: r.conn_state || 'SF',
    origPkts: Number(r.orig_pkts ?? 1) || 1,
    respPkts: Number(r.resp_pkts ?? 0) || 0,
    query: r.query || '',
    qtype: r.qtype_name || r.qtype || '',
    sni: r.server_name || r.sni || '',
    ja3: r.ja3 || '',
    httpHost: r.host || '',
    httpUri: r.uri || '',
    httpUa: r.user_agent || '',
    httpMethod: r.method || '',
  };
}

// ---------------------------------------------------------------------------
// RITA-STYLE BEACON SCORING MATH
// ---------------------------------------------------------------------------
function quantile(sorted, q) {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  return sorted[base];
}

function computeRitaBeaconMetrics(timestamps, sizes) {
  const sortedTs = [...timestamps].sort((a, b) => a - b);
  const deltas = [];
  for (let i = 1; i < sortedTs.length; i++) {
    const dt = sortedTs[i] - sortedTs[i - 1];
    // Ignore sub-second TCP handshake packets within the same burst
    if (dt >= 0.5) deltas.push(dt);
  }
  if (deltas.length < 3) return null;

  const meanDt = deltas.reduce((s, x) => s + x, 0) / deltas.length;
  if (meanDt <= 0) return null;
  const varianceDt = deltas.reduce((s, x) => s + (x - meanDt) ** 2, 0) / deltas.length;
  const stdDt = Math.sqrt(varianceDt);
  const cv = stdDt / meanDt;

  const sortedDt = [...deltas].sort((a, b) => a - b);
  const q1 = quantile(sortedDt, 0.25);
  const med = quantile(sortedDt, 0.5);
  const q3 = quantile(sortedDt, 0.75);
  const iqr = q3 - q1;
  const bowleySkew = iqr > 0 ? Math.abs((q3 + q1 - 2 * med) / iqr) : 0;

  // Timing periodicity score (RITA-inspired: low CV + low Bowley skew + tight IQR)
  const cvScore = Math.max(0, 1 - Math.min(1, cv * 1.15));
  const skewScore = Math.max(0, 1 - Math.min(1, bowleySkew));
  const madmScore = Math.max(0, 1 - Math.min(1, iqr / Math.max(1, med)));
  const tsScore = 0.5 * cvScore + 0.25 * skewScore + 0.25 * madmScore;

  // Data size uniformity score
  let dsScore = 0.5;
  let meanBytes = 0;
  if (sizes && sizes.length >= 3) {
    meanBytes = sizes.reduce((s, x) => s + x, 0) / sizes.length;
    const varB = sizes.reduce((s, x) => s + (x - meanBytes) ** 2, 0) / sizes.length;
    const stdB = Math.sqrt(varB);
    const cvB = meanBytes > 0 ? stdB / meanBytes : 0;
    dsScore = Math.max(0, 1 - Math.min(1, cvB));
  }

  // Connection count confidence multiplier (4 bursts -> 0.85, 8+ bursts -> 1.0)
  const countFactor = Math.min(1, 0.7 + deltas.length * 0.04);
  const score = Number(Math.min(1, (0.68 * tsScore + 0.32 * dsScore) * countFactor).toFixed(3));
  const jitterPct = Number((cv * 100).toFixed(1));

  let verdict = 'NORMAL_TRAFFIC';
  if (score >= 0.78 && meanDt >= 3) verdict = 'C2_BEACON_HIGH';
  else if (score >= 0.58 && meanDt >= 2) verdict = 'PERIODIC_SUSPECT';

  return {
    bursts: deltas.length + 1,
    intervals: deltas.map((d) => Number(d.toFixed(2))),
    meanIntervalSec: Number(meanDt.toFixed(2)),
    medianIntervalSec: Number(med.toFixed(2)),
    stdDevSec: Number(stdDt.toFixed(2)),
    jitterPct,
    tsScore: Number(tsScore.toFixed(3)),
    dsScore: Number(dsScore.toFixed(3)),
    meanBytes: Math.round(meanBytes),
    score,
    verdict,
    firstSeen: sortedTs[0],
    lastSeen: sortedTs[sortedTs.length - 1],
  };
}

// ---------------------------------------------------------------------------
// MAIN ANALYZER: analyzeNetworkCapture(input, filename)
// ---------------------------------------------------------------------------
export function analyzeNetworkCapture(input, filename = 'capture.pcap') {
  let bytes;
  let text = '';
  if (typeof input === 'string') {
    text = input;
    bytes = new TextEncoder().encode(input);
  } else if (input instanceof Uint8Array) {
    bytes = input;
  } else if (input instanceof ArrayBuffer) {
    bytes = new Uint8Array(input);
  } else {
    bytes = new Uint8Array(0);
  }

  if (bytes.length === 0) {
    return {
      filename,
      format: 'Empty Input',
      sizeBytes: 0,
      error: 'Empty capture or log file.',
      summary: { packets: 0, flows: 0, beaconsHigh: 0, dnsTunnels: 0, riskScore: 0, verdict: 'CLEAN_BASELINE' },
      beacons: [],
      dnsProfiles: [],
      tlsFingerprints: [],
      httpRequests: [],
      flows: [],
      findings: [],
      timeline: [],
      mitreTechniques: [],
      generatedRules: { sigma: '', suricata: '' },
    };
  }

  let parsed = parseClassicPcap(bytes) || parsePcapNg(bytes);
  let sourceKind = 'pcap';
  if (!parsed) {
    if (!text) text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    parsed = parseZeekText(text);
    sourceKind = 'zeek';
  }

  if (!parsed || parsed.error) {
    return {
      filename,
      format: 'Unsupported Format',
      sizeBytes: bytes.length,
      error: parsed?.error || 'Could not detect PCAP, PCAPNG, Zeek TSV (#fields), or Zeek JSON/NDJSON structure.',
      summary: { packets: 0, flows: 0, beaconsHigh: 0, dnsTunnels: 0, riskScore: 0, verdict: 'PARSE_ERROR' },
      beacons: [],
      dnsProfiles: [],
      tlsFingerprints: [],
      httpRequests: [],
      flows: [],
      findings: [],
      timeline: [],
      mitreTechniques: [],
      generatedRules: { sigma: '', suricata: '' },
    };
  }

  // Unified accumulators
  const flowMap = new Map();
  const beaconSeries = new Map(); // key: srcIp->dstIp:dstPort/proto
  const dnsMap = new Map();       // baseDomain -> stats
  const tlsMap = new Map();       // ja3Hash|sni -> stats
  const httpList = [];
  const scannerHosts = new Map(); // srcIp -> { dstPorts: Set, dstIps: Set, synOnly: n }
  const timelineEvents = [];
  let totalPackets = 0;
  let totalBytes = 0;
  let minTs = Infinity;
  let maxTs = -Infinity;

  function recordDns(qname, qtype, srcIp, dstIp, ts) {
    if (!qname) return;
    const base = extractBaseDomain(qname);
    const sub = extractSubdomain(qname);
    if (!dnsMap.has(base)) {
      dnsMap.set(base, {
        baseDomain: base,
        queries: 0,
        uniqueSubs: new Set(),
        entropies: [],
        maxLabelLen: 0,
        qtypes: new Set(),
        sampleQueries: [],
        srcIps: new Set(),
      });
    }
    const d = dnsMap.get(base);
    d.queries++;
    d.qtypes.add(qtype || 'A');
    d.srcIps.add(srcIp);
    if (sub) {
      d.uniqueSubs.add(sub);
      d.entropies.push(stringEntropy(sub));
      const longest = sub.split('.').reduce((m, lbl) => Math.max(m, lbl.length), 0);
      if (longest > d.maxLabelLen) d.maxLabelLen = longest;
    }
    if (d.sampleQueries.length < 5 && !d.sampleQueries.includes(qname)) {
      d.sampleQueries.push(qname);
    }
    timelineEvents.push({ ts, kind: 'dns', label: `${qtype || 'A'} ${qname}`, srcIp, dstIp, bytes: qname.length });
  }

  function recordTls(ja3Hash, sni, ja3String, srcIp, dstIp, dstPort, ts) {
    const key = `${ja3Hash || 'none'}|${sni || dstIp}`;
    if (!tlsMap.has(key)) {
      const intel = ja3Hash ? JA3_INTEL.get(ja3Hash) : null;
      tlsMap.set(key, {
        ja3Hash: ja3Hash || 'N/A',
        ja3String: ja3String || '',
        sni: sni || '(raw IP / no SNI)',
        dstIp,
        dstPort,
        count: 0,
        srcIps: new Set(),
        intelLabel: intel ? intel.label : 'Unclassified TLS Client',
        severity: intel ? intel.severity : (!sni ? 'medium' : 'info'),
        techniques: intel ? intel.techniques : (!sni ? ['T1071.001'] : []),
      });
    }
    const t = tlsMap.get(key);
    t.count++;
    t.srcIps.add(srcIp);
    timelineEvents.push({ ts, kind: 'tls', label: `TLS ${sni || dstIp}`, srcIp, dstIp, bytes: 120 });
  }

  function recordHttp(http, srcIp, dstIp, dstPort, ts) {
    const suspiciousUa = !http.userAgent || /curl|python|powershell|go-http|wget|masscan|nuclei|sqlmap/i.test(http.userAgent);
    const uriEntropy = stringEntropy(http.uri || '');
    const suspiciousUri = (http.uri || '').length > 48 && uriEntropy > 4.2;
    httpList.push({
      ts,
      srcIp,
      dstIp,
      dstPort,
      method: http.method || 'GET',
      host: http.host || dstIp,
      uri: http.uri || '/',
      userAgent: http.userAgent || '(empty)',
      uriEntropy,
      suspicious: suspiciousUa || suspiciousUri,
      reason: suspiciousUa && suspiciousUri
        ? 'Automation UA + high-entropy URI'
        : suspiciousUa
          ? 'Script/CLI User-Agent'
          : suspiciousUri
            ? 'High-entropy URI payload'
            : 'Normal HTTP',
    });
    timelineEvents.push({ ts, kind: 'http', label: `${http.method} ${http.host || dstIp}${http.uri}`, srcIp, dstIp, bytes: (http.uri || '').length });
  }

  function touchScanner(srcIp, dstIp, dstPort, isSynOnly = false) {
    if (!scannerHosts.has(srcIp)) {
      scannerHosts.set(srcIp, { dstPorts: new Set(), dstIps: new Set(), synOnly: 0 });
    }
    const sc = scannerHosts.get(srcIp);
    if (dstPort > 0) sc.dstPorts.add(dstPort);
    sc.dstIps.add(dstIp);
    if (isSynOnly) sc.synOnly++;
  }

  if (sourceKind === 'pcap') {
    for (const pkt of parsed.packets) {
      totalPackets++;
      totalBytes += pkt.length;
      if (pkt.ts < minTs) minTs = pkt.ts;
      if (pkt.ts > maxTs) maxTs = pkt.ts;

      // Orient flow so ephemeral client -> server port (or lower port) is consistent
      const clientToServer = pkt.srcPort >= pkt.dstPort || pkt.dstPort <= 1024 || pkt.dstPort === 8080 || pkt.dstPort === 8443;
      const origIp = clientToServer ? pkt.srcIp : pkt.dstIp;
      const respIp = clientToServer ? pkt.dstIp : pkt.srcIp;
      const origPort = clientToServer ? pkt.srcPort : pkt.dstPort;
      const respPort = clientToServer ? pkt.dstPort : pkt.srcPort;

      const fKey = `${origIp}|${respIp}|${respPort}|${pkt.proto}`;
      if (!flowMap.has(fKey)) {
        flowMap.set(fKey, {
          srcIp: origIp,
          dstIp: respIp,
          dstPort: respPort,
          proto: pkt.proto,
          service: respPort === 443 ? 'tls' : respPort === 53 ? 'dns' : respPort === 80 ? 'http' : respPort === 22 ? 'ssh' : respPort === 445 ? 'smb' : '',
          packets: 0,
          origBytes: 0,
          respBytes: 0,
          firstTs: pkt.ts,
          lastTs: pkt.ts,
          connState: 'SF',
          clientPorts: new Set(),
        });
      }
      const fl = flowMap.get(fKey);
      fl.packets++;
      fl.clientPorts.add(origPort);
      if (clientToServer) fl.origBytes += pkt.length;
      else fl.respBytes += pkt.length;
      if (pkt.ts < fl.firstTs) fl.firstTs = pkt.ts;
      if (pkt.ts > fl.lastTs) fl.lastTs = pkt.ts;

      // Track outbound client->server burst timestamps for beaconing
      if (clientToServer && (pkt.proto === 'tcp' || pkt.proto === 'udp')) {
        const isSyn = (pkt.tcpFlags & 0x02) !== 0 && (pkt.tcpFlags & 0x10) === 0;
        const shouldRecordBeacon = pkt.proto === 'udp' || isSyn || pkt.payloadBytes > 0;
        if (shouldRecordBeacon) {
          if (!beaconSeries.has(fKey)) {
            beaconSeries.set(fKey, {
              srcIp: origIp,
              dstIp: respIp,
              dstPort: respPort,
              proto: pkt.proto,
              timestamps: [],
              sizes: [],
            });
          }
          const bs = beaconSeries.get(fKey);
          const lastTs = bs.timestamps[bs.timestamps.length - 1];
          // Collapse multi-packet burst within 0.4s into one session check-in
          if (lastTs === undefined || pkt.ts - lastTs >= 0.4) {
            bs.timestamps.push(pkt.ts);
            bs.sizes.push(pkt.payloadBytes || pkt.length);
            timelineEvents.push({ ts: pkt.ts, kind: 'flow', label: `${origIp} -> ${respIp}:${respPort}`, srcIp: origIp, dstIp: respIp, dstPort: respPort, bytes: pkt.length });
          }
        }
        touchScanner(origIp, respIp, respPort, isSyn);
      }

      if (pkt.dns && !pkt.dns.isResponse) {
        recordDns(pkt.dns.qname, pkt.dns.qtype, pkt.srcIp, pkt.dstIp, pkt.ts);
      }
      if (pkt.tls) {
        recordTls(pkt.tls.ja3Hash, pkt.tls.sni, pkt.tls.ja3String, pkt.srcIp, pkt.dstIp, pkt.dstPort, pkt.ts);
      }
      if (pkt.http) {
        recordHttp(pkt.http, pkt.srcIp, pkt.dstIp, pkt.dstPort, pkt.ts);
      }
    }
  } else {
    // Zeek flow records
    for (const r of parsed.zeekRecords) {
      totalPackets += r.origPkts + r.respPkts;
      totalBytes += r.origBytes + r.respBytes;
      if (r.ts < minTs) minTs = r.ts;
      if (r.ts > maxTs) maxTs = r.ts;

      const fKey = `${r.srcIp}|${r.dstIp}|${r.dstPort}|${r.proto}`;
      if (!flowMap.has(fKey)) {
        flowMap.set(fKey, {
          srcIp: r.srcIp,
          dstIp: r.dstIp,
          dstPort: r.dstPort,
          proto: r.proto,
          service: r.service || (r.dstPort === 443 ? 'tls' : r.dstPort === 53 ? 'dns' : r.dstPort === 80 ? 'http' : ''),
          packets: 0,
          origBytes: 0,
          respBytes: 0,
          firstTs: r.ts,
          lastTs: r.ts + r.duration,
          connState: r.connState,
          clientPorts: new Set(),
        });
      }
      const fl = flowMap.get(fKey);
      fl.packets += r.origPkts + r.respPkts;
      fl.origBytes += r.origBytes;
      fl.respBytes += r.respBytes;
      fl.clientPorts.add(r.srcPort);
      if (r.ts < fl.firstTs) fl.firstTs = r.ts;
      if (r.ts + r.duration > fl.lastTs) fl.lastTs = r.ts + r.duration;
      if (r.connState) fl.connState = r.connState;

      if (!beaconSeries.has(fKey)) {
        beaconSeries.set(fKey, {
          srcIp: r.srcIp,
          dstIp: r.dstIp,
          dstPort: r.dstPort,
          proto: r.proto,
          timestamps: [],
          sizes: [],
        });
      }
      const bs = beaconSeries.get(fKey);
      bs.timestamps.push(r.ts);
      bs.sizes.push(r.origBytes + r.respBytes);
      timelineEvents.push({ ts: r.ts, kind: 'flow', label: `${r.srcIp} -> ${r.dstIp}:${r.dstPort}`, srcIp: r.srcIp, dstIp: r.dstIp, dstPort: r.dstPort, bytes: r.origBytes + r.respBytes });

      touchScanner(r.srcIp, r.dstIp, r.dstPort, r.connState === 'S0' || r.connState === 'REJ');

      if (r.query) recordDns(r.query, r.qtype || 'TXT', r.srcIp, r.dstIp, r.ts);
      if (r.ja3 || r.sni) recordTls(r.ja3, r.sni, '', r.srcIp, r.dstIp, r.dstPort, r.ts);
      if (r.httpHost || r.httpUri) {
        recordHttp({ method: r.httpMethod || 'GET', host: r.httpHost, uri: r.httpUri, userAgent: r.httpUa }, r.srcIp, r.dstIp, r.dstPort, r.ts);
      }
    }
  }

  // Evaluate Beacon Candidates
  const beacons = [];
  for (const bs of beaconSeries.values()) {
    const metrics = computeRitaBeaconMetrics(bs.timestamps, bs.sizes);
    if (!metrics) continue;
    beacons.push({
      srcIp: bs.srcIp,
      dstIp: bs.dstIp,
      dstPort: bs.dstPort,
      proto: bs.proto,
      ...metrics,
    });
  }
  beacons.sort((a, b) => {
    const aExt = isPrivateIp(a.dstIp) && a.dstPort === 53 ? 0 : 1;
    const bExt = isPrivateIp(b.dstIp) && b.dstPort === 53 ? 0 : 1;
    if (bExt !== aExt) return bExt - aExt;
    return b.score - a.score || b.bursts - a.bursts;
  });

  // Evaluate DNS Tunneling / DGA profiles
  const dnsProfiles = [];
  for (const d of dnsMap.values()) {
    const avgEntropy = d.entropies.length
      ? Number((d.entropies.reduce((s, x) => s + x, 0) / d.entropies.length).toFixed(3))
      : 0;
    const isTunnel =
      (avgEntropy >= 3.55 && d.uniqueSubs.size >= 4 && d.maxLabelLen >= 18) ||
      (d.qtypes.has('TXT') && d.uniqueSubs.size >= 5 && avgEntropy >= 3.2) ||
      (d.qtypes.has('NULL') && d.queries >= 4);
    const isDga = !isTunnel && avgEntropy >= 3.7 && d.uniqueSubs.size >= 6;
    dnsProfiles.push({
      baseDomain: d.baseDomain,
      queries: d.queries,
      uniqueSubdomains: d.uniqueSubs.size,
      avgSubEntropy: avgEntropy,
      maxLabelLen: d.maxLabelLen,
      qtypes: [...d.qtypes],
      sampleQueries: d.sampleQueries,
      verdict: isTunnel ? 'DNS_TUNNEL_SUSPECT' : isDga ? 'DGA_SUSPECT' : 'NORMAL_DNS',
    });
  }
  dnsProfiles.sort((a, b) => b.avgSubEntropy - a.avgSubEntropy || b.uniqueSubdomains - a.uniqueSubdomains);

  // Serialize TLS & Flows
  const tlsFingerprints = [...tlsMap.values()].map((t) => ({
    ...t,
    srcIps: [...t.srcIps],
  }));
  tlsFingerprints.sort((a, b) => (b.severity === 'high' ? 1 : 0) - (a.severity === 'high' ? 1 : 0) || b.count - a.count);

  const flows = [...flowMap.values()]
    .map((f) => ({
      srcIp: f.srcIp,
      dstIp: f.dstIp,
      dstPort: f.dstPort,
      proto: f.proto,
      service: f.service || f.proto,
      packets: f.packets,
      origBytes: f.origBytes,
      respBytes: f.respBytes,
      totalBytes: f.origBytes + f.respBytes,
      durationSec: Number(Math.max(0, f.lastTs - f.firstTs).toFixed(2)),
      sessions: f.clientPorts.size,
      connState: f.connState,
      exfilRatio: Number((f.origBytes / Math.max(1, f.respBytes)).toFixed(2)),
    }))
    .sort((a, b) => b.totalBytes - a.totalBytes || b.packets - a.packets);

  // Synthesize High-Signal Security Findings & ATT&CK Technique Mapping
  const findings = [];
  const techSet = new Set();

  for (const b of beacons) {
    if (b.verdict === 'C2_BEACON_HIGH') {
      findings.push({
        id: `beacon-${b.srcIp}-${b.dstIp}-${b.dstPort}`,
        severity: 'high',
        category: 'C2 Beaconing',
        title: `Periodic C2 Beacon: ${b.srcIp} -> ${b.dstIp}:${b.dstPort} (${b.proto.toUpperCase()})`,
        evidence: `RITA score ${b.score.toFixed(2)} | mean ${b.meanIntervalSec}s (jitter ${b.jitterPct}%) across ${b.bursts} bursts`,
        techniques: ['T1071.001', 'T1573'],
      });
      techSet.add('T1071.001');
      techSet.add('T1573');
    } else if (b.verdict === 'PERIODIC_SUSPECT') {
      findings.push({
        id: `periodic-${b.srcIp}-${b.dstIp}-${b.dstPort}`,
        severity: 'medium',
        category: 'Periodic Callback',
        title: `Periodic Polling Candidate: ${b.srcIp} -> ${b.dstIp}:${b.dstPort}`,
        evidence: `Score ${b.score.toFixed(2)} | mean ${b.meanIntervalSec}s (jitter ${b.jitterPct}%) across ${b.bursts} bursts`,
        techniques: ['T1071.001'],
      });
      techSet.add('T1071.001');
    }
  }

  for (const d of dnsProfiles) {
    if (d.verdict === 'DNS_TUNNEL_SUSPECT' || d.verdict === 'DGA_SUSPECT') {
      findings.push({
        id: `dns-${d.baseDomain}`,
        severity: 'high',
        category: d.verdict === 'DNS_TUNNEL_SUSPECT' ? 'DNS Tunneling' : 'DGA Activity',
        title: `${d.verdict === 'DNS_TUNNEL_SUSPECT' ? 'DNS Tunneling' : 'DGA Pattern'} on *.${d.baseDomain}`,
        evidence: `${d.uniqueSubdomains} unique subdomains | avg H=${d.avgSubEntropy} b/char | max label ${d.maxLabelLen} | QTYPE: ${d.qtypes.join(',')}`,
        techniques: ['T1071.004', 'T1568.002'],
      });
      techSet.add('T1071.004');
      techSet.add('T1568.002');
    }
  }

  for (const t of tlsFingerprints) {
    if (t.severity === 'high') {
      findings.push({
        id: `ja3-${t.ja3Hash}`,
        severity: 'high',
        category: 'TLS JA3 Match',
        title: `Suspicious JA3 ${t.ja3Hash} -> ${t.sni}`,
        evidence: `${t.intelLabel} (${t.count} handshakes from ${t.srcIps.join(', ')})`,
        techniques: t.techniques.length ? t.techniques : ['T1573'],
      });
      for (const tc of t.techniques) techSet.add(tc);
    }
  }

  for (const fl of flows) {
    if (!isPrivateIp(fl.dstIp) && fl.origBytes >= 500000 && fl.exfilRatio >= 5) {
      findings.push({
        id: `exfil-${fl.srcIp}-${fl.dstIp}`,
        severity: 'high',
        category: 'Exfiltration Asymmetry',
        title: `Outbound Data Transfer: ${fl.srcIp} -> ${fl.dstIp}:${fl.dstPort}`,
        evidence: `${(fl.origBytes / 1024 / 1024).toFixed(2)} MB sent vs ${(fl.respBytes / 1024).toFixed(1)} KB received (${fl.exfilRatio}x outbound ratio)`,
        techniques: ['T1041', 'T1048'],
      });
      techSet.add('T1041');
      techSet.add('T1048');
    }
  }

  for (const [srcIp, sc] of scannerHosts.entries()) {
    if (sc.dstPorts.size >= 8 || sc.dstIps.size >= 5) {
      findings.push({
        id: `scan-${srcIp}`,
        severity: 'medium',
        category: 'Network Discovery / Sweep',
        title: `Internal Sweep from ${srcIp}`,
        evidence: `Touched ${sc.dstIps.size} distinct hosts across ${sc.dstPorts.size} distinct ports (${sc.synOnly} unanswered/rejected)`,
        techniques: ['T1046', 'T1021.002'],
      });
      techSet.add('T1046');
      if ([...sc.dstPorts].some((p) => p === 445 || p === 22)) techSet.add('T1021.002');
    }
  }

  const suspHttp = httpList.filter((h) => h.suspicious);
  if (suspHttp.length > 0) {
    findings.push({
      id: 'http-suspicious',
      severity: 'medium',
      category: 'Suspicious HTTP Client',
      title: `${suspHttp.length} Script/Anomalous HTTP Request(s)`,
      evidence: `${suspHttp[0].method} ${suspHttp[0].host}${suspHttp[0].uri} (UA: ${suspHttp[0].userAgent})`,
      techniques: ['T1071.001'],
    });
    techSet.add('T1071.001');
  }

  const highCount = findings.filter((f) => f.severity === 'high').length;
  const medCount = findings.filter((f) => f.severity === 'medium').length;
  const riskScore = Math.min(100, highCount * 30 + medCount * 15);
  const verdict = riskScore >= 60 ? 'HIGH_RISK' : riskScore >= 25 ? 'SUSPICIOUS' : 'CLEAN_BASELINE';

  // Generate Defensive Sigma & Suricata Rules from top indicators
  const generatedRules = synthesizeNetworkRules({ beacons, dnsProfiles, tlsFingerprints, flows });

  const spanSec = minTs < Infinity && maxTs >= minTs ? Number((maxTs - minTs).toFixed(2)) : 0;

  return {
    filename,
    format: parsed.format,
    sizeBytes: bytes.length,
    summary: {
      packets: totalPackets,
      flows: flows.length,
      totalBytes,
      spanSec,
      beaconsHigh: beacons.filter((b) => b.verdict === 'C2_BEACON_HIGH').length,
      beaconsSuspect: beacons.filter((b) => b.verdict === 'PERIODIC_SUSPECT').length,
      dnsTunnels: dnsProfiles.filter((d) => d.verdict !== 'NORMAL_DNS').length,
      ja3Suspicious: tlsFingerprints.filter((t) => t.severity === 'high').length,
      findingsCount: findings.length,
      riskScore,
      verdict,
    },
    beacons,
    dnsProfiles,
    tlsFingerprints,
    httpRequests: httpList.slice(0, 80),
    flows: flows.slice(0, 120),
    findings,
    timeline: timelineEvents.slice(0, 300),
    mitreTechniques: [...techSet],
    generatedRules,
  };
}

function synthesizeNetworkRules({ beacons, dnsProfiles, tlsFingerprints, flows }) {
  const topBeacon =
    beacons.find((b) => b.verdict === 'C2_BEACON_HIGH' && !isPrivateIp(b.dstIp)) ||
    beacons.find((b) => b.verdict === 'C2_BEACON_HIGH') ||
    beacons[0];
  const topDns = dnsProfiles.find((d) => d.verdict !== 'NORMAL_DNS');
  const topTls = tlsFingerprints.find((t) => t.severity === 'high');
  const topExfil = flows.find((f) => !isPrivateIp(f.dstIp) && f.exfilRatio >= 5 && f.origBytes >= 500000);

  const sigmaLines = [
    'title: Zoth Auto-Synthesized Network C2 / Exfil Detection',
    'id: zoth-net-auto-001',
    'status: experimental',
    'level: high',
    'logsource:',
    '  category: network_connection',
    '  product: zeek',
    'detection:',
  ];

  const condParts = [];
  if (topBeacon) {
    sigmaLines.push('  selection_beacon:');
    sigmaLines.push(`    DestinationIp: '${topBeacon.dstIp}'`);
    sigmaLines.push(`    DestinationPort: ${topBeacon.dstPort}`);
    condParts.push('selection_beacon');
  }
  if (topDns) {
    sigmaLines.push('  selection_dns_tunnel:');
    sigmaLines.push(`    QueryName|endswith: '.${topDns.baseDomain}'`);
    condParts.push('selection_dns_tunnel');
  }
  if (topTls && topTls.ja3Hash && topTls.ja3Hash !== 'N/A') {
    sigmaLines.push('  selection_ja3:');
    sigmaLines.push(`    ja3: '${topTls.ja3Hash}'`);
    condParts.push('selection_ja3');
  }
  if (condParts.length === 0) {
    sigmaLines.push('  selection_baseline:');
    sigmaLines.push("    DestinationPort: [443, 53]");
    condParts.push('selection_baseline');
  }
  sigmaLines.push(`  condition: ${condParts.join(' or ')}`);
  sigmaLines.push('tags:');
  sigmaLines.push('  - attack.command_and_control');
  if (topBeacon) sigmaLines.push('  - attack.t1071.001');
  if (topDns) sigmaLines.push('  - attack.t1071.004');
  if (topExfil) sigmaLines.push('  - attack.t1041');

  const suriLines = [];
  let sid = 9100001;
  if (topBeacon) {
    suriLines.push(
      `alert ${topBeacon.proto} $HOME_NET any -> ${topBeacon.dstIp} ${topBeacon.dstPort} (msg:"ZOTH C2 Periodic Beacon ${topBeacon.dstIp}:${topBeacon.dstPort} (~${topBeacon.meanIntervalSec}s)"; flow:to_server; threshold:type both, track by_src, count 4, seconds ${Math.max(60, Math.round(topBeacon.meanIntervalSec * 5))}; classtype:trojan-activity; sid:${sid++}; rev:1;)`
    );
  }
  if (topDns) {
    suriLines.push(
      `alert dns $HOME_NET any -> any 53 (msg:"ZOTH High-Entropy DNS Tunnel *.${topDns.baseDomain}"; dns.query; content:".${topDns.baseDomain}"; endswith; bsize:>32; classtype:bad-unknown; sid:${sid++}; rev:1;)`
    );
  }
  if (topTls && topTls.ja3Hash && topTls.ja3Hash !== 'N/A') {
    suriLines.push(
      `alert tls $HOME_NET any -> $EXTERNAL_NET any (msg:"ZOTH Suspicious TLS JA3 ${topTls.ja3Hash}"; ja3.hash; content:"${topTls.ja3Hash}"; classtype:trojan-activity; sid:${sid++}; rev:1;)`
    );
  }
  if (topExfil) {
    suriLines.push(
      `alert ${topExfil.proto} ${topExfil.srcIp} any -> ${topExfil.dstIp} ${topExfil.dstPort} (msg:"ZOTH Outbound Exfiltration Asymmetry (${topExfil.exfilRatio}x)"; flow:established,to_server; classtype:policy-violation; sid:${sid++}; rev:1;)`
    );
  }
  if (suriLines.length === 0) {
    suriLines.push(
      `# No high-risk indicators triggered in this capture — baseline monitoring template:\nalert tcp $HOME_NET any -> $EXTERNAL_NET 443 (msg:"ZOTH Baseline TLS Monitor"; flow:established,to_server; sid:9100000; rev:1;)`
    );
  }

  return {
    sigma: sigmaLines.join('\n'),
    suricata: suriLines.join('\n'),
  };
}

// ---------------------------------------------------------------------------
// BYTE-ACCURATE BINARY PCAP & ZEEK SPECIMEN GENERATORS
// ---------------------------------------------------------------------------
function ipStrToBytes(ip) {
  return ip.split('.').map((n) => Number(n) & 0xff);
}

function buildDnsQueryBytes(qname, qtype = 16, txid = 0x4242) {
  const labels = qname.split('.').filter(Boolean);
  const qBytes = [];
  for (const lbl of labels) {
    const enc = new TextEncoder().encode(lbl);
    qBytes.push(enc.length, ...enc);
  }
  qBytes.push(0);
  const out = new Uint8Array(12 + qBytes.length + 4);
  const dv = new DataView(out.buffer);
  dv.setUint16(0, txid, false);
  dv.setUint16(2, 0x0100, false); // standard query RD=1
  dv.setUint16(4, 1, false);      // QDCOUNT=1
  out.set(qBytes, 12);
  dv.setUint16(12 + qBytes.length, qtype, false);
  dv.setUint16(12 + qBytes.length + 2, 1, false); // IN
  return out;
}

function buildTlsClientHelloBytes(sni, ciphers, extensions, curves) {
  const extParts = [];
  for (const extType of extensions) {
    let data = new Uint8Array(0);
    if (extType === 0 && sni) {
      const sniBytes = new TextEncoder().encode(sni);
      data = new Uint8Array(5 + sniBytes.length);
      const dv = new DataView(data.buffer);
      dv.setUint16(0, 3 + sniBytes.length, false);
      data[2] = 0; // host_name
      dv.setUint16(3, sniBytes.length, false);
      data.set(sniBytes, 5);
    } else if (extType === 10) {
      data = new Uint8Array(2 + curves.length * 2);
      const dv = new DataView(data.buffer);
      dv.setUint16(0, curves.length * 2, false);
      curves.forEach((c, idx) => dv.setUint16(2 + idx * 2, c, false));
    } else if (extType === 11) {
      data = new Uint8Array([1, 0]); // uncompressed
    }
    const block = new Uint8Array(4 + data.length);
    const bdv = new DataView(block.buffer);
    bdv.setUint16(0, extType, false);
    bdv.setUint16(2, data.length, false);
    block.set(data, 4);
    extParts.push(block);
  }

  const extTotalLen = extParts.reduce((s, p) => s + p.length, 0);
  const bodyLen = 2 + 32 + 1 + 2 + ciphers.length * 2 + 2 + 2 + extTotalLen;
  const record = new Uint8Array(5 + 4 + bodyLen);
  const dv = new DataView(record.buffer);
  record[0] = 0x16; // Handshake
  dv.setUint16(1, 0x0301, false);
  dv.setUint16(3, 4 + bodyLen, false);
  record[5] = 0x01; // ClientHello
  record[6] = (bodyLen >> 16) & 0xff;
  record[7] = (bodyLen >> 8) & 0xff;
  record[8] = bodyLen & 0xff;
  let p = 9;
  dv.setUint16(p, 0x0303, false); // TLS 1.2 legacy version (771)
  p += 2;
  for (let i = 0; i < 32; i++) record[p++] = (i * 19 + 7) & 0xff;
  record[p++] = 0; // session_id len
  dv.setUint16(p, ciphers.length * 2, false);
  p += 2;
  for (const c of ciphers) {
    dv.setUint16(p, c, false);
    p += 2;
  }
  record[p++] = 1; // compression methods len
  record[p++] = 0; // null
  dv.setUint16(p, extTotalLen, false);
  p += 2;
  for (const ep of extParts) {
    record.set(ep, p);
    p += ep.length;
  }
  return record;
}

function wrapEthernetIpv4Packet({ srcIp, dstIp, proto, srcPort, dstPort, tcpFlags = 0x18, payload = new Uint8Array(0) }) {
  const l4Len = proto === 6 ? 20 + payload.length : 8 + payload.length;
  const ipTotalLen = 20 + l4Len;
  const frame = new Uint8Array(14 + ipTotalLen);
  const dv = new DataView(frame.buffer);

  // Ethernet II header (dst MAC, src MAC, EtherType IPv4 0x0800)
  frame.set([0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff], 0);
  dv.setUint16(12, 0x0800, false);

  // IPv4 header
  const ipOff = 14;
  frame[ipOff] = 0x45;
  dv.setUint16(ipOff + 2, ipTotalLen, false);
  frame[ipOff + 8] = 64; // TTL
  frame[ipOff + 9] = proto;
  frame.set(ipStrToBytes(srcIp), ipOff + 12);
  frame.set(ipStrToBytes(dstIp), ipOff + 16);

  const l4Off = 34;
  dv.setUint16(l4Off, srcPort, false);
  dv.setUint16(l4Off + 2, dstPort, false);
  if (proto === 6) {
    frame[l4Off + 12] = 0x50; // data offset = 5 (20 bytes)
    frame[l4Off + 13] = tcpFlags;
    dv.setUint16(l4Off + 14, 65535, false);
    frame.set(payload, l4Off + 20);
  } else {
    dv.setUint16(l4Off + 4, l4Len, false);
    frame.set(payload, l4Off + 8);
  }
  return frame;
}

function packClassicPcap(records) {
  let totalSize = 24;
  for (const r of records) totalSize += 16 + r.frame.length;
  const buf = new Uint8Array(totalSize);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, 0xa1b2c3d4, true); // LE microsecond magic
  dv.setUint16(4, 2, true);          // major 2
  dv.setUint16(6, 4, true);          // minor 4
  dv.setUint32(16, 65535, true);     // snaplen
  dv.setUint32(20, 1, true);         // DLT_EN10MB

  let off = 24;
  for (const r of records) {
    const sec = Math.floor(r.ts);
    const usec = Math.round((r.ts - sec) * 1e6);
    dv.setUint32(off, sec, true);
    dv.setUint32(off + 4, usec, true);
    dv.setUint32(off + 8, r.frame.length, true);
    dv.setUint32(off + 12, r.frame.length, true);
    off += 16;
    buf.set(r.frame, off);
    off += r.frame.length;
  }
  return buf;
}

export function createNetSpecimen(id = 'pcap-c2-beacon') {
  const baseTs = 1765728000; // deterministic UTC epoch

  if (id === 'zeek-dns-tunnel') {
    const header = [
      '#separator \\x09',
      '#set_separator\t,',
      '#empty_field\t(empty)',
      '#unset_field\t-',
      '#path\tconn',
      '#fields\tts\tuid\tid.orig_h\tid.orig_p\tid.resp_h\tid.resp_p\tproto\tservice\tduration\torig_bytes\tresp_bytes\tconn_state\torig_pkts\tresp_pkts\tquery\tqtype_name\tserver_name\tja3\thost\turi\tuser_agent',
    ];
    const rows = [];
    // 1. Periodic C2 beacon over HTTPS (12 check-ins every 45s +/- 1.5s)
    const jitter = [0, 1.1, -0.8, 0.5, -1.2, 0.9, -0.4, 1.3, -0.7, 0.6, -1.0, 0.4];
    for (let i = 0; i < 12; i++) {
      const ts = (baseTs + i * 45 + jitter[i]).toFixed(3);
      rows.push(`${ts}\tCbcn${i}\t10.42.8.19\t${51000 + i}\t203.0.113.88\t443\ttcp\tssl\t0.42\t${640 + (i % 3) * 12}\t${1820 + (i % 2) * 16}\tSF\t6\t7\t-\t-\tsync-edge.lab.invalid\t${SPECIMEN_IMPLANT_JA3_HASH}\t-\t-\t-`);
    }
    // 2. DNS TXT Tunneling (10 high-entropy hex/base32 subdomains)
    const dnsChunks = [
      '9f4a8c2e1b7d603f8a1e4c9b2d7f0a31',
      '3c7e1a9d4f2b806c5e1a7d3b9f2c4e80',
      'e81b6f3a9d2c407e1f5b8a3d6c9e204f',
      '5d2c9a7e1f4b803d6a2c7e9f1b4d805a',
      'a74f1c8e3b9d206a5f1c7e4b8d3a902e',
      '2b9e4d7a1c6f803b5d2e9a4c7f1b806d',
      '7e3a9c1f4d8b205e6a3c9f1d4b8e207c',
      'c18d5f2a7e4b903c6d1f8a2e5b7c904a',
      '4f9b2e6c1a8d307f5b9e2c6a1d8f304e',
      '8a2d7f1c9e4b503a6d2f7c1e9b4a508d',
    ];
    dnsChunks.forEach((chunk, i) => {
      const ts = (baseTs + 30 + i * 11.2).toFixed(3);
      rows.push(`${ts}\tCdns${i}\t10.42.8.19\t${54000 + i}\t10.42.0.53\t53\tudp\tdns\t0.03\t98\t244\tSF\t1\t1\t${chunk}.t.exfil.lab.invalid\tTXT\t-\t-\t-\t-\t-`);
    });
    // 3. Asymmetric Outbound Exfiltration (14.8 MB sent, 42 KB received)
    rows.push(`${(baseTs + 260).toFixed(3)}\tCexf0\t10.42.8.19\t55102\t198.51.100.204\t8443\ttcp\tssl\t84.50\t15518924\t43008\tSF\t10820\t412\t-\t-\tarchive-drop.lab.invalid\t-\t-\t-\t-`);
    // 4. Internal SMB/SSH Sweep (10 internal hosts/ports from 10.42.8.22)
    const sweepPorts = [22, 80, 135, 139, 443, 445, 3389, 5985, 8080, 9200];
    sweepPorts.forEach((p, i) => {
      const ts = (baseTs + 120 + i * 0.6).toFixed(3);
      rows.push(`${ts}\tCswp${i}\t10.42.8.22\t${49100 + i}\t10.42.8.${100 + i}\t${p}\ttcp\t-\t0.01\t60\t0\tS0\t1\t0\t-\t-\t-\t-\t-\t-\t-`);
    });
    // 5. Normal baseline corporate traffic (irregular intervals)
    const benignOffsets = [4, 29, 118, 211, 389, 412];
    benignOffsets.forEach((off, i) => {
      rows.push(`${(baseTs + off).toFixed(3)}\tCben${i}\t10.42.8.14\t${58000 + i}\t93.184.216.34\t443\ttcp\tssl\t1.85\t${1200 + i * 740}\t${9400 + i * 5200}\tSF\t14\t22\t-\t-\tdocs.nullai.tech\t${SPECIMEN_BROWSER_JA3_HASH}\t-\t-\t-`);
    });

    const tsv = [...header, ...rows].join('\n') + '\n';
    return {
      id: 'zeek-dns-tunnel',
      filename: 'specimen_zeek_dns_tunnel_conn.log',
      mime: 'text/tab-separated-values',
      bytes: new TextEncoder().encode(tsv),
    };
  }

  if (id === 'pcap-benign-baseline') {
    const records = [];
    const browserHello = buildTlsClientHelloBytes(
      'docs.nullai.tech',
      [4865, 4866, 4867, 49195, 49199, 49196, 49200, 52393, 52392],
      [0, 5, 10, 11, 13, 16, 23, 35, 43, 45, 51, 65281],
      [29, 23, 24, 25]
    );
    const irregular = [0, 3.4, 27.9, 91.2, 244.6, 256.1, 418.7];
    irregular.forEach((dt, i) => {
      const dnsFrame = wrapEthernetIpv4Packet({
        srcIp: '10.42.8.14',
        dstIp: '10.42.0.53',
        proto: 17,
        srcPort: 53000 + i,
        dstPort: 53,
        payload: buildDnsQueryBytes(i % 2 === 0 ? 'docs.nullai.tech' : 'github.com', 1, 0x1000 + i),
      });
      records.push({ ts: baseTs + dt, frame: dnsFrame });

      const tlsFrame = wrapEthernetIpv4Packet({
        srcIp: '10.42.8.14',
        dstIp: '93.184.216.34',
        proto: 6,
        srcPort: 56000 + i,
        dstPort: 443,
        tcpFlags: 0x18,
        payload: i % 2 === 0 ? browserHello : new Uint8Array(240 + i * 311),
      });
      records.push({ ts: baseTs + dt + 0.15, frame: tlsFrame });
    });
    return {
      id: 'pcap-benign-baseline',
      filename: 'specimen_benign_baseline.pcap',
      mime: 'application/vnd.tcpdump.pcap',
      bytes: packClassicPcap(records),
    };
  }

  // Default: 'pcap-c2-beacon' — binary PCAP with periodic HTTPS C2 beacon + Go/Sliver JA3 + DNS TXT tunneling + HTTP script + benign noise
  const records = [];
  const implantHello = buildTlsClientHelloBytes(
    'cdn-telemetry.lab.invalid',
    [49195, 49199, 49196, 49200, 52393, 52392, 49171, 49172],
    [0, 5, 10, 11, 13, 23, 65281],
    [29, 23, 24]
  );
  const browserHello = buildTlsClientHelloBytes(
    'docs.nullai.tech',
    [4865, 4866, 4867, 49195, 49199, 49196, 49200, 52393, 52392],
    [0, 5, 10, 11, 13, 16, 23, 35, 43, 45, 51, 65281],
    [29, 23, 24, 25]
  );

  // 1. Periodic C2 Beacon: 10 check-ins every 60s +/- ~2s jitter
  const beaconJitter = [0, 1.8, -1.4, 0.9, -2.1, 1.2, -0.7, 1.6, -1.5, 0.8];
  for (let i = 0; i < 10; i++) {
    const ts = baseTs + i * 60 + beaconJitter[i];
    records.push({
      ts,
      frame: wrapEthernetIpv4Packet({
        srcIp: '10.42.8.19',
        dstIp: '198.51.100.77',
        proto: 6,
        srcPort: 50200 + i,
        dstPort: 443,
        tcpFlags: 0x18,
        payload: implantHello,
      }),
    });
    // Small uniform server ACK/tasking reply
    records.push({
      ts: ts + 0.12,
      frame: wrapEthernetIpv4Packet({
        srcIp: '198.51.100.77',
        dstIp: '10.42.8.19',
        proto: 6,
        srcPort: 443,
        dstPort: 50200 + i,
        tcpFlags: 0x18,
        payload: new Uint8Array(128),
      }),
    });
  }

  // 2. DNS TXT Tunneling bursts (7 high-entropy hex labels)
  const labels = [
    '7f9a2c4e8b1d603f9a4c2e8b1d7f0a52',
    'b4e19c7a3d2f806b5e1a9c7d3f2b804e',
    '2d8f4a1c9e6b307d5f8a2c4e1b9d603a',
    'e61c9b4f2a7d805e3c1b9f4a2d7e806c',
    '9a3e7d1b5c8f204a6e3d9b1c5f8a207e',
    '4c8b1f6e3a9d702c5b8f1e6a3d9c704b',
    'd27a5e9c1f4b806d3a7e5c9f1b4d802a',
  ];
  const dnsOffsets = [18.0, 32.4, 67.1, 83.5, 131.8, 159.2, 204.7];
  labels.forEach((lbl, i) => {
    records.push({
      ts: baseTs + dnsOffsets[i],
      frame: wrapEthernetIpv4Packet({
        srcIp: '10.42.8.19',
        dstIp: '10.42.0.53',
        proto: 17,
        srcPort: 54100 + i,
        dstPort: 53,
        payload: buildDnsQueryBytes(`${lbl}.c2.exfil.lab.invalid`, 16, 0x7000 + i),
      }),
    });
  });

  // 3. Suspicious curl HTTP staging probe
  const httpPayload = new TextEncoder().encode(
    'GET /api/v1/stage?k=9f4a8c2e1b7d603f8a1e4c9b2d7f0a31e81b6f3a9d2c407e HTTP/1.1\r\nHost: 198.51.100.77\r\nUser-Agent: curl/8.5.0\r\nAccept: */*\r\n\r\n'
  );
  records.push({
    ts: baseTs + 95.4,
    frame: wrapEthernetIpv4Packet({
      srcIp: '10.42.8.19',
      dstIp: '198.51.100.77',
      proto: 6,
      srcPort: 51990,
      dstPort: 80,
      tcpFlags: 0x18,
      payload: httpPayload,
    }),
  });

  // 4. Normal benign baseline traffic (irregular timestamps, browser TLS 1.3 JA3)
  [12.3, 47.8, 169.4, 312.9, 495.2].forEach((dt, i) => {
    records.push({
      ts: baseTs + dt,
      frame: wrapEthernetIpv4Packet({
        srcIp: '10.42.8.14',
        dstIp: '93.184.216.34',
        proto: 6,
        srcPort: 59000 + i,
        dstPort: 443,
        tcpFlags: 0x18,
        payload: browserHello,
      }),
    });
    records.push({
      ts: baseTs + dt - 0.1,
      frame: wrapEthernetIpv4Packet({
        srcIp: '10.42.8.14',
        dstIp: '10.42.0.53',
        proto: 17,
        srcPort: 59500 + i,
        dstPort: 53,
        payload: buildDnsQueryBytes('docs.nullai.tech', 1, 0x2000 + i),
      }),
    });
  });

  records.sort((a, b) => a.ts - b.ts);
  return {
    id: 'pcap-c2-beacon',
    filename: 'specimen_c2_beacon_dns_tunnel.pcap',
    mime: 'application/vnd.tcpdump.pcap',
    bytes: packClassicPcap(records),
  };
}

export const NET_SPECIMENS = [
  { id: 'pcap-c2-beacon', label: 'PCAP C2 Beacon + DNS Tunnel', format: 'Binary .pcap' },
  { id: 'zeek-dns-tunnel', label: 'Zeek TSV Sweep + Exfil', format: 'Zeek conn.log' },
  { id: 'pcap-benign-baseline', label: 'PCAP Benign Baseline', format: 'Binary .pcap' },
];

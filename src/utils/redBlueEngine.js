/**
 * Zoth Red/Blue Team Wing — Pure Zero-Dependency Security Analysis Engine
 *
 * Modules:
 *  1. PE32/PE32+ & ELF32/ELF64 Static Binary Dissector (headers, sections, exact Shannon entropy,
 *     security mitigations NX/ASLR/DEP/CFG/RELRO, imports, ASCII + UTF-16LE strings,
 *     CAPA-style capability → MITRE ATT&CK mapping, deterministic real synthetic specimens, hex viewer)
 *  2. Sigma YAML Parser, Live Event Evaluator, and 4-Target SIEM Transpiler (Splunk/Elastic/Wazuh/SQL)
 *  3. YARA Rule Parser & Byte-Offset Pattern Scanner (ascii, wide, nocase, hex wildcards ??, condition eval)
 *  4. MITRE ATT&CK Coverage Matrix Scorer & ATT&CK Navigator v4.5 JSON Layer Exporter
 *  5. Isolated Loopback Red/Blue Lab docker-compose.yml Generator
 *
 * 100% client-side / SSR-safe ESM — runs identically in browser, Node server, CLI, and MCP.
 */

import { MITRE_TACTICS, SIGMA_PRESETS, YARA_PRESETS } from './redBluePresets.js';

// ---------------------------------------------------------------------------
// 1. BYTE UTILITIES & SHANNON ENTROPY
// ---------------------------------------------------------------------------

export function computeEntropy(bytes, start = 0, end = bytes.length) {
  const len = Math.max(0, Math.min(end, bytes.length) - Math.max(0, start));
  if (len === 0) return 0;
  const counts = new Uint32Array(256);
  const s = Math.max(0, start);
  const e = s + len;
  for (let i = s; i < e; i++) counts[bytes[i]]++;
  let h = 0;
  for (let i = 0; i < 256; i++) {
    const c = counts[i];
    if (c > 0) {
      const p = c / len;
      h -= p * Math.log2(p);
    }
  }
  return Number(h.toFixed(4));
}

export function fnv1aHex(bytes) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= bytes[i] ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export async function sha256Hex(bytes) {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const buf = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return fnv1aHex(bytes);
}

export function formatHexSlice(bytes, offset = 0, length = 256) {
  const start = Math.max(0, Math.min(offset, bytes.length));
  const end = Math.min(bytes.length, start + Math.max(16, Math.min(length, 2048)));
  const lines = [];
  for (let i = start; i < end; i += 16) {
    const hexParts = [];
    let ascii = '';
    for (let j = 0; j < 16; j++) {
      if (i + j < end) {
        const b = bytes[i + j];
        hexParts.push(b.toString(16).padStart(2, '0'));
        ascii += b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.';
      } else {
        hexParts.push('  ');
        ascii += ' ';
      }
    }
    const addr = i.toString(16).padStart(8, '0');
    lines.push(`${addr}  ${hexParts.slice(0, 8).join(' ')}  ${hexParts.slice(8).join(' ')}  |${ascii}|`);
  }
  return lines.join('\n');
}

function readCString(bytes, offset, maxLen = 128) {
  let out = '';
  const limit = Math.min(bytes.length, offset + maxLen);
  for (let i = offset; i < limit; i++) {
    const b = bytes[i];
    if (b === 0) break;
    if (b >= 0x20 && b <= 0x7e) out += String.fromCharCode(b);
  }
  return out;
}

export function extractStrings(bytes, minLen = 5, maxStrings = 300) {
  const results = [];
  const seen = new Set();

  // ASCII scan
  let start = -1;
  for (let i = 0; i <= bytes.length; i++) {
    const b = i < bytes.length ? bytes[i] : 0;
    if (b >= 0x20 && b <= 0x7e) {
      if (start === -1) start = i;
    } else if (start !== -1) {
      const len = i - start;
      if (len >= minLen) {
        let s = '';
        const cap = Math.min(len, 160);
        for (let k = 0; k < cap; k++) s += String.fromCharCode(bytes[start + k]);
        if (!seen.has(s)) {
          seen.add(s);
          results.push({ offset: start, encoding: 'ascii', value: s, tag: tagString(s) });
          if (results.length >= maxStrings) return results;
        }
      }
      start = -1;
    }
  }

  // UTF-16LE scan
  let uStart = -1;
  let uBuf = '';
  for (let i = 0; i + 1 < bytes.length; i += 2) {
    const lo = bytes[i];
    const hi = bytes[i + 1];
    if (hi === 0 && lo >= 0x20 && lo <= 0x7e) {
      if (uStart === -1) uStart = i;
      if (uBuf.length < 160) uBuf += String.fromCharCode(lo);
    } else {
      if (uStart !== -1 && uBuf.length >= minLen && !seen.has(uBuf)) {
        seen.add(uBuf);
        results.push({ offset: uStart, encoding: 'utf16le', value: uBuf, tag: tagString(uBuf) });
        if (results.length >= maxStrings) return results;
      }
      uStart = -1;
      uBuf = '';
    }
  }

  return results;
}

function tagString(s) {
  if (/^https?:\/\//i.test(s) || /\/api\/v\d+\//i.test(s)) return 'URL/Endpoint';
  if (/\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(s)) return 'IP Address';
  if (/^(?:HKEY_|HKLM\\|HKCU\\|SOFTWARE\\)/i.test(s)) return 'Registry';
  if (/^\/(?:etc|proc|dev|tmp|var|usr|bin|home)\//.test(s)) return 'Unix Path';
  if (/^(?:Nt|Zw)[A-Z][A-Za-z0-9]+|(?:VirtualAlloc|WriteProcessMemory|CreateRemoteThread|AmsiScanBuffer|EtwEventWrite|LoadLibrary|GetProcAddress|SetWindowsHook|RegSetValue|OpenProcess|MiniDump)/i.test(s)) {
    return 'Win32/NT API';
  }
  if (/^(?:memfd_create|ptrace|mprotect|execve|dlopen|LD_PRELOAD|setuid|socket|connect)$/.test(s)) {
    return 'POSIX/Syscall';
  }
  if (/\.dll$|\.so(?:\.\d+)?$|\.exe$/i.test(s)) return 'Library/Binary';
  return 'String';
}

// ---------------------------------------------------------------------------
// 2. PE32/PE32+ & ELF32/ELF64 PARSER + CAPA-STYLE CAPABILITY MAPPER
// ---------------------------------------------------------------------------

const PE_MACHINES = {
  0x014c: 'x86 (i386)',
  0x8664: 'x86_64 (AMD64)',
  0xaa64: 'ARM64 (AArch64)',
  0x01c4: 'ARMv7 Thumb-2',
};

const PE_SUBSYSTEMS = {
  1: 'Native / Driver',
  2: 'Windows GUI',
  3: 'Windows CUI (Console)',
  10: 'EFI Application',
};

const ELF_MACHINES = {
  3: 'x86 (i386)',
  40: 'ARM',
  62: 'x86_64 (AMD64)',
  183: 'ARM64 (AArch64)',
  243: 'RISC-V',
};

const ELF_TYPES = {
  1: 'ET_REL (Relocatable)',
  2: 'ET_EXEC (Executable)',
  3: 'ET_DYN (PIE / Shared Object)',
  4: 'ET_CORE (Core Dump)',
};

function parsePE(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 0x40) return null;
  const peOffset = view.getUint32(0x3c, true);
  if (peOffset + 24 > bytes.length) return null;
  if (
    bytes[peOffset] !== 0x50 ||
    bytes[peOffset + 1] !== 0x45 ||
    bytes[peOffset + 2] !== 0x00 ||
    bytes[peOffset + 3] !== 0x00
  ) {
    return null;
  }

  const machineCode = view.getUint16(peOffset + 4, true);
  const numSections = view.getUint16(peOffset + 6, true);
  const timeDateStamp = view.getUint32(peOffset + 8, true);
  const optSize = view.getUint16(peOffset + 20, true);
  const characteristics = view.getUint16(peOffset + 22, true);

  const optOffset = peOffset + 24;
  const magic = optOffset + 2 <= bytes.length ? view.getUint16(optOffset, true) : 0;
  const isPE64 = magic === 0x20b;
  const entryPoint = optOffset + 20 <= bytes.length ? view.getUint32(optOffset + 16, true) : 0;
  const subsystem = optOffset + 70 <= bytes.length ? view.getUint16(optOffset + 68, true) : 0;
  const dllChars = optOffset + 72 <= bytes.length ? view.getUint16(optOffset + 70, true) : 0;

  // Data Directory: Import Table (index 1)
  const ddOffset = optOffset + (isPE64 ? 112 : 96);
  let importRva = 0;
  let importSize = 0;
  if (ddOffset + 16 <= bytes.length) {
    importRva = view.getUint32(ddOffset + 8, true);
    importSize = view.getUint32(ddOffset + 12, true);
  }

  const sections = [];
  const secStart = optOffset + optSize;
  for (let i = 0; i < numSections && i < 64; i++) {
    const off = secStart + i * 40;
    if (off + 40 > bytes.length) break;
    const name = readCString(bytes, off, 8) || `.sec${i}`;
    const virtualSize = view.getUint32(off + 8, true);
    const virtualAddress = view.getUint32(off + 12, true);
    const rawSize = view.getUint32(off + 16, true);
    const rawPtr = view.getUint32(off + 20, true);
    const flags = view.getUint32(off + 36, true);
    const r = (flags & 0x40000000) !== 0;
    const w = (flags & 0x80000000) !== 0;
    const x = (flags & 0x20000000) !== 0;
    const perm = `${r ? 'R' : '-'}${w ? 'W' : '-'}${x ? 'X' : '-'}`;
    const entropy = rawSize > 0 && rawPtr < bytes.length ? computeEntropy(bytes, rawPtr, rawPtr + rawSize) : 0;
    sections.push({
      name,
      vaddr: '0x' + virtualAddress.toString(16),
      vsize: virtualSize,
      rawOffset: '0x' + rawPtr.toString(16),
      rawSize,
      perm,
      rwx: r && w && x,
      entropy,
      packedSuspicion: entropy >= 7.0 || (w && x) || /upx|pack|crypt/i.test(name),
    });
  }

  const rvaToOffset = (rva) => {
    for (const s of sections) {
      const va = parseInt(s.vaddr, 16);
      const span = Math.max(s.vsize, s.rawSize);
      if (rva >= va && rva < va + span) {
        return parseInt(s.rawOffset, 16) + (rva - va);
      }
    }
    return -1;
  };

  const imports = [];
  if (importRva > 0 && importSize > 0) {
    const impOff = rvaToOffset(importRva);
    if (impOff >= 0) {
      for (let i = 0; i < 32; i++) {
        const desc = impOff + i * 20;
        if (desc + 20 > bytes.length) break;
        const origFirstThunk = view.getUint32(desc, true);
        const nameRva = view.getUint32(desc + 12, true);
        const firstThunk = view.getUint32(desc + 16, true);
        if (nameRva === 0 && origFirstThunk === 0) break;
        const nameOff = rvaToOffset(nameRva);
        const dll = nameOff >= 0 ? readCString(bytes, nameOff, 64) : `dll@${nameRva.toString(16)}`;
        const funcs = [];
        const thunkRva = origFirstThunk || firstThunk;
        const thunkOff = rvaToOffset(thunkRva);
        const stride = isPE64 ? 8 : 4;
        if (thunkOff >= 0) {
          for (let k = 0; k < 64; k++) {
            const tOff = thunkOff + k * stride;
            if (tOff + stride > bytes.length) break;
            const val = view.getUint32(tOff, true);
            const hi = isPE64 ? view.getUint32(tOff + 4, true) : 0;
            if (val === 0 && hi === 0) break;
            const isOrd = isPE64 ? (hi & 0x80000000) !== 0 : (val & 0x80000000) !== 0;
            if (isOrd) {
              funcs.push(`Ordinal#${val & 0xffff}`);
            } else {
              const hintOff = rvaToOffset(val);
              if (hintOff >= 0 && hintOff + 2 < bytes.length) {
                const fn = readCString(bytes, hintOff + 2, 80);
                if (fn) funcs.push(fn);
              }
            }
          }
        }
        imports.push({ library: dll, functions: funcs });
      }
    }
  }

  return {
    format: isPE64 ? 'PE32+ (64-bit Windows)' : 'PE32 (32-bit Windows)',
    architecture: PE_MACHINES[machineCode] || `0x${machineCode.toString(16)}`,
    endianness: 'Little Endian',
    subsystem: PE_SUBSYSTEMS[subsystem] || `Subsystem ${subsystem}`,
    entryPoint: '0x' + entryPoint.toString(16),
    timestamp: timeDateStamp > 0 ? new Date(timeDateStamp * 1000).toISOString() : 'Stripped / 0',
    isDll: (characteristics & 0x2000) !== 0,
    mitigations: {
      ASLR: (dllChars & 0x0040) !== 0,
      DEP_NX: (dllChars & 0x0100) !== 0,
      CFG: (dllChars & 0x4000) !== 0,
      HighEntropyVA: (dllChars & 0x0020) !== 0,
    },
    sections,
    imports,
  };
}

function parseELF(bytes) {
  if (bytes.length < 52) return null;
  if (bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46) return null;

  const is64 = bytes[4] === 2;
  const le = bytes[5] !== 2;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (o) => view.getUint16(o, le);
  const u32 = (o) => view.getUint32(o, le);
  const u64 = (o) => {
    const lo = view.getUint32(le ? o : o + 4, le);
    const hi = view.getUint32(le ? o + 4 : o, le);
    return hi * 0x100000000 + lo;
  };

  if (is64 && bytes.length < 64) return null;

  const eType = u16(16);
  const eMachine = u16(18);
  const entry = is64 ? u64(24) : u32(24);
  const phoff = is64 ? u64(32) : u32(28);
  const shoff = is64 ? u64(40) : u32(32);
  const phentsize = u16(is64 ? 54 : 42);
  const phnum = u16(is64 ? 56 : 44);
  const shentsize = u16(is64 ? 58 : 46);
  const shnum = u16(is64 ? 60 : 48);
  const shstrndx = u16(is64 ? 62 : 50);

  // Program headers for NX / RELRO / Interpreter
  let nxStack = true;
  let hasRelro = false;
  let interpreter = null;
  if (phoff > 0 && phentsize >= (is64 ? 56 : 32)) {
    for (let i = 0; i < phnum && i < 64; i++) {
      const off = phoff + i * phentsize;
      if (off + phentsize > bytes.length) break;
      const pType = u32(off);
      const pFlags = is64 ? u32(off + 4) : u32(off + 24);
      if (pType === 3) {
        const pOff = is64 ? u64(off + 8) : u32(off + 4);
        const pFilesz = is64 ? u64(off + 32) : u32(off + 16);
        if (pOff < bytes.length) interpreter = readCString(bytes, pOff, Math.min(128, pFilesz));
      } else if (pType === 0x6474e551) {
        // PT_GNU_STACK: PF_X = 1
        nxStack = (pFlags & 0x1) === 0;
      } else if (pType === 0x6474e552) {
        // PT_GNU_RELRO
        hasRelro = true;
      }
    }
  }

  // Section header string table
  let shstrOffset = -1;
  if (shoff > 0 && shstrndx < shnum && shentsize >= (is64 ? 64 : 40)) {
    const strHdr = shoff + shstrndx * shentsize;
    if (strHdr + shentsize <= bytes.length) {
      shstrOffset = is64 ? u64(strHdr + 24) : u32(strHdr + 16);
    }
  }

  const sections = [];
  if (shoff > 0 && shentsize >= (is64 ? 64 : 40)) {
    for (let i = 0; i < shnum && i < 96; i++) {
      const off = shoff + i * shentsize;
      if (off + shentsize > bytes.length) break;
      const shName = u32(off);
      const shType = u32(off + 4);
      const shFlags = is64 ? u64(off + 8) : u32(off + 8);
      const shAddr = is64 ? u64(off + 16) : u32(off + 12);
      const shOffset = is64 ? u64(off + 24) : u32(off + 16);
      const shSize = is64 ? u64(off + 32) : u32(off + 20);
      if (shType === 0 && i === 0) continue; // SHT_NULL
      const name = shstrOffset >= 0 && shstrOffset + shName < bytes.length
        ? readCString(bytes, shstrOffset + shName, 48)
        : `.sec${i}`;
      const w = (shFlags & 0x1) !== 0;
      const a = (shFlags & 0x2) !== 0;
      const x = (shFlags & 0x4) !== 0;
      const perm = `${a ? 'R' : '-'}${w ? 'W' : '-'}${x ? 'X' : '-'}`;
      const isNobits = shType === 8;
      const entropy = !isNobits && shSize > 0 && shOffset < bytes.length
        ? computeEntropy(bytes, shOffset, shOffset + shSize)
        : 0;
      sections.push({
        name: name || `.sec${i}`,
        vaddr: '0x' + shAddr.toString(16),
        vsize: shSize,
        rawOffset: '0x' + shOffset.toString(16),
        rawSize: isNobits ? 0 : shSize,
        perm,
        rwx: a && w && x,
        entropy,
        packedSuspicion: entropy >= 7.1 || (w && x) || /upx|pack/i.test(name),
      });
    }
  }

  const hasCanaryHint = sections.some((s) => s.name === '.rela.plt' || s.name === '.dynsym');

  return {
    format: is64 ? 'ELF64 (64-bit Unix/Linux)' : 'ELF32 (32-bit Unix/Linux)',
    architecture: ELF_MACHINES[eMachine] || `Machine ${eMachine}`,
    endianness: le ? 'Little Endian' : 'Big Endian',
    subsystem: ELF_TYPES[eType] || `Type ${eType}`,
    entryPoint: '0x' + entry.toString(16),
    interpreter: interpreter || 'Static / None',
    mitigations: {
      PIE: eType === 3,
      NX_Stack: nxStack,
      RELRO: hasRelro,
      DynamicSymbols: hasCanaryHint,
    },
    sections,
    imports: [],
  };
}

const CAPABILITY_RULES = [
  {
    id: 'CAP-INJECT',
    name: 'Process / Memory Injection Primitives',
    severity: 'critical',
    techniques: ['T1055', 'T1106'],
    matchers: ['VirtualAllocEx', 'WriteProcessMemory', 'CreateRemoteThread', 'NtAllocateVirtualMemory', 'NtWriteVirtualMemory', 'ptrace', 'memfd_create', 'mprotect'],
    minHits: 2,
  },
  {
    id: 'CAP-EVASION',
    name: 'Defense Evasion / AMSI or ETW Tampering',
    severity: 'critical',
    techniques: ['T1562.001'],
    matchers: ['AmsiScanBuffer', 'amsi.dll', 'EtwEventWrite', 'NtTraceEvent', 'DisableRealtimeMonitoring'],
    minHits: 1,
  },
  {
    id: 'CAP-CREDS',
    name: 'Credential Material & Secret Access',
    severity: 'high',
    techniques: ['T1003.001', 'T1003.008', 'T1552.001'],
    matchers: ['/etc/shadow', 'lsass.exe', 'MiniDumpWriteDump', '.ssh/id_rsa', '.aws/credentials', 'sekurlsa', 'Login Data'],
    minHits: 1,
  },
  {
    id: 'CAP-C2',
    name: 'Network / C2 Beaconing Indicators',
    severity: 'high',
    techniques: ['T1071.001', 'T1095'],
    matchers: ['WinHttpOpen', 'InternetOpenUrl', 'beacon_jitter', '/api/v1/checkin', 'c2_endpoint', 'sleep_mask', '/dev/tcp/'],
    minHits: 1,
  },
  {
    id: 'CAP-PERSIST',
    name: 'Persistence Mechanisms (Cron / RunKey / Preload)',
    severity: 'medium',
    techniques: ['T1053.003', 'T1547.001', 'T1574.006'],
    matchers: ['LD_PRELOAD', 'CurrentVersion\\Run', '/etc/cron', '/etc/systemd/system', 'RegSetValueEx'],
    minHits: 1,
  },
  {
    id: 'CAP-EXEC',
    name: 'Command & Script Interpreter Invocation',
    severity: 'medium',
    techniques: ['T1059.001', 'T1059.004'],
    matchers: ['/bin/sh', '/bin/bash', 'cmd.exe', 'powershell.exe', 'execve', 'CreateProcessW'],
    minHits: 1,
  },
];

export function dissectBinary(inputBytes, filename = 'specimen.bin') {
  const bytes = inputBytes instanceof Uint8Array ? inputBytes : new Uint8Array(inputBytes);
  const overallEntropy = computeEntropy(bytes);
  const parsed = parsePE(bytes) || parseELF(bytes) || {
    format: 'Raw / Unrecognized Binary',
    architecture: 'Unknown',
    endianness: 'Unknown',
    subsystem: 'Data / Payload',
    entryPoint: '0x0',
    mitigations: {},
    sections: [
      {
        name: '.raw',
        vaddr: '0x0',
        vsize: bytes.length,
        rawOffset: '0x0',
        rawSize: bytes.length,
        perm: 'R--',
        rwx: false,
        entropy: overallEntropy,
        packedSuspicion: overallEntropy >= 7.2,
      },
    ],
    imports: [],
  };

  const strings = extractStrings(bytes, 5, 320);
  const searchable = [
    ...strings.map((s) => s.value),
    ...parsed.imports.flatMap((imp) => [imp.library, ...imp.functions]),
    ...parsed.sections.map((s) => s.name),
  ].join('\n');
  const searchableLower = searchable.toLowerCase();

  const capabilities = [];
  for (const rule of CAPABILITY_RULES) {
    const matched = rule.matchers.filter((m) => searchableLower.includes(m.toLowerCase()));
    if (matched.length >= rule.minHits) {
      capabilities.push({
        id: rule.id,
        name: rule.name,
        severity: rule.severity,
        techniques: rule.techniques,
        evidence: matched,
      });
    }
  }

  // Structural packing / RWX anomaly capability
  const packedSections = parsed.sections.filter((s) => s.packedSuspicion);
  if (packedSections.length > 0 || overallEntropy >= 7.2) {
    capabilities.push({
      id: 'CAP-PACKED',
      name: 'High-Entropy or RWX Section Anomaly (Packed/Self-Modifying)',
      severity: packedSections.some((s) => s.rwx) ? 'high' : 'medium',
      techniques: ['T1027'],
      evidence: packedSections.map((s) => `${s.name} (${s.perm}, H=${s.entropy})`),
    });
  }

  // Check stack-protector / canary in strings for ELF
  if (parsed.format.startsWith('ELF')) {
    parsed.mitigations.StackCanary = searchable.includes('__stack_chk_fail');
  }

  // Risk score 0..100 (deterministic heuristic)
  let riskScore = 0;
  for (const c of capabilities) {
    riskScore += c.severity === 'critical' ? 28 : c.severity === 'high' ? 18 : 10;
  }
  if (parsed.mitigations.DEP_NX === false || parsed.mitigations.NX_Stack === false) riskScore += 10;
  if (parsed.mitigations.ASLR === false || parsed.mitigations.PIE === false) riskScore += 6;
  riskScore = Math.min(100, riskScore);

  const verdict =
    riskScore >= 60 ? 'HIGH_RISK' : riskScore >= 25 ? 'SUSPICIOUS' : 'BENIGN_BASELINE';

  return {
    filename,
    sizeBytes: bytes.length,
    fingerprint: fnv1aHex(bytes),
    overallEntropy,
    riskScore,
    verdict,
    ...parsed,
    stringsCount: strings.length,
    strings,
    capabilities,
    mitreTechniques: Array.from(new Set(capabilities.flatMap((c) => c.techniques))),
    hexPreview: formatHexSlice(bytes, 0, 256),
  };
}

// ---------------------------------------------------------------------------
// 3. DETERMINISTIC REAL SYNTHETIC SPECIMENS (VALID PE64 & ELF64 STRUCTS)
// ---------------------------------------------------------------------------

function writeStr(buf, offset, str) {
  for (let i = 0; i < str.length && offset + i < buf.length; i++) {
    buf[offset + i] = str.charCodeAt(i) & 0xff;
  }
}

function lcgFill(buf, offset, length, seed = 0x1337c0de) {
  let x = seed >>> 0;
  for (let i = 0; i < length && offset + i < buf.length; i++) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    buf[offset + i] = (x >>> 24) & 0xff;
  }
}

export function createSpecimen(id = 'pe64-packed-beacon') {
  if (id === 'elf64-memfd-loader') {
    const buf = new Uint8Array(4096);
    const v = new DataView(buf.buffer);
    // ELF64 Magic
    buf.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0], 0);
    v.setUint16(16, 3, true); // ET_DYN (PIE)
    v.setUint16(18, 62, true); // x86_64
    v.setUint32(20, 1, true); // version
    v.setUint32(24, 0x1040, true); // entry
    v.setUint32(32, 64, true); // phoff
    v.setUint32(40, 0x200, true); // shoff
    v.setUint16(52, 64, true); // ehsize
    v.setUint16(54, 56, true); // phentsize
    v.setUint16(56, 3, true); // phnum
    v.setUint16(58, 64, true); // shentsize
    v.setUint16(60, 5, true); // shnum
    v.setUint16(62, 4, true); // shstrndx

    // Program Headers (3 * 56 bytes @ 64)
    // PH 0: PT_INTERP
    v.setUint32(64, 3, true);
    v.setUint32(64 + 4, 4, true);
    v.setUint32(64 + 8, 0x400, true);
    v.setUint32(64 + 32, 28, true);
    writeStr(buf, 0x400, '/lib64/ld-linux-x86-64.so.2\0');
    // PH 1: PT_GNU_STACK (executable stack RWX=7 -> NX disabled anomaly!)
    v.setUint32(64 + 56, 0x6474e551, true);
    v.setUint32(64 + 56 + 4, 7, true);
    // PH 2: PT_GNU_RELRO
    v.setUint32(64 + 112, 0x6474e552, true);
    v.setUint32(64 + 112 + 4, 4, true);

    // .shstrtab @ 0x480
    const names = '\0.text\0.rodata\0.packed\0.shstrtab\0';
    writeStr(buf, 0x480, names);

    // Section Headers @ 0x200 (5 * 64)
    const addSh = (idx, nameOff, type, flags, addr, off, size) => {
      const o = 0x200 + idx * 64;
      v.setUint32(o, nameOff, true);
      v.setUint32(o + 4, type, true);
      v.setUint32(o + 8, flags, true);
      v.setUint32(o + 16, addr, true);
      v.setUint32(o + 24, off, true);
      v.setUint32(o + 32, size, true);
    };
    addSh(1, 1, 1, 6, 0x1000, 0x500, 0x300); // .text RX
    addSh(2, 7, 1, 2, 0x2000, 0x800, 0x300); // .rodata R
    addSh(3, 15, 1, 7, 0x3000, 0xb00, 0x400); // .packed RWX high entropy
    addSh(4, 23, 3, 0, 0, 0x480, names.length);

    // .text machine code stub
    buf.set([0xf3, 0x0f, 0x1e, 0xfa, 0x48, 0x89, 0xe5, 0x0f, 0x05, 0xc3], 0x500);
    // .rodata indicators (strictly benign synthetic test strings for Blue Team dissector)
    const roStrings = [
      'memfd_create',
      'ptrace',
      'mprotect',
      'LD_PRELOAD=/dev/shm/libprobe.so',
      '/proc/self/fd/3',
      '/etc/shadow',
      '/bin/sh',
      'http://127.0.0.1:8162/api/v1/checkin',
      'beacon_jitter=35',
    ].join('\0') + '\0';
    writeStr(buf, 0x800, roStrings);
    lcgFill(buf, 0xb00, 0x400, 0x99887766);
    return { filename: 'specimen_elf64_loader.elf', bytes: buf };
  }

  if (id === 'elf64-benign-cli') {
    const buf = new Uint8Array(2560);
    const v = new DataView(buf.buffer);
    buf.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0], 0);
    v.setUint16(16, 3, true); // PIE
    v.setUint16(18, 62, true); // x86_64
    v.setUint32(20, 1, true);
    v.setUint32(24, 0x1000, true);
    v.setUint32(32, 64, true);
    v.setUint32(40, 0x180, true);
    v.setUint16(52, 64, true);
    v.setUint16(54, 56, true);
    v.setUint16(56, 2, true);
    v.setUint16(58, 64, true);
    v.setUint16(60, 4, true);
    v.setUint16(62, 3, true);
    // PT_GNU_STACK NX (RW=6) + PT_GNU_RELRO
    v.setUint32(64, 0x6474e551, true);
    v.setUint32(64 + 4, 6, true);
    v.setUint32(64 + 56, 0x6474e552, true);
    v.setUint32(64 + 56 + 4, 4, true);
    const names = '\0.text\0.rodata\0.shstrtab\0';
    writeStr(buf, 0x300, names);
    const addSh = (idx, nameOff, type, flags, addr, off, size) => {
      const o = 0x180 + idx * 64;
      v.setUint32(o, nameOff, true);
      v.setUint32(o + 4, type, true);
      v.setUint32(o + 8, flags, true);
      v.setUint32(o + 16, addr, true);
      v.setUint32(o + 24, off, true);
      v.setUint32(o + 32, size, true);
    };
    addSh(1, 1, 1, 6, 0x1000, 0x380, 0x200);
    addSh(2, 7, 1, 2, 0x2000, 0x580, 0x300);
    addSh(3, 15, 3, 0, 0, 0x300, names.length);
    writeStr(
      buf,
      0x580,
      '__stack_chk_fail\0zoth-health-probe v1.0.0\0Usage: health-probe --json\0OK: 127.0.0.1 loopback verified\0'
    );
    return { filename: 'specimen_benign_probe.elf', bytes: buf };
  }

  // Default: PE32+ 64-bit Windows synthetic specimen with realistic sections, imports, high-entropy UPX1, and syscall markers
  const buf = new Uint8Array(6144);
  const v = new DataView(buf.buffer);
  // DOS Header
  buf[0] = 0x4d;
  buf[1] = 0x5a; // MZ
  v.setUint32(0x3c, 0x80, true); // e_lfanew = 0x80
  writeStr(buf, 0x40, 'This synthetic PE64 specimen is for Zoth Blue Cell static analysis.\r\n');

  // PE Header @ 0x80
  buf.set([0x50, 0x45, 0x00, 0x00], 0x80);
  v.setUint16(0x84, 0x8664, true); // AMD64
  v.setUint16(0x86, 4, true); // 4 sections
  v.setUint32(0x88, 1797200000, true); // Timestamp 2026
  v.setUint16(0x94, 0xf0, true); // Optional header size (240)
  v.setUint16(0x96, 0x0022, true); // Executable + LargeAddressAware

  // Optional Header PE32+ @ 0x98
  v.setUint16(0x98, 0x020b, true); // PE32+
  v.setUint32(0x98 + 16, 0x1000, true); // EntryPoint RVA
  v.setUint16(0x98 + 68, 3, true); // CUI Console
  v.setUint16(0x98 + 70, 0x0140, true); // ASLR + DEP/NX (CFG disabled)
  // Import DataDirectory (optOffset + 112 + 8)
  v.setUint32(0x98 + 120, 0x3000, true); // Import RVA -> .idata
  v.setUint32(0x98 + 124, 0x200, true);

  // Section Headers @ 0x188 (4 * 40)
  const addSec = (i, name, vsize, vaddr, rsize, rptr, chars) => {
    const o = 0x188 + i * 40;
    writeStr(buf, o, name);
    v.setUint32(o + 8, vsize, true);
    v.setUint32(o + 12, vaddr, true);
    v.setUint32(o + 16, rsize, true);
    v.setUint32(o + 20, rptr, true);
    v.setUint32(o + 36, chars, true);
  };
  addSec(0, '.text', 0x400, 0x1000, 0x400, 0x400, 0x60000020); // R-X
  addSec(1, '.rdata', 0x400, 0x2000, 0x400, 0x800, 0x40000040); // R--
  addSec(2, '.idata', 0x400, 0x3000, 0x400, 0xc00, 0xc0000040); // RW-
  addSec(3, 'UPX1', 0x800, 0x4000, 0x800, 0x1000, 0xe0000060); // RWX high entropy!

  // .text with x64 syscall stub pattern { 4C 8B D1 B8 18 00 00 00 0F 05 C3 }
  buf.set([0x4c, 0x8b, 0xd1, 0xb8, 0x18, 0x00, 0x00, 0x00, 0x0f, 0x05, 0xc3, 0x90], 0x400);

  // .rdata synthetic indicators
  const rdataStrings = [
    'NtAllocateVirtualMemory',
    'NtWriteVirtualMemory',
    'AmsiScanBuffer',
    'EtwEventWrite',
    'https://lab-c2.example.invalid/api/v1/checkin',
    'beacon_jitter=45',
    'sleep_mask=ekko-sim',
    'SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run',
    'UPX!',
  ].join('\0') + '\0';
  writeStr(buf, 0x800, rdataStrings);

  // .idata valid PE Import Directory Table (RVA 0x3000 -> file offset 0xC00)
  // Descriptor 0: ntdll.dll
  v.setUint32(0xc00, 0x3060, true); // OriginalFirstThunk RVA
  v.setUint32(0xc00 + 12, 0x3040, true); // Name RVA
  v.setUint32(0xc00 + 16, 0x3060, true); // FirstThunk RVA
  // Descriptor 1: kernel32.dll
  v.setUint32(0xc14, 0x3090, true);
  v.setUint32(0xc14 + 12, 0x3050, true);
  v.setUint32(0xc14 + 16, 0x3090, true);
  // DLL Names
  writeStr(buf, 0xc40, 'ntdll.dll\0');
  writeStr(buf, 0xc50, 'kernel32.dll\0');
  // Thunks for ntdll (64-bit entries @ 0xc60 -> RVA 0x3060)
  v.setUint32(0xc60, 0x3100, true);
  v.setUint32(0xc68, 0x3120, true);
  // Thunks for kernel32 (@ 0xc90 -> RVA 0x3090)
  v.setUint32(0xc90, 0x3140, true);
  v.setUint32(0xc98, 0x3160, true);
  // Hint/Name entries
  writeStr(buf, 0xd02, 'NtAllocateVirtualMemory\0');
  writeStr(buf, 0xd22, 'NtWriteVirtualMemory\0');
  writeStr(buf, 0xd42, 'VirtualAllocEx\0');
  writeStr(buf, 0xd62, 'CreateRemoteThread\0');

  // High-entropy UPX1 section @ 0x1000
  lcgFill(buf, 0x1000, 0x800, 0xdeadbeef);
  return { filename: 'specimen_pe64_packed_beacon.exe', bytes: buf };
}

// ---------------------------------------------------------------------------
// 4. SIGMA YAML PARSER, EVALUATOR & 4-BACKEND TRANSPILER
// ---------------------------------------------------------------------------

function unquote(s) {
  const t = s.trim();
  if ((t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"'))) {
    return t.slice(1, -1).replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return t;
}

export function parseSigmaYaml(yamlText) {
  const lines = String(yamlText || '').replace(/\r\n/g, '\n').split('\n');
  const rule = {
    title: 'Untitled Sigma Rule',
    id: '',
    status: 'experimental',
    description: '',
    author: '',
    level: 'medium',
    logsource: {},
    detection: {},
    condition: '',
    tags: [],
    errors: [],
  };

  let section = null;
  let detBlock = null;
  let detField = null;

  for (let idx = 0; idx < lines.length; idx++) {
    const raw = lines[idx];
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const indent = raw.search(/\S/);
    const trimmed = raw.trim();

    if (indent === 0) {
      detBlock = null;
      detField = null;
      const m = trimmed.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if (!m) {
        rule.errors.push(`Line ${idx + 1}: unexpected syntax "${trimmed}"`);
        continue;
      }
      const [, key, val] = m;
      if (['logsource', 'detection', 'tags'].includes(key)) {
        section = key;
      } else {
        section = null;
        rule[key] = unquote(val);
      }
      continue;
    }

    if (section === 'tags' && trimmed.startsWith('- ')) {
      rule.tags.push(unquote(trimmed.slice(2)));
      continue;
    }

    if (section === 'logsource') {
      const m = trimmed.match(/^([A-Za-z0-9_-]+):\s*(.+)$/);
      if (m) rule.logsource[m[1]] = unquote(m[2]);
      continue;
    }

    if (section === 'detection') {
      if (indent === 2) {
        detField = null;
        const m = trimmed.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
        if (m) {
          const [, k, v] = m;
          if (k === 'condition') {
            rule.condition = unquote(v);
            detBlock = null;
          } else {
            detBlock = k;
            rule.detection[detBlock] = v ? { _raw: unquote(v) } : {};
          }
        }
      } else if (indent === 4 && detBlock) {
        if (trimmed.startsWith('- ')) {
          if (!Array.isArray(rule.detection[detBlock]._list)) rule.detection[detBlock]._list = [];
          rule.detection[detBlock]._list.push(unquote(trimmed.slice(2)));
        } else {
          const m = trimmed.match(/^([A-Za-z0-9_|.-]+):\s*(.*)$/);
          if (m) {
            detField = m[1];
            rule.detection[detBlock][detField] = m[2] ? [unquote(m[2])] : [];
          }
        }
      } else if (indent >= 6 && detBlock && detField && trimmed.startsWith('- ')) {
        rule.detection[detBlock][detField].push(unquote(trimmed.slice(2)));
      }
    }
  }

  if (!rule.title) rule.errors.push('Missing required field: title');
  if (!rule.condition) rule.errors.push('Missing required field: detection.condition');
  if (Object.keys(rule.detection).length === 0) rule.errors.push('No detection selection blocks found');

  rule.techniques = Array.from(
    new Set(
      rule.tags
        .map((t) => t.match(/attack\.(t\d{4}(?:\.\d{3})?)/i))
        .filter(Boolean)
        .map((m) => m[1].toUpperCase())
    )
  );

  return rule;
}

function matchSigmaValue(fieldVal, pattern, mods) {
  if (fieldVal === undefined || fieldVal === null) return false;
  const hay = String(fieldVal);
  const needle = String(pattern);
  const hayL = hay.toLowerCase();
  const needleL = needle.toLowerCase();

  if (mods.includes('re')) {
    try {
      return new RegExp(needle, 'i').test(hay);
    } catch {
      return false;
    }
  }
  if (mods.includes('contains')) return hayL.includes(needleL);
  if (mods.includes('startswith')) return hayL.startsWith(needleL);
  if (mods.includes('endswith')) return hayL.endsWith(needleL);
  return hayL === needleL;
}

function evalSelectionBlock(block, event) {
  const matchedFields = [];
  for (const [rawKey, values] of Object.entries(block)) {
    if (rawKey === '_list' || rawKey === '_raw') continue;
    const parts = rawKey.split('|');
    const fieldName = parts[0];
    const mods = parts.slice(1).map((m) => m.toLowerCase());
    const eventVal = event[fieldName] ?? event[fieldName.toLowerCase()];
    const list = Array.isArray(values) ? values : [values];
    const requireAll = mods.includes('all');
    const ok = requireAll
      ? list.every((v) => matchSigmaValue(eventVal, v, mods))
      : list.some((v) => matchSigmaValue(eventVal, v, mods));
    if (!ok) return { matched: false, fields: [] };
    matchedFields.push(fieldName);
  }
  return { matched: true, fields: matchedFields };
}

function evalSigmaCondition(expr, blockResults) {
  const names = Object.keys(blockResults);
  let normalized = expr.trim();

  // Expand "1 of prefix*" / "all of prefix*" / "1 of them" / "all of them"
  normalized = normalized.replace(/\b(1|all)\s+of\s+([A-Za-z0-9_*]+)(?!\w)/gi, (_, quant, pat) => {
    const matchedNames =
      pat.toLowerCase() === 'them'
        ? names.filter((n) => !n.startsWith('filter'))
        : names.filter((n) => new RegExp('^' + pat.replace(/\*/g, '.*') + '$', 'i').test(n));
    if (matchedNames.length === 0) return 'false';
    const res =
      quant.toLowerCase() === 'all'
        ? matchedNames.every((n) => blockResults[n])
        : matchedNames.some((n) => blockResults[n]);
    return res ? 'true' : 'false';
  });

  // Tokenize safely (no eval!)
  const tokens = normalized.match(/\(|\)|\b(?:and|or|not|true|false)\b|[A-Za-z0-9_-]+/gi) || [];
  let pos = 0;

  const parseOr = () => {
    let left = parseAnd();
    while (pos < tokens.length && tokens[pos].toLowerCase() === 'or') {
      pos++;
      const right = parseAnd();
      left = left || right;
    }
    return left;
  };
  const parseAnd = () => {
    let left = parseNot();
    while (pos < tokens.length && tokens[pos].toLowerCase() === 'and') {
      pos++;
      const right = parseNot();
      left = left && right;
    }
    return left;
  };
  const parseNot = () => {
    if (pos < tokens.length && tokens[pos].toLowerCase() === 'not') {
      pos++;
      return !parseNot();
    }
    return parseAtom();
  };
  const parseAtom = () => {
    if (pos >= tokens.length) return false;
    const t = tokens[pos++];
    if (t === '(') {
      const val = parseOr();
      if (tokens[pos] === ')') pos++;
      return val;
    }
    if (t.toLowerCase() === 'true') return true;
    if (t.toLowerCase() === 'false') return false;
    return Boolean(blockResults[t]);
  };

  return parseOr();
}

export function evaluateSigma(yamlText, events = []) {
  const rule = typeof yamlText === 'string' ? parseSigmaYaml(yamlText) : yamlText;
  const matches = [];
  let tp = 0;
  let fp = 0;
  let fn = 0;
  let tn = 0;

  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const blockResults = {};
    const fieldsHit = new Set();
    for (const [bName, block] of Object.entries(rule.detection)) {
      const r = evalSelectionBlock(block, ev);
      blockResults[bName] = r.matched;
      if (r.matched && !bName.startsWith('filter')) {
        r.fields.forEach((f) => fieldsHit.add(f));
      }
    }
    const fired = rule.errors.length === 0 && evalSigmaCondition(rule.condition, blockResults);
    if (fired) {
      matches.push({ index: i, event: ev, matchedFields: Array.from(fieldsHit), blockResults });
    }
    if (typeof ev.expectedMalicious === 'boolean') {
      if (fired && ev.expectedMalicious) tp++;
      else if (fired && !ev.expectedMalicious) fp++;
      else if (!fired && ev.expectedMalicious) fn++;
      else tn++;
    }
  }

  return {
    rule,
    totalEvents: events.length,
    matchCount: matches.length,
    matches,
    metrics: {
      truePositives: tp,
      falsePositives: fp,
      falseNegatives: fn,
      trueNegatives: tn,
      precision: tp + fp > 0 ? Number(((tp / (tp + fp)) * 100).toFixed(1)) : 100,
    },
  };
}

export function transpileSigma(yamlText, target = 'splunk') {
  const rule = typeof yamlText === 'string' ? parseSigmaYaml(yamlText) : yamlText;
  if (rule.errors.length > 0) {
    return `# Sigma validation errors:\n# ${rule.errors.join('\n# ')}`;
  }

  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const escSql = (s) => String(s).replace(/'/g, "''");

  const renderBlock = (block, dialect) => {
    const clauses = [];
    for (const [rawKey, values] of Object.entries(block)) {
      if (rawKey.startsWith('_')) continue;
      const [field, ...modsRaw] = rawKey.split('|');
      const mods = modsRaw.map((m) => m.toLowerCase());
      const vals = Array.isArray(values) ? values : [values];
      const joiner = mods.includes('all') ? ' AND ' : ' OR ';

      if (dialect === 'splunk') {
        const sub = vals.map((v) => {
          if (mods.includes('contains')) return `${field}="*${esc(v)}*"`;
          if (mods.includes('startswith')) return `${field}="${esc(v)}*"`;
          if (mods.includes('endswith')) return `${field}="*${esc(v)}"`;
          return `${field}="${esc(v)}"`;
        });
        clauses.push(`(${sub.join(joiner)})`);
      } else if (dialect === 'elastic') {
        const sub = vals.map((v) => {
          if (mods.includes('contains')) return `${field}: *${esc(v)}*`;
          if (mods.includes('startswith')) return `${field}: ${esc(v)}*`;
          if (mods.includes('endswith')) return `${field}: *${esc(v)}`;
          return `${field}: "${esc(v)}"`;
        });
        clauses.push(`(${sub.join(joiner.toLowerCase())})`);
      } else if (dialect === 'sql') {
        const sub = vals.map((v) => {
          if (mods.includes('contains')) return `LOWER(${field}) LIKE '%${escSql(v.toLowerCase())}%'`;
          if (mods.includes('startswith')) return `LOWER(${field}) LIKE '${escSql(v.toLowerCase())}%'`;
          if (mods.includes('endswith')) return `LOWER(${field}) LIKE '%${escSql(v.toLowerCase())}'`;
          return `LOWER(${field}) = '${escSql(v.toLowerCase())}'`;
        });
        clauses.push(`(${sub.join(joiner)})`);
      }
    }
    return clauses.length ? `(${clauses.join(' AND ')})` : 'true';
  };

  if (target === 'wazuh') {
    const sevMap = { low: 5, medium: 8, high: 11, critical: 14 };
    const lvl = sevMap[(rule.level || 'medium').toLowerCase()] || 8;
    const matchLines = [];
    for (const [bName, block] of Object.entries(rule.detection)) {
      if (bName.startsWith('filter')) continue;
      for (const [rawKey, values] of Object.entries(block)) {
        if (rawKey.startsWith('_')) continue;
        const field = rawKey.split('|')[0];
        const vals = Array.isArray(values) ? values : [values];
        const regex = vals.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
        matchLines.push(`    <field name="${field}" type="pcre2">(?i)(${regex})</field>`);
      }
    }
    const mitreXml = rule.techniques.map((t) => `      <id>${t}</id>`).join('\n');
    return `<group name="zoth_blue_cell,${rule.logsource.product || 'generic'},">
  <rule id="100800" level="${lvl}">
    <decoded_as>${rule.logsource.product || 'json'}</decoded_as>
${matchLines.join('\n')}
    <description>${rule.title}</description>
    <mitre>
${mitreXml || '      <id>T1059</id>'}
    </mitre>
  </rule>
</group>`;
  }

  let expr = rule.condition;
  const blockNames = Object.keys(rule.detection);
  expr = expr.replace(/\b(1|all)\s+of\s+([A-Za-z0-9_*]+)(?!\w)/gi, (_, quant, pat) => {
    const matched =
      pat.toLowerCase() === 'them'
        ? blockNames.filter((n) => !n.startsWith('filter'))
        : blockNames.filter((n) => new RegExp('^' + pat.replace(/\*/g, '.*') + '$', 'i').test(n));
    const op = quant.toLowerCase() === 'all' ? ' AND ' : ' OR ';
    return `(${matched.join(op)})`;
  });

  for (const name of blockNames.sort((a, b) => b.length - a.length)) {
    const rendered = renderBlock(rule.detection[name], target);
    expr = expr.replace(new RegExp(`\\b${name}\\b`, 'g'), rendered);
  }

  if (target === 'splunk') {
    const idx = rule.logsource.product === 'windows' ? 'index=sysmon' : 'index=linux_auditd';
    return `${idx} ${expr.replace(/\band\b/gi, 'AND').replace(/\bor\b/gi, 'OR').replace(/\bnot\b/gi, 'NOT')}\n| table _time Host User ParentImage Image CommandLine`;
  }
  if (target === 'elastic') {
    return `# Elastic KQL (${rule.logsource.product || 'all'}/${rule.logsource.category || 'events'})\n${expr.replace(/\bAND\b/g, 'and').replace(/\bOR\b/g, 'or').replace(/\bNOT\b/g, 'not')}`;
  }
  if (target === 'sql') {
    return `-- DuckDB / SQLite Telemetry Hunt: ${rule.title}\nSELECT timestamp, Host, User, ParentImage, Image, CommandLine\nFROM security_events\nWHERE ${expr.replace(/\band\b/gi, 'AND').replace(/\bor\b/gi, 'OR').replace(/\bnot\b/gi, 'NOT')}\nORDER BY timestamp DESC;`;
  }
  return expr;
}

// ---------------------------------------------------------------------------
// 5. YARA RULE PARSER & BYTE-OFFSET SCANNER
// ---------------------------------------------------------------------------

export function parseYaraRule(src) {
  const text = String(src || '');
  const ruleMatch = text.match(/rule\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{([\s\S]*)\}/);
  if (!ruleMatch) {
    return { name: 'InvalidRule', meta: {}, strings: [], condition: '', errors: ['Missing valid `rule Name { ... }` block'] };
  }
  const name = ruleMatch[1];
  const body = ruleMatch[2];
  const meta = {};
  const strings = [];
  const errors = [];

  const metaSec = body.match(/meta:\s*([\s\S]*?)(?=strings:|condition:|$)/);
  if (metaSec) {
    for (const m of metaSec[1].matchAll(/([A-Za-z0-9_]+)\s*=\s*"([^"]*)"/g)) {
      meta[m[1]] = m[2];
    }
  }

  const strSec = body.match(/strings:\s*([\s\S]*?)(?=condition:|$)/);
  if (strSec) {
    for (const rawLine of strSec[1].split('\n')) {
      const line = rawLine.trim();
      if (!line || line.startsWith('//')) continue;
      const hexM = line.match(/^(\$[A-Za-z0-9_]+)\s*=\s*\{\s*([0-9A-Fa-f?\s]+)\s*\}/);
      if (hexM) {
        const tokens = hexM[2].trim().split(/\s+/).map((tok) => (tok === '??' ? null : parseInt(tok, 16)));
        strings.push({ id: hexM[1], type: 'hex', pattern: tokens, raw: `{ ${hexM[2].trim()} }`, nocase: false, wide: false });
        continue;
      }
      const txtM = line.match(/^(\$[A-Za-z0-9_]+)\s*=\s*"((?:[^"\\]|\\.)*)"(.*)$/);
      if (txtM) {
        const mods = txtM[3].toLowerCase();
        strings.push({
          id: txtM[1],
          type: 'text',
          value: txtM[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\'),
          raw: `"${txtM[2]}"`,
          nocase: mods.includes('nocase'),
          wide: mods.includes('wide'),
          ascii: mods.includes('ascii') || !mods.includes('wide'),
        });
      }
    }
  }

  const condSec = body.match(/condition:\s*([\s\S]*?)$/);
  const condition = condSec ? condSec[1].trim() : '';
  if (!condition) errors.push('Missing YARA condition section');

  const techniques = (meta.mitre || '')
    .split(/[,\s]+/)
    .map((t) => t.trim().toUpperCase())
    .filter((t) => /^T\d{4}/.test(t));

  return { name, meta, strings, condition, techniques, errors };
}

function findHexMatches(bytes, pattern, maxHits = 16) {
  const hits = [];
  const plen = pattern.length;
  if (plen === 0 || plen > bytes.length) return hits;
  for (let i = 0; i <= bytes.length - plen; i++) {
    let ok = true;
    for (let j = 0; j < plen; j++) {
      if (pattern[j] !== null && bytes[i + j] !== pattern[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      hits.push(i);
      if (hits.length >= maxHits) break;
    }
  }
  return hits;
}

function findTextMatches(bytes, value, { nocase, wide, ascii }, maxHits = 16) {
  const hits = [];
  const encodePattern = (str, isWide) => {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i) & 0xff;
      out.push(code);
      if (isWide) out.push(0);
    }
    return out;
  };
  const modes = [];
  if (ascii) modes.push(false);
  if (wide) modes.push(true);

  for (const isWide of modes) {
    const pat = encodePattern(nocase ? value.toLowerCase() : value, isWide);
    const plen = pat.length;
    if (plen === 0 || plen > bytes.length) continue;
    for (let i = 0; i <= bytes.length - plen; i++) {
      let ok = true;
      for (let j = 0; j < plen; j++) {
        let b = bytes[i + j];
        if (nocase && b >= 65 && b <= 90) b += 32;
        if (b !== pat[j]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        hits.push(i);
        if (hits.length >= maxHits) return hits;
      }
    }
  }
  return hits;
}

export function scanYara(ruleSrc, targetData) {
  const parsed = typeof ruleSrc === 'string' ? parseYaraRule(ruleSrc) : ruleSrc;
  const bytes =
    targetData instanceof Uint8Array
      ? targetData
      : new TextEncoder().encode(String(targetData || ''));

  const stringHits = {};
  const matches = [];
  for (const s of parsed.strings) {
    const offsets = s.type === 'hex' ? findHexMatches(bytes, s.pattern) : findTextMatches(bytes, s.value, s);
    stringHits[s.id] = offsets;
    if (offsets.length > 0) {
      matches.push({
        id: s.id,
        type: s.type,
        raw: s.raw,
        count: offsets.length,
        offsets: offsets.map((o) => '0x' + o.toString(16)),
      });
    }
  }

  let expr = parsed.condition || 'false';
  // Replace `$var at 0`
  expr = expr.replace(/(\$[A-Za-z0-9_]+)\s+at\s+(0x[0-9a-f]+|\d+)/gi, (_, id, offStr) => {
    const targetOff = offStr.startsWith('0x') ? parseInt(offStr, 16) : parseInt(offStr, 10);
    return (stringHits[id] || []).includes(targetOff) ? 'true' : 'false';
  });
  // Replace `N of ($a, $b, ...)` or `any of them` / `all of them`
  expr = expr.replace(/\b(any|all|\d+)\s+of\s+(them|\([^)]+\))/gi, (_, quant, group) => {
    const ids =
      group.toLowerCase() === 'them'
        ? parsed.strings.map((s) => s.id)
        : (group.match(/\$[A-Za-z0-9_*]+/g) || []).flatMap((pat) =>
            pat.includes('*')
              ? parsed.strings.map((s) => s.id).filter((id) => new RegExp('^\\' + pat.replace(/\*/g, '.*') + '$').test(id))
              : [pat]
          );
    const hitCount = ids.filter((id) => (stringHits[id] || []).length > 0).length;
    if (quant.toLowerCase() === 'any') return hitCount >= 1 ? 'true' : 'false';
    if (quant.toLowerCase() === 'all') return ids.length > 0 && hitCount === ids.length ? 'true' : 'false';
    return hitCount >= parseInt(quant, 10) ? 'true' : 'false';
  });
  // Replace bare `$id`
  expr = expr.replace(/\$[A-Za-z0-9_]+/g, (id) => ((stringHits[id] || []).length > 0 ? 'true' : 'false'));

  const tokens = expr.match(/\(|\)|\b(?:and|or|not|true|false)\b/gi) || [];
  let pos = 0;
  const parseOr = () => {
    let l = parseAnd();
    while (pos < tokens.length && tokens[pos].toLowerCase() === 'or') {
      pos++;
      l = l || parseAnd();
    }
    return l;
  };
  const parseAnd = () => {
    let l = parseNot();
    while (pos < tokens.length && tokens[pos].toLowerCase() === 'and') {
      pos++;
      l = l && parseNot();
    }
    return l;
  };
  const parseNot = () => {
    if (pos < tokens.length && tokens[pos].toLowerCase() === 'not') {
      pos++;
      return !parseNot();
    }
    if (pos >= tokens.length) return false;
    const t = tokens[pos++];
    if (t === '(') {
      const v = parseOr();
      if (tokens[pos] === ')') pos++;
      return v;
    }
    return t.toLowerCase() === 'true';
  };

  const matched = parsed.errors.length === 0 && parseOr();
  return {
    rule: parsed.name,
    meta: parsed.meta,
    techniques: parsed.techniques,
    matched,
    bytesScanned: bytes.length,
    matchedStringsCount: matches.length,
    totalStringsCount: parsed.strings.length,
    matches,
    errors: parsed.errors,
  };
}

// ---------------------------------------------------------------------------
// 6. MITRE ATT&CK RED-VS-BLUE COVERAGE MATRIX & NAVIGATOR LAYER EXPORT
// ---------------------------------------------------------------------------

export function buildAttackMatrix({
  sigmaRules = SIGMA_PRESETS,
  yaraRules = YARA_PRESETS,
  binaryReport = null,
  networkReport = null,
  purpleOutcomes = {},
} = {}) {
  const sigmaMap = {};
  for (const r of sigmaRules) {
    for (const t of r.techniques || []) {
      (sigmaMap[t] ||= []).push(r.name || r.id);
    }
  }
  const yaraMap = {};
  for (const r of yaraRules) {
    for (const t of r.techniques || []) {
      (yaraMap[t] ||= []).push(r.name || r.id);
    }
  }
  const binaryHits = new Set(binaryReport?.mitreTechniques || []);
  const networkHits = new Set(networkReport?.mitreTechniques || []);

  let total = 0;
  let covered = 0;
  let partial = 0;
  let redHitCount = 0;
  let netHitCount = 0;

  const tactics = MITRE_TACTICS.map((tactic) => {
    const techniques = tactic.techniques.map((tech) => {
      total++;
      const sRules = sigmaMap[tech.id] || [];
      const yRules = yaraMap[tech.id] || [];
      const ruleCount = sRules.length + yRules.length;
      const inBinary = binaryHits.has(tech.id);
      const inNetwork = networkHits.has(tech.id);
      const outcome = purpleOutcomes[tech.id] || null; // 'prevented' | 'detected' | 'missed' | null
      if (inBinary) redHitCount++;
      if (inNetwork) netHitCount++;

      let status = 'uncovered';
      if (outcome === 'prevented' || outcome === 'detected' || ruleCount >= 2) {
        status = 'covered';
        covered++;
      } else if (ruleCount === 1) {
        status = 'partial';
        partial++;
      }
      if (outcome === 'missed') {
        status = 'missed';
      }

      return {
        ...tech,
        tacticId: tactic.id,
        tacticName: tactic.name,
        sigmaRules: sRules,
        yaraRules: yRules,
        ruleCount,
        inBinary,
        inNetwork,
        outcome,
        status,
      };
    });
    return { ...tactic, techniques };
  });

  const coveragePct = total > 0 ? Number((((covered + partial * 0.5) / total) * 100).toFixed(1)) : 0;

  return {
    tactics,
    summary: {
      totalTechniques: total,
      coveredCount: covered,
      partialCount: partial,
      uncoveredCount: total - covered - partial,
      binaryHitCount: redHitCount,
      networkHitCount: netHitCount,
      coveragePct,
    },
  };
}

export function exportNavigatorLayer(matrix, name = 'Zoth Red/Blue Coverage Layer') {
  const techniques = [];
  for (const tac of matrix.tactics) {
    for (const tech of tac.techniques) {
      const score = tech.status === 'covered' ? 100 : tech.status === 'partial' ? 50 : tech.status === 'missed' ? 10 : 0;
      const color =
        tech.status === 'covered'
          ? '#34D399'
          : tech.status === 'partial'
            ? '#D4AF37'
            : tech.status === 'missed'
              ? '#EF4444'
              : '#1F2937';
      techniques.push({
        techniqueID: tech.id,
        tactic: tac.name.toLowerCase().replace(/\s+/g, '-'),
        score,
        color,
        comment: `Sigma: ${tech.sigmaRules.length}, YARA: ${tech.yaraRules.length}${tech.outcome ? `, Purple: ${tech.outcome}` : ''}`,
        enabled: true,
      });
    }
  }
  return {
    name,
    versions: { attack: '16', navigator: '5.1.0', layer: '4.5' },
    domain: 'enterprise-attack',
    description: `Generated by Zoth Red/Blue Team Wing (${matrix.summary.coveragePct}% ATT&CK coverage across ${matrix.summary.totalTechniques} tracked techniques).`,
    techniques,
  };
}

// ---------------------------------------------------------------------------
// 7. SAFE LOOPBACK SANDBOX DOCKER-COMPOSE GENERATOR
// ---------------------------------------------------------------------------

export function generateSandboxCompose(profile = 'purple-loopback-lab') {
  const header = `# ZothOS Isolated Red/Blue Sandbox Stack (${profile})
# Strict local loopback-only lab (127.0.0.1 bindings + internal sandbox network).
# Authorized local testing & detection validation ONLY.
name: zoth-redblue-sandbox

networks:
  sandbox-net:
    driver: bridge
    internal: true
  mgmt-loopback:
    driver: bridge

services:`;

  const targets = `
  juice-shop-target:
    image: bkimminich/juice-shop:latest
    container_name: zoth-lab-juiceshop
    restart: unless-stopped
    ports:
      - "127.0.0.1:3099:3000"
    networks:
      - sandbox-net
      - mgmt-loopback
    read_only: false`;

  const canary = `
  opencanary-deception:
    image: thinkst/opencanary:latest
    container_name: zoth-lab-opencanary
    restart: unless-stopped
    ports:
      - "127.0.0.1:2222:22"
      - "127.0.0.1:8089:80"
    networks:
      - sandbox-net
      - mgmt-loopback`;

  const caldera = `
  caldera-purple:
    image: ghcr.io/mitre/caldera:latest
    container_name: zoth-lab-caldera
    restart: unless-stopped
    ports:
      - "127.0.0.1:8888:8888"
    networks:
      - sandbox-net
      - mgmt-loopback`;

  if (profile === 'deception-canary') {
    return `${header}${canary}\n`;
  }
  if (profile === 'caldera-purple') {
    return `${header}${targets}${caldera}\n`;
  }
  return `${header}${targets}${canary}\n`;
}

export {
  analyzeNetworkCapture,
  createNetSpecimen,
  NET_SPECIMENS,
  stringEntropy,
} from './redBlueNetEngine.js';

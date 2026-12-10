import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  GHIDRA_MCP_VERSION,
  DEFAULT_BRIDGE_URL,
  GHIDRA_MCP_TOOLS,
  SYMBOL_ARG_RE,
  isValidSymbolArg,
  validateLoopbackBridgeUrl,
  computeShannonEntropy,
  classifyEntropy,
  detectBinaryMagic,
  formatHexDump,
  extractAsciiStrings,
  parseBinaryBuffer,
  applyVariableAnnotations,
} from '../src/utils/ghidraMcpEngine.js';

/** Write ASCII string into Uint8Array at offset. */
function writeAscii(buf, offset, str) {
  for (let i = 0; i < str.length; i += 1) {
    buf[offset + i] = str.charCodeAt(i) & 0xff;
  }
}

/** Deterministic 256-byte full-alphabet sequence (Shannon entropy === 8.0). */
function makeHighEntropyBytes(len = 256) {
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    out[i] = i & 0xff;
  }
  return out;
}

/** Build a minimal valid ELF64 binary with configurable endianness, machine, and sections. */
function buildElf64({ le = true, machine = 0x3e, entry = 0x401000, includeSections = true } = {}) {
  if (!includeSections) {
    const buf = new Uint8Array(64);
    const dv = new DataView(buf.buffer);
    buf.set([0x7f, 0x45, 0x4c, 0x46, 2, le ? 1 : 2, 1, 0], 0);
    dv.setUint16(18, machine, le);
    if (le) {
      dv.setUint32(24, entry >>> 0, true);
      dv.setUint32(28, Math.floor(entry / 0x100000000), true);
    } else {
      dv.setUint32(24, Math.floor(entry / 0x100000000), false);
      dv.setUint32(28, entry >>> 0, false);
    }
    return buf;
  }

  // Layout:
  // 0x000..0x03f: ELF64 header (64 bytes)
  // 0x040..0x07f: .shstrtab (64 bytes)
  // 0x080..0x0bf: .text payload (64 bytes, low entropy + ASCII marker)
  // 0x0c0..0x1bf: .packed payload (256 bytes, entropy 8.0)
  // 0x1c0..0x33f: 6 section headers * 64 bytes = 384 bytes
  const shstrtabOff = 0x40;
  const shstrtabSize = 0x40;
  const textOff = 0x80;
  const textSize = 0x40;
  const packedOff = 0xc0;
  const packedSize = 0x100;
  const shoff = 0x1c0;
  const shnum = 6;
  const totalSize = shoff + shnum * 64;

  const buf = new Uint8Array(totalSize);
  const dv = new DataView(buf.buffer);
  const setU64 = (off, val) => {
    const lo = val >>> 0;
    const hi = Math.floor(val / 0x100000000) >>> 0;
    if (le) {
      dv.setUint32(off, lo, true);
      dv.setUint32(off + 4, hi, true);
    } else {
      dv.setUint32(off, hi, false);
      dv.setUint32(off + 4, lo, false);
    }
  };

  buf.set([0x7f, 0x45, 0x4c, 0x46, 2, le ? 1 : 2, 1, 0], 0);
  dv.setUint16(18, machine, le);
  setU64(24, entry);
  setU64(40, shoff);
  dv.setUint16(58, 64, le); // e_shentsize
  dv.setUint16(60, shnum, le); // e_shnum
  dv.setUint16(62, 1, le); // e_shstrndx = 1

  // Populate .shstrtab: "\0.shstrtab\0.text\0.bss\0.packed\0"
  const strEntries = '\0.shstrtab\0.text\0.bss\0.packed\0';
  writeAscii(buf, shstrtabOff, strEntries);
  const offShstrtab = 1;
  const offText = strEntries.indexOf('.text');
  const offBss = strEntries.indexOf('.bss');
  const offPacked = strEntries.indexOf('.packed');

  // .text content (ASCII + zeros)
  writeAscii(buf, textOff, 'ELF64_HELLO_WORLD');
  // .packed content (all 256 byte values -> entropy 8.0)
  buf.set(makeHighEntropyBytes(packedSize), packedOff);

  const writeShdr = (idx, { nameOff, type, flags, addr, offset, size }) => {
    const base = shoff + idx * 64;
    dv.setUint32(base + 0, nameOff, le);
    dv.setUint32(base + 4, type, le);
    setU64(base + 8, flags);
    setU64(base + 16, addr);
    setU64(base + 24, offset);
    setU64(base + 32, size);
  };

  // 0: NULL section (nameOff 0 -> fallback section_0)
  writeShdr(0, { nameOff: 0, type: 0, flags: 0, addr: 0, offset: 0, size: 0 });
  // 1: .shstrtab
  writeShdr(1, { nameOff: offShstrtab, type: 3, flags: 0, addr: 0, offset: shstrtabOff, size: shstrtabSize });
  // 2: .text (A | X = 6)
  writeShdr(2, { nameOff: offText, type: 1, flags: 6, addr: 0x401000, offset: textOff, size: textSize });
  // 3: .bss (SHT_NOBITS = 8, W | A = 3) — even though offset points to .packed, NOBITS must yield entropy 0
  writeShdr(3, { nameOff: offBss, type: 8, flags: 3, addr: 0x403000, offset: packedOff, size: packedSize });
  // 4: .packed (W | A | X = 7)
  writeShdr(4, { nameOff: offPacked, type: 1, flags: 7, addr: 0x404000, offset: packedOff, size: packedSize });
  // 5: out-of-bounds nameOff -> fallback section_5, no flags -> '-'
  writeShdr(5, { nameOff: 9999, type: 1, flags: 0, addr: 0, offset: textOff, size: 8 });

  return buf;
}

/** Build a minimal valid ELF32 little-endian binary with section headers. */
function buildElf32({ machine = 0x28, entry = 0x08048000 } = {}) {
  const shstrtabOff = 0x40;
  const shstrtabSize = 0x20;
  const textOff = 0x60;
  const textSize = 0x20;
  const shoff = 0x80;
  const shnum = 3;
  const buf = new Uint8Array(shoff + shnum * 40);
  const dv = new DataView(buf.buffer);

  buf.set([0x7f, 0x45, 0x4c, 0x46, 1, 1, 1, 0], 0);
  dv.setUint16(18, machine, true);
  dv.setUint32(24, entry, true);
  dv.setUint32(32, shoff, true);
  dv.setUint16(46, 40, true); // e_shentsize
  dv.setUint16(48, shnum, true);
  dv.setUint16(50, 1, true); // e_shstrndx

  const strs = '\0.shstrtab\0.text\0';
  writeAscii(buf, shstrtabOff, strs);
  writeAscii(buf, textOff, 'ARM32_PAYLOAD_STR');

  const writeShdr32 = (idx, { nameOff, type, flags, addr, offset, size }) => {
    const base = shoff + idx * 40;
    dv.setUint32(base + 0, nameOff, true);
    dv.setUint32(base + 4, type, true);
    dv.setUint32(base + 8, flags, true);
    dv.setUint32(base + 12, addr, true);
    dv.setUint32(base + 16, offset, true);
    dv.setUint32(base + 20, size, true);
  };

  writeShdr32(0, { nameOff: 0, type: 0, flags: 0, addr: 0, offset: 0, size: 0 });
  writeShdr32(1, { nameOff: 1, type: 3, flags: 0, addr: 0, offset: shstrtabOff, size: shstrtabSize });
  writeShdr32(2, { nameOff: strs.indexOf('.text'), type: 1, flags: 7, addr: entry, offset: textOff, size: textSize });

  return buf;
}

/** Build a minimal valid PE32 or PE32+ binary. */
function buildPe({ is64 = true, machine = is64 ? 0x8664 : 0x014c, imageBase = is64 ? 0x140000000 : 0x400000, entryRva = 0x1000 } = {}) {
  const lfanew = 0x40;
  const coffOff = lfanew + 4;
  const optOff = coffOff + 20;
  const optSize = 0x40;
  const secOff = optOff + optSize;
  const numSec = 3;
  const textRawPtr = 0x200;
  const textRawSz = 0x40;
  const upxRawPtr = 0x240;
  const upxRawSz = 0x100;
  const totalSize = upxRawPtr + upxRawSz;

  const buf = new Uint8Array(totalSize);
  const dv = new DataView(buf.buffer);

  // DOS header
  buf[0] = 0x4d;
  buf[1] = 0x5a;
  dv.setUint32(0x3c, lfanew, true);

  // PE signature
  buf.set([0x50, 0x45, 0x00, 0x00], lfanew);

  // COFF header
  dv.setUint16(coffOff + 0, machine, true);
  dv.setUint16(coffOff + 2, numSec, true);
  dv.setUint16(coffOff + 16, optSize, true);

  // Optional header
  dv.setUint16(optOff + 0, is64 ? 0x20b : 0x10b, true);
  dv.setUint32(optOff + 16, entryRva, true);
  if (is64) {
    dv.setUint32(optOff + 24, imageBase >>> 0, true);
    dv.setUint32(optOff + 28, Math.floor(imageBase / 0x100000000) >>> 0, true);
  } else {
    dv.setUint32(optOff + 28, imageBase >>> 0, true);
  }

  const writePeSec = (idx, { name, vSize, vAddr, rawSz, rawPtr, chars }) => {
    const base = secOff + idx * 40;
    if (name) writeAscii(buf, base, name.slice(0, 8));
    dv.setUint32(base + 8, vSize, true);
    dv.setUint32(base + 12, vAddr, true);
    dv.setUint32(base + 16, rawSz, true);
    dv.setUint32(base + 20, rawPtr, true);
    dv.setUint32(base + 36, chars, true);
  };

  // Section 0: .text (R | X)
  writePeSec(0, {
    name: '.text',
    vSize: 0x100,
    vAddr: 0x1000,
    rawSz: textRawSz,
    rawPtr: textRawPtr,
    chars: 0x60000000,
  });
  // Section 1: .upx (R | W | X, high entropy)
  writePeSec(1, {
    name: '.upx',
    vSize: 0x200,
    vAddr: 0x2000,
    rawSz: upxRawSz,
    rawPtr: upxRawPtr,
    chars: 0xe0000000,
  });
  // Section 2: unnamed virtual-only section (rawSz === 0 -> falls back to vSize, chars === 0 -> '-')
  writePeSec(2, {
    name: '',
    vSize: 0x500,
    vAddr: 0x3000,
    rawSz: 0,
    rawPtr: 0,
    chars: 0,
  });

  writeAscii(buf, textRawPtr, 'PE_KERNEL32_IMPORT');
  buf.set(makeHighEntropyBytes(upxRawSz), upxRawPtr);

  return buf;
}

/** Build a minimal valid Mach-O 64-bit little-endian binary with LC_MAIN and LC_SEGMENT_64. */
function buildMachO64Le() {
  // Header: 32 bytes
  // Cmd 0: LC_MAIN (24 bytes) at offset 32
  // Cmd 1: LC_SEGMENT_64 (72 + 2*80 = 232 bytes) at offset 56..288
  // Section 0 payload at offset 0x140 (32 bytes)
  // Section 1 payload at offset 0x160 (256 bytes, packed)
  const cmdMainOff = 32;
  const cmdMainSize = 24;
  const cmdSegOff = cmdMainOff + cmdMainSize;
  const cmdSegSize = 72 + 2 * 80;
  const sec0Off = 0x140;
  const sec0Size = 32;
  const sec1Off = 0x160;
  const sec1Size = 256;
  const buf = new Uint8Array(sec1Off + sec1Size);
  const dv = new DataView(buf.buffer);

  // Magic 0xcffaedfe in big-endian byte order -> bytes [cf, fa, ed, fe]
  dv.setUint32(0, 0xcffaedfe, false);
  dv.setUint32(4, 0x0100000c, true); // CPU_TYPE_ARM64
  dv.setUint32(16, 2, true); // ncmds = 2

  // LC_MAIN (0x80000028)
  dv.setUint32(cmdMainOff + 0, 0x80000028, true);
  dv.setUint32(cmdMainOff + 4, cmdMainSize, true);
  dv.setUint32(cmdMainOff + 8, 0x3f80, true); // entryoff low
  dv.setUint32(cmdMainOff + 12, 0, true); // entryoff high

  // LC_SEGMENT_64 (0x19)
  dv.setUint32(cmdSegOff + 0, 0x19, true);
  dv.setUint32(cmdSegOff + 4, cmdSegSize, true);
  writeAscii(buf, cmdSegOff + 8, '__TEXT');
  dv.setUint32(cmdSegOff + 60, 5, true); // initProt = R(1) | X(4)
  dv.setUint32(cmdSegOff + 64, 2, true); // nsects = 2

  // Section 0: __text in __TEXT
  const s0 = cmdSegOff + 72;
  writeAscii(buf, s0 + 0, '__text');
  writeAscii(buf, s0 + 16, '__TEXT');
  dv.setUint32(s0 + 32, 0x100003f80 >>> 0, true);
  dv.setUint32(s0 + 36, 1, true);
  dv.setUint32(s0 + 40, sec0Size, true);
  dv.setUint32(s0 + 44, 0, true);
  dv.setUint32(s0 + 48, sec0Off, true);

  // Section 1: __packed with empty segname (inherits __TEXT)
  const s1 = s0 + 80;
  writeAscii(buf, s1 + 0, '__packed');
  dv.setUint32(s1 + 32, 0x4000, true);
  dv.setUint32(s1 + 36, 0, true);
  dv.setUint32(s1 + 40, sec1Size, true);
  dv.setUint32(s1 + 44, 0, true);
  dv.setUint32(s1 + 48, sec1Off, true);

  writeAscii(buf, sec0Off, 'MACHO_ARM64_TEXT');
  buf.set(makeHighEntropyBytes(sec1Size), sec1Off);

  return buf;
}

/** Build a minimal WASM binary with type (id 1), code (id 10, multi-byte LEB128 len=256), and custom unknown id 99. */
function buildWasm() {
  const header = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
  const typeSec = [1, 4, 0x01, 0x60, 0x00, 0x00]; // id=1, len=4
  // id=10 ('code'), LEB128(256) = [0x80, 0x02], 256 unique bytes -> entropy 8.0
  const codeHeader = [10, 0x80, 0x02];
  const codePayload = makeHighEntropyBytes(256);
  const unknownSec = [99, 5, 0x57, 0x41, 0x53, 0x4d, 0x21]; // "WASM!"

  const total = header.length + typeSec.length + codeHeader.length + codePayload.length + unknownSec.length;
  const buf = new Uint8Array(total);
  let p = 0;
  buf.set(header, p); p += header.length;
  buf.set(typeSec, p); p += typeSec.length;
  buf.set(codeHeader, p); p += codeHeader.length;
  buf.set(codePayload, p); p += codePayload.length;
  buf.set(unknownSec, p);
  return buf;
}

describe('ghidraMcpEngine constants and tool schemas', () => {
  it('exports expected version, default bridge URL, and regex', () => {
    assert.equal(GHIDRA_MCP_VERSION, '3.6.0');
    assert.equal(DEFAULT_BRIDGE_URL, 'http://127.0.0.1:8131');
    assert.ok(SYMBOL_ARG_RE instanceof RegExp);

    const validated = validateLoopbackBridgeUrl(DEFAULT_BRIDGE_URL);
    assert.deepEqual(validated, {
      valid: true,
      normalized: 'http://127.0.0.1:8131',
      error: null,
    });
  });

  it('exports all 8 GhidraMCP tool definitions with unique names, summaries, and CLI examples', () => {
    assert.equal(GHIDRA_MCP_TOOLS.length, 8);
    const expectedNames = [
      'list_methods',
      'decompile_function',
      'disassemble_function',
      'search_strings',
      'get_xrefs',
      'annotate_variable',
      'inspect_sections_and_entropy',
      'read_hex_dump',
    ];
    assert.deepEqual(
      GHIDRA_MCP_TOOLS.map((t) => t.name),
      expectedNames,
    );
    for (const tool of GHIDRA_MCP_TOOLS) {
      assert.equal(typeof tool.summary, 'string');
      assert.ok(tool.summary.length > 10);
      assert.equal(typeof tool.cli, 'string');
      assert.ok(tool.cli.length > 10);
    }
  });
});

describe('isValidSymbolArg', () => {
  it('accepts valid symbol identifiers up to 128 characters', () => {
    assert.equal(isValidSymbolArg('main'), true);
    assert.equal(isValidSymbolArg('  _start  '), true);
    assert.equal(isValidSymbolArg('std::string@PLT'), true);
    assert.equal(isValidSymbolArg('sym.foo_bar$1+2-3'), true);
    assert.equal(isValidSymbolArg('a'), true);
    assert.equal(isValidSymbolArg('A'.repeat(128)), true);
  });

  it('rejects empty, overlong, shell-injection, and non-string values', () => {
    assert.equal(isValidSymbolArg(''), false);
    assert.equal(isValidSymbolArg('   '), false);
    assert.equal(isValidSymbolArg('A'.repeat(129)), false);
    assert.equal(isValidSymbolArg('foo bar'), false);
    assert.equal(isValidSymbolArg('main;id'), false);
    assert.equal(isValidSymbolArg('$(whoami)'), false);
    assert.equal(isValidSymbolArg('path/to/sym'), false);
    assert.equal(isValidSymbolArg('vec<int>'), false);
    assert.equal(isValidSymbolArg(null), false);
    assert.equal(isValidSymbolArg(undefined), false);
    assert.equal(isValidSymbolArg(42), false);
    assert.equal(isValidSymbolArg({}), false);
  });
});

describe('validateLoopbackBridgeUrl', () => {
  it('accepts and normalizes valid http loopback URLs', () => {
    assert.deepEqual(validateLoopbackBridgeUrl('http://127.0.0.1:8131'), {
      valid: true,
      normalized: 'http://127.0.0.1:8131',
      error: null,
    });
    assert.deepEqual(validateLoopbackBridgeUrl('  http://127.0.0.1  '), {
      valid: true,
      normalized: 'http://127.0.0.1:8131',
      error: null,
    });
    assert.deepEqual(validateLoopbackBridgeUrl('http://LOCALHOST:9090/api/mcp?x=1'), {
      valid: true,
      normalized: 'http://localhost:9090',
      error: null,
    });
    assert.deepEqual(validateLoopbackBridgeUrl('http://[::1]:8131'), {
      valid: true,
      normalized: 'http://[::1]:8131',
      error: null,
    });
    assert.deepEqual(validateLoopbackBridgeUrl('http://[::1]'), {
      valid: true,
      normalized: 'http://[::1]:8131',
      error: null,
    });
    assert.deepEqual(validateLoopbackBridgeUrl('http://127.0.0.1:1'), {
      valid: true,
      normalized: 'http://127.0.0.1:1',
      error: null,
    });
    assert.deepEqual(validateLoopbackBridgeUrl('http://127.0.0.1:65535'), {
      valid: true,
      normalized: 'http://127.0.0.1:65535',
      error: null,
    });
  });

  it('rejects missing, malformed, non-http, credentialed, remote, and invalid-port URLs', () => {
    for (const empty of [null, undefined, 123, '', '   ']) {
      const res = validateLoopbackBridgeUrl(empty);
      assert.equal(res.valid, false);
      assert.equal(res.normalized, null);
      assert.match(res.error, /required/i);
    }

    const malformed = validateLoopbackBridgeUrl('not a valid url');
    assert.equal(malformed.valid, false);
    assert.match(malformed.error, /Malformed/i);

    for (const badProto of ['https://127.0.0.1:8131', 'ws://127.0.0.1:8131', 'file:///etc/passwd']) {
      const res = validateLoopbackBridgeUrl(badProto);
      assert.equal(res.valid, false);
      assert.match(res.error, /http:\/\//i);
    }

    for (const withCreds of ['http://user:pass@127.0.0.1:8131', 'http://admin@localhost:8131']) {
      const res = validateLoopbackBridgeUrl(withCreds);
      assert.equal(res.valid, false);
      assert.match(res.error, /Credentials/i);
    }

    for (const remote of [
      'http://example.com:8131',
      'http://0.0.0.0:8131',
      'http://192.168.1.10:8131',
      'http://127.0.0.2:8131',
    ]) {
      const res = validateLoopbackBridgeUrl(remote);
      assert.equal(res.valid, false);
      assert.match(res.error, /Non-loopback/i);
    }

    const zeroPort = validateLoopbackBridgeUrl('http://127.0.0.1:0');
    assert.equal(zeroPort.valid, false);
    assert.match(zeroPort.error, /Invalid loopback port/i);
  });
});

describe('computeShannonEntropy and classifyEntropy', () => {
  it('returns 0 for empty, null, undefined, or constant buffers', () => {
    assert.equal(computeShannonEntropy(null), 0);
    assert.equal(computeShannonEntropy(undefined), 0);
    assert.equal(computeShannonEntropy(new Uint8Array(0)), 0);
    assert.equal(computeShannonEntropy(new Uint8Array(64).fill(0x90)), 0);
  });

  it('computes exact Shannon entropy rounded to 4 decimal places', () => {
    assert.equal(computeShannonEntropy(new Uint8Array([0, 1, 0, 1])), 1);
    assert.equal(computeShannonEntropy(new Uint8Array([0, 1, 2, 3])), 2);
    assert.equal(computeShannonEntropy(makeHighEntropyBytes(256)), 8);
    // -(2/3)*log2(2/3) - (1/3)*log2(1/3) = 0.9182958... -> 0.9183
    assert.equal(computeShannonEntropy(new Uint8Array([0, 0, 1])), 0.9183);
  });

  it('classifies entropy thresholds accurately', () => {
    assert.equal(classifyEntropy(0), 'NORMAL');
    assert.equal(classifyEntropy(5.9999), 'NORMAL');
    assert.equal(classifyEntropy(6.0), 'ELEVATED');
    assert.equal(classifyEntropy(6.9999), 'ELEVATED');
    assert.equal(classifyEntropy(7.0), 'PACKED / ENCRYPTED');
    assert.equal(classifyEntropy(8.0), 'PACKED / ENCRYPTED');
  });
});

describe('detectBinaryMagic', () => {
  it('returns null for null, short, or unrecognized buffers', () => {
    assert.equal(detectBinaryMagic(null), null);
    assert.equal(detectBinaryMagic(new Uint8Array(3)), null);
    assert.equal(detectBinaryMagic(new Uint8Array([0xde, 0xad, 0xbe, 0xef])), null);
  });

  it('detects ELF32, ELF64, and generic ELF', () => {
    assert.equal(detectBinaryMagic(new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 1])), 'ELF32');
    assert.equal(detectBinaryMagic(new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 2])), 'ELF64');
    assert.equal(detectBinaryMagic(new Uint8Array([0x7f, 0x45, 0x4c, 0x46])), 'ELF');
    assert.equal(detectBinaryMagic(new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0])), 'ELF');
  });

  it('detects PE32, PE32+, generic PE, and rejects malformed MZ stubs', () => {
    assert.equal(detectBinaryMagic(buildPe({ is64: true })), 'PE32+');
    assert.equal(detectBinaryMagic(buildPe({ is64: false })), 'PE32');

    // Valid PE signature with unknown optional magic -> generic 'PE'
    const genericPe = new Uint8Array(0x60);
    genericPe[0] = 0x4d;
    genericPe[1] = 0x5a;
    new DataView(genericPe.buffer).setUint32(0x3c, 0x40, true);
    genericPe.set([0x50, 0x45, 0x00, 0x00], 0x40);
    assert.equal(detectBinaryMagic(genericPe), 'PE');

    // MZ shorter than 64 bytes -> null
    assert.equal(detectBinaryMagic(new Uint8Array([0x4d, 0x5a, 0x90, 0x00])), null);

    // MZ with lfanew < 0x40 -> null
    const badLfanew = new Uint8Array(0x80);
    badLfanew[0] = 0x4d;
    badLfanew[1] = 0x5a;
    new DataView(badLfanew.buffer).setUint32(0x3c, 0x10, true);
    assert.equal(detectBinaryMagic(badLfanew), null);
  });

  it('detects Mach-O 32/64 (LE/BE) and Universal Fat while rejecting Java class 0xcafebabe', () => {
    assert.equal(detectBinaryMagic(new Uint8Array([0xfe, 0xed, 0xfa, 0xcf])), 'Mach-O 64-bit');
    assert.equal(detectBinaryMagic(new Uint8Array([0xcf, 0xfa, 0xed, 0xfe])), 'Mach-O 64-bit');
    assert.equal(detectBinaryMagic(new Uint8Array([0xfe, 0xed, 0xfa, 0xce])), 'Mach-O 32-bit');
    assert.equal(detectBinaryMagic(new Uint8Array([0xce, 0xfa, 0xed, 0xfe])), 'Mach-O 32-bit');

    // Mach-O Universal with nfat = 2
    assert.equal(detectBinaryMagic(new Uint8Array([0xca, 0xfe, 0xba, 0xbe, 0, 0, 0, 2])), 'Mach-O Universal');
    // Java class file (0xcafebabe, version 52 > 16) and nfat = 0 must not match
    assert.equal(detectBinaryMagic(new Uint8Array([0xca, 0xfe, 0xba, 0xbe, 0, 0, 0, 52])), null);
    assert.equal(detectBinaryMagic(new Uint8Array([0xca, 0xfe, 0xba, 0xbe, 0, 0, 0, 0])), null);
    assert.equal(detectBinaryMagic(new Uint8Array([0xca, 0xfe, 0xba, 0xbe])), null);
  });

  it('detects WASM and respects non-zero Uint8Array byteOffset', () => {
    assert.equal(detectBinaryMagic(new Uint8Array([0x00, 0x61, 0x73, 0x6d, 1, 0, 0, 0])), 'WASM');
    assert.equal(detectBinaryMagic(new Uint8Array([0x00, 0x61, 0x73, 0x6d])), null);

    const pe = buildPe({ is64: true });
    const padded = new Uint8Array(pe.length + 16);
    padded.set(pe, 16);
    assert.equal(detectBinaryMagic(padded.subarray(16)), 'PE32+');
  });
});

describe('formatHexDump', () => {
  it('formats full 16-byte rows and partial trailing rows with ASCII column', () => {
    const sample = new Uint8Array([
      0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x20, 0x57, 0x6f,
      0x72, 0x6c, 0x64, 0x21, 0x00, 0x0a, 0x7e, 0x7f,
      0xde, 0xad, 0xbe, 0xef,
    ]);
    const rows = formatHexDump(sample, 0, 32);
    assert.equal(rows.length, 2);

    assert.equal(rows[0].offset, '0x00000000');
    assert.equal(rows[0].hex, '48 65 6c 6c 6f 20 57 6f  72 6c 64 21 00 0a 7e 7f');
    assert.equal(rows[0].ascii, 'Hello World!..~.');
    assert.equal(rows[0].line, '0x00000000  48 65 6c 6c 6f 20 57 6f  72 6c 64 21 00 0a 7e 7f  |Hello World!..~.|');

    assert.equal(rows[1].offset, '0x00000010');
    assert.equal(rows[1].hex, 'de ad be ef');
    assert.equal(rows[1].ascii, '....');
    assert.equal(rows[1].line, `0x00000010  ${'de ad be ef'.padEnd(48, ' ')}  |....|`);
  });

  it('clamps negative offset, minimum length (16), and maximum length (4096)', () => {
    assert.deepEqual(formatHexDump(new Uint8Array(0)), []);

    const big = new Uint8Array(5000);
    for (let i = 0; i < big.length; i += 1) big[i] = i & 0xff;

    // Negative offset clamps to 0; length 4 clamps up to 16 (1 row)
    const minRows = formatHexDump(big, -50, 4);
    assert.equal(minRows.length, 1);
    assert.equal(minRows[0].offset, '0x00000000');

    // Length 99999 clamps down to 4096 (256 rows)
    const maxRows = formatHexDump(big, 32, 99999);
    assert.equal(maxRows.length, 256);
    assert.equal(maxRows[0].offset, '0x00000020');
    assert.equal(maxRows[255].offset, '0x00001010');

    // Offset past end yields empty array
    assert.deepEqual(formatHexDump(big, 5000, 64), []);
  });
});

describe('extractAsciiStrings', () => {
  it('extracts printable ASCII runs including boundaries 0x20 and 0x7e and EOF strings', () => {
    const bytes = new Uint8Array([
      0x00, 0x61, 0x62, 0x63, 0x00, // "abc" (len 3, skipped for minLen=4)
      0x20, 0x7e, 0x41, 0x42, 0x1f, // " ~AB" at offset 0x5
      0x7f, 0x5a, 0x4f, 0x54, 0x48, // "ZOTH" at offset 0xb (at EOF, no null terminator)
    ]);
    assert.deepEqual(extractAsciiStrings(bytes, 4, 200), [
      { offset: '0x5', value: ' ~AB' },
      { offset: '0xb', value: 'ZOTH' },
    ]);
  });

  it('enforces minLen and maxCount limits cleanly', () => {
    assert.deepEqual(extractAsciiStrings(new Uint8Array(0)), []);

    const encoder = new TextEncoder();
    const raw = encoder.encode('one\0two2\0three3\0four44\0five55');
    assert.deepEqual(extractAsciiStrings(raw, 4, 2), [
      { offset: '0x4', value: 'two2' },
      { offset: '0x9', value: 'three3' },
    ]);
    assert.deepEqual(extractAsciiStrings(raw, 6, 10), [
      { offset: '0x9', value: 'three3' },
      { offset: '0x10', value: 'four44' },
      { offset: '0x17', value: 'five55' },
    ]);
  });
});

describe('parseBinaryBuffer', () => {
  it('throws on unsupported binary magic and accepts ArrayBuffer input', () => {
    assert.throws(
      () => parseBinaryBuffer(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])),
      /Unsupported file format/,
    );

    const wasm = buildWasm();
    const parsedFromArrayBuffer = parseBinaryBuffer(wasm.buffer);
    assert.equal(parsedFromArrayBuffer.name, 'uploaded.bin');
    assert.equal(parsedFromArrayBuffer.format, 'WASM');
  });

  it('parses ELF64 little-endian headers, sections, NOBITS zero-entropy, and packed detection', () => {
    const elf = buildElf64({ le: true, machine: 0x3e, entry: 0x401000, includeSections: true });
    const res = parseBinaryBuffer(elf, 'sample.elf');

    assert.equal(res.name, 'sample.elf');
    assert.equal(res.format, 'ELF64');
    assert.equal(res.arch, 'x86_64');
    assert.equal(res.endianness, 'little');
    assert.equal(res.entryPoint, '0x401000');
    assert.equal(res.sizeBytes, elf.length);
    assert.equal(res.sections.length, 6);
    assert.equal(res.packedSections, 1);

    assert.equal(res.sections[0].name, 'section_0');
    assert.equal(res.sections[0].flags, '-');

    const textSec = res.sections.find((s) => s.name === '.text');
    assert.ok(textSec);
    assert.equal(textSec.vaddr, '0x401000');
    assert.equal(textSec.flags, 'AX');
    assert.equal(textSec.packed, false);

    const bssSec = res.sections.find((s) => s.name === '.bss');
    assert.ok(bssSec);
    assert.equal(bssSec.flags, 'WA');
    assert.equal(bssSec.entropy, 0);
    assert.equal(bssSec.packed, false);

    const packedSec = res.sections.find((s) => s.name === '.packed');
    assert.ok(packedSec);
    assert.equal(packedSec.flags, 'WAX');
    assert.equal(packedSec.entropy, 8);
    assert.equal(packedSec.status, 'PACKED / ENCRYPTED');
    assert.equal(packedSec.packed, true);

    assert.equal(res.sections[5].name, 'section_5');
    assert.equal(res.sections[5].flags, '-');

    assert.ok(res.strings.some((s) => s.value.includes('ELF64_HELLO_WORLD')));
    assert.ok(res.hexRows.length > 0);
    assert.equal(res.hexRows[0].offset, '0x00000000');
  });

  it('parses ELF64 big-endian with unknown machine architecture fallback', () => {
    const elfBe = buildElf64({ le: false, machine: 0x1234, entry: 0x80001000, includeSections: false });
    const res = parseBinaryBuffer(elfBe, 'firmware.be');

    assert.equal(res.format, 'ELF64');
    assert.equal(res.endianness, 'big');
    assert.equal(res.arch, 'ELF-0x1234');
    assert.equal(res.entryPoint, '0x80001000');
    assert.deepEqual(res.sections, []);
    assert.equal(res.packedSections, 0);
  });

  it('parses ELF32 little-endian headers and 40-byte section headers', () => {
    const elf32 = buildElf32({ machine: 0x28, entry: 0x08048000 });
    const res = parseBinaryBuffer(elf32, 'arm32.elf');

    assert.equal(res.format, 'ELF32');
    assert.equal(res.arch, 'ARM');
    assert.equal(res.endianness, 'little');
    assert.equal(res.entryPoint, '0x8048000');
    assert.equal(res.sections.length, 3);
    assert.equal(res.sections[2].name, '.text');
    assert.equal(res.sections[2].flags, 'WAX');
    assert.ok(res.strings.some((s) => s.value === 'ARM32_PAYLOAD_STR'));
  });

  it('parses PE32+ and PE32 headers, entry points, section flags, and virtual-size fallback', () => {
    const pe64 = buildPe({ is64: true, machine: 0x8664, imageBase: 0x140000000, entryRva: 0x1234 });
    const res64 = parseBinaryBuffer(pe64, 'app64.exe');

    assert.equal(res64.format, 'PE32+');
    assert.equal(res64.arch, 'x86_64 (AMD64)');
    assert.equal(res64.entryPoint, '0x140001234');
    assert.equal(res64.sections.length, 3);
    assert.equal(res64.packedSections, 1);

    assert.equal(res64.sections[0].name, '.text');
    assert.equal(res64.sections[0].flags, 'RX');
    assert.equal(res64.sections[1].name, '.upx');
    assert.equal(res64.sections[1].flags, 'RWX');
    assert.equal(res64.sections[1].entropy, 8);
    assert.equal(res64.sections[1].packed, true);
    assert.equal(res64.sections[2].name, 'sec_2');
    assert.equal(res64.sections[2].size, 0x500);
    assert.equal(res64.sections[2].flags, '-');
    assert.equal(res64.sections[2].entropy, 0);

    const pe32 = buildPe({ is64: false, machine: 0x014c, imageBase: 0x400000, entryRva: 0x2000 });
    const res32 = parseBinaryBuffer(pe32, 'app32.exe');
    assert.equal(res32.format, 'PE32');
    assert.equal(res32.arch, 'x86 (i386)');
    assert.equal(res32.entryPoint, '0x402000');

    // Unknown PE machine fallback + non-zero subarray byteOffset
    const peUnknown = buildPe({ is64: false, machine: 0x7777 });
    const padded = new Uint8Array(peUnknown.length + 8);
    padded.set(peUnknown, 8);
    const resUnknown = parseBinaryBuffer(padded.subarray(8), 'odd.pe');
    assert.equal(resUnknown.arch, 'PE-0x7777');
  });

  it('parses Mach-O 64-bit LE, Mach-O 32-bit BE, and Mach-O Universal binaries', () => {
    const macho64 = buildMachO64Le();
    const res64 = parseBinaryBuffer(macho64, 'tool.macho');

    assert.equal(res64.format, 'Mach-O 64-bit');
    assert.equal(res64.arch, 'ARM64');
    assert.equal(res64.endianness, 'little');
    assert.equal(res64.entryPoint, '0x3f80');
    assert.equal(res64.sections.length, 2);
    assert.equal(res64.sections[0].name, '__TEXT.__text');
    assert.equal(res64.sections[0].flags, 'RX');
    assert.equal(res64.sections[1].name, '__TEXT.__packed');
    assert.equal(res64.sections[1].entropy, 8);
    assert.equal(res64.sections[1].packed, true);
    assert.equal(res64.packedSections, 1);

    // Mach-O 32-bit big-endian
    const macho32Be = new Uint8Array(28);
    const dv32 = new DataView(macho32Be.buffer);
    dv32.setUint32(0, 0xfeedface, false);
    dv32.setUint32(4, 0x7, false); // x86
    dv32.setUint32(16, 0, false); // ncmds = 0
    const res32 = parseBinaryBuffer(macho32Be, 'legacy.macho');
    assert.equal(res32.format, 'Mach-O 32-bit');
    assert.equal(res32.arch, 'x86');
    assert.equal(res32.endianness, 'big');

    // Mach-O Universal Fat
    const fat = new Uint8Array([0xca, 0xfe, 0xba, 0xbe, 0, 0, 0, 2, 0, 0, 0, 0]);
    const resFat = parseBinaryBuffer(fat, 'universal.bin');
    assert.equal(resFat.format, 'Mach-O Universal');
    assert.equal(resFat.arch, 'Universal Fat');
    assert.deepEqual(resFat.sections, []);
  });

  it('parses WASM sections with multi-byte LEB128 lengths and unknown section IDs', () => {
    const wasm = buildWasm();
    const res = parseBinaryBuffer(wasm, 'module.wasm');

    assert.equal(res.format, 'WASM');
    assert.equal(res.arch, 'WebAssembly (wasm32)');
    assert.equal(res.entryPoint, '0x8');
    assert.equal(res.sections.length, 3);
    assert.equal(res.packedSections, 1);

    assert.equal(res.sections[0].name, 'type');
    assert.equal(res.sections[0].flags, 'R');
    assert.equal(res.sections[0].size, 4);

    assert.equal(res.sections[1].name, 'code');
    assert.equal(res.sections[1].flags, 'RX');
    assert.equal(res.sections[1].size, 256);
    assert.equal(res.sections[1].entropy, 8);
    assert.equal(res.sections[1].packed, true);

    assert.equal(res.sections[2].name, 'sec_99');
    assert.equal(res.sections[2].flags, 'R');
    assert.equal(res.sections[2].size, 5);
    assert.ok(res.strings.some((s) => s.value === 'WASM!'));
  });
});

describe('applyVariableAnnotations', () => {
  it('returns input unchanged when pseudocode or annotations are empty or all invalid', () => {
    const code = 'int main() { return var_1; }';
    assert.equal(applyVariableAnnotations('', { var_1: 'ret' }), '');
    assert.equal(applyVariableAnnotations(null, { var_1: 'ret' }), null);
    assert.equal(applyVariableAnnotations(code, null), code);
    assert.equal(applyVariableAnnotations(code, {}), code);
    assert.equal(
      applyVariableAnnotations(code, { 'bad name': 'ret', var_1: 'bad;cmd' }),
      code,
    );
  });

  it('renames whole-word variables, escapes regex chars, skips invalid entries, and adds header comment', () => {
    const code = [
      'int check(int var_1, int var_10, int my_var_1) {',
      '  int s = foo.bar + var_1;',
      '  return s + var_10 + my_var_1;',
      '}',
    ].join('\n');

    const annotated = applyVariableAnnotations(code, {
      var_1: 'user_id',
      'foo.bar': 'salt_val',
      'invalid key': 'ignored',
      var_10: 'bad/name',
    });

    assert.ok(annotated.startsWith('/* Zoth Annotations: var_1 -> user_id, foo.bar -> salt_val */\n'));
    assert.ok(annotated.includes('int check(int user_id, int var_10, int my_var_1)'));
    assert.ok(annotated.includes('int s = salt_val + user_id;'));
    assert.ok(annotated.includes('return s + var_10 + my_var_1;'));
    // Ensure dot in foo.bar was escaped (not acting as wildcard)
    const dotTest = applyVariableAnnotations('int x = fooXbar + foo.bar;', { 'foo.bar': 'salt' });
    assert.ok(dotTest.includes('int x = fooXbar + salt;'));
  });
});

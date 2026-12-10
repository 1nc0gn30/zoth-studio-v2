import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EDGE_FORGE_VERSION,
  redactHomePaths,
  redactPayload,
  neutralizeCsvCell,
  sha256Hex,
  bytesToBase64,
  base64ToBytes,
  bytesToHexPreview,
  encodeULEB128,
  encodeSLEB128,
  decodeULEB128,
  WASM_SECTION_NAMES,
  WASM_KERNEL_PRESETS,
  assembleWasmPreset,
  inspectWasmBinary,
  executeWasmModule,
  EDGE_TARGETS,
  synthesizeEdgeTarget,
  simulateEdgeRequest,
  EXPECTED_HOST_TOOLCHAINS,
  buildHostToolchainSnapshot,
  buildOfflineToolchainSnapshot,
  exportEdgeJson,
  exportEdgeMarkdown,
  exportEdgeCsv,
} from '../src/utils/edgeForgeEngine.js';

/* ============================================================================
   1. Version, Home-Path Redaction & CSV Neutralization
   ============================================================================ */

test('EDGE_FORGE_VERSION is exported as a semver string', () => {
  assert.equal(EDGE_FORGE_VERSION, '2.3.0');
  assert.match(EDGE_FORGE_VERSION, /^\d+\.\d+\.\d+$/);
});

test('redactHomePaths redacts Linux, file://, macOS, and Windows home paths while preserving non-strings', () => {
  assert.equal(redactHomePaths(null), null);
  assert.equal(redactHomePaths(undefined), undefined);
  assert.equal(redactHomePaths(42), 42);
  assert.equal(redactHomePaths(false), false);

  assert.equal(redactHomePaths('/home/alice/project/src/index.js'), '~/project/src/index.js');
  assert.equal(redactHomePaths('/home/alice'), '~');
  assert.equal(redactHomePaths('file:///home/demo_dev-1.0/vault/note.md'), 'file://~/vault/note.md');
  assert.equal(redactHomePaths('file:///home/demo'), 'file://~');
  assert.equal(redactHomePaths('/Users/bob.smith/Desktop/key.pem'), '~/Desktop/key.pem');
  assert.equal(redactHomePaths('/Users/bob'), '~');
  assert.equal(redactHomePaths('C:\\Users\\charlie\\AppData\\Local\\tool.exe'), '~\\AppData\\Local\\tool.exe');
  assert.equal(redactHomePaths('D:\\Users\\charlie'), '~');

  assert.equal(
    redactHomePaths('a=/home/u1/x b=/Users/u2/y c=file:///home/u3/z'),
    'a=~/x b=~/y c=file://~/z'
  );
  // Non-matching paths remain untouched
  assert.equal(redactHomePaths('/opt/zoth-studio/dist /homes/alice /usr/local/bin'), '/opt/zoth-studio/dist /homes/alice /usr/local/bin');
});

test('redactPayload recursively redacts nested structures without mutating input', () => {
  const original = {
    path: '/home/demo/workspace/app',
    nested: {
      uri: 'file:///home/alice/docs',
      list: ['/Users/bob/bin', 123, true, null, { win: 'C:\\Users\\eve\\secret' }],
    },
  };

  const redacted = redactPayload(original);

  assert.deepEqual(redacted, {
    path: '~/workspace/app',
    nested: {
      uri: 'file://~/docs',
      list: ['~/bin', 123, true, null, { win: '~\\secret' }],
    },
  });
  // Original remains unmutated
  assert.equal(original.path, '/home/demo/workspace/app');
  assert.equal(original.nested.list[0], '/Users/bob/bin');
});

test('neutralizeCsvCell neutralizes spreadsheet formulas, redacts home paths, and escapes RFC 4180 delimiters', () => {
  assert.equal(neutralizeCsvCell('plain-value'), 'plain-value');
  assert.equal(neutralizeCsvCell(null), '');
  assert.equal(neutralizeCsvCell(undefined), '');
  assert.equal(neutralizeCsvCell(128), '128');

  // Formula-injection prefixes
  assert.equal(neutralizeCsvCell('=1+1'), "'=1+1");
  assert.equal(neutralizeCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)");
  assert.equal(neutralizeCsvCell('-42'), "'-42");
  assert.equal(neutralizeCsvCell('@HYPERLINK("http://x")'), '"\'@HYPERLINK(""http://x"")"');
  assert.equal(neutralizeCsvCell('\tcmd'), "'\tcmd");
  assert.equal(neutralizeCsvCell('\rcmd'), '"\'\rcmd"');

  // Commas, quotes, newlines, and combined path redaction
  assert.equal(neutralizeCsvCell('a, b'), '"a, b"');
  assert.equal(neutralizeCsvCell('line1\nline2'), '"line1\nline2"');
  assert.equal(
    neutralizeCsvCell('=HYPERLINK("file:///home/demo/secret.txt", "open")'),
    '"\'=HYPERLINK(""file://~/secret.txt"", ""open"")"'
  );
});

/* ============================================================================
   2. FIPS 180-4 SHA-256
   ============================================================================ */

test('sha256Hex matches standard FIPS 180-4 test vectors and supports strings, typed arrays, and ArrayBuffers', () => {
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  // 56-byte NIST two-block vector
  assert.equal(
    sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );
  // 55-byte single-block boundary and 64-byte full-block boundary
  assert.equal(sha256Hex('a'.repeat(55)).length, 64);
  assert.equal(
    sha256Hex('a'.repeat(55)),
    '9f4390f8d30c2dd92ec9f095b65e2b9ae9b0a925a5258e241c9f1e910f734318'
  );
  assert.equal(
    sha256Hex('a'.repeat(64)),
    'ffe054fe7ae0cb6dc65c3af9b61d5209f439851db43d0ba5997337df154668eb'
  );

  // Uint8Array, ArrayBuffer, and sliced DataView / TypedArray view with non-zero byteOffset
  const raw = new Uint8Array([0x00, 0x61, 0x62, 0x63, 0xff]);
  const subView = new Uint8Array(raw.buffer, 1, 3);
  const dataView = new DataView(raw.buffer, 1, 3);
  const exactBuf = new Uint8Array([0x61, 0x62, 0x63]).buffer;

  assert.equal(sha256Hex(subView), sha256Hex('abc'));
  assert.equal(sha256Hex(dataView), sha256Hex('abc'));
  assert.equal(sha256Hex(exactBuf), sha256Hex('abc'));

  // Null/undefined coerce to empty string
  assert.equal(sha256Hex(null), sha256Hex(''));
  assert.equal(sha256Hex(undefined), sha256Hex(''));

  // Deterministic on multi-byte UTF-8
  assert.equal(sha256Hex('zoth-λ-⚡'), sha256Hex(new TextEncoder().encode('zoth-λ-⚡')));
});

/* ============================================================================
   3. Base64, Hex Preview & LEB128 Encoders/Decoders
   ============================================================================ */

test('bytesToBase64 and base64ToBytes satisfy RFC 4648 vectors and full 0..255 binary roundtrip', () => {
  const vectors = [
    ['', ''],
    ['f', 'Zg=='],
    ['fo', 'Zm8='],
    ['foo', 'Zm9v'],
    ['foob', 'Zm9vYg=='],
    ['fooba', 'Zm9vYmE='],
    ['foobar', 'Zm9vYmFy'],
  ];

  for (const [plain, expectedB64] of vectors) {
    assert.equal(bytesToBase64(plain), expectedB64);
    assert.equal(new TextDecoder().decode(base64ToBytes(expectedB64)), plain);
  }

  // Full 256-byte binary roundtrip
  const allBytes = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) allBytes[i] = i;
  const encoded = bytesToBase64(allBytes);
  const decoded = base64ToBytes(encoded);
  assert.deepEqual(decoded, allBytes);

  // Whitespace/noise stripping and nullish inputs
  assert.equal(new TextDecoder().decode(base64ToBytes(' Zm9v\nYmFy\t ')), 'foobar');
  assert.deepEqual(base64ToBytes(''), new Uint8Array(0));
  assert.deepEqual(base64ToBytes(null), new Uint8Array(0));
});

test('bytesToHexPreview formats 16-byte rows and truncates cleanly past maxBytes', () => {
  assert.equal(bytesToHexPreview(new Uint8Array(0)), '');

  const exact16 = new Uint8Array(16).map((_, i) => i);
  assert.equal(
    bytesToHexPreview(exact16, 16),
    '0000: 00 01 02 03 04 05 06 07 08 09 0a 0b 0c 0d 0e 0f'
  );

  const bytes40 = new Uint8Array(40).map((_, i) => i);
  const preview = bytesToHexPreview(bytes40, 32);
  const lines = preview.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].startsWith('0000: 00 01 02'));
  assert.ok(lines[1].startsWith('0010: 10 11 12'));
  assert.equal(lines[2], '... (+8 more bytes)');
});

test('encodeULEB128, decodeULEB128, and encodeSLEB128 handle boundaries and edge cases', () => {
  assert.deepEqual(encodeULEB128(0), [0x00]);
  assert.deepEqual(encodeULEB128(127), [0x7f]);
  assert.deepEqual(encodeULEB128(128), [0x80, 0x01]);
  assert.deepEqual(encodeULEB128(624485), [0xe5, 0x8e, 0x26]);
  assert.deepEqual(encodeULEB128(0xffffffff), [0xff, 0xff, 0xff, 0xff, 0x0f]);

  for (const n of [0, 1, 63, 127, 128, 255, 16383, 16384, 624485, 0x7fffffff, 0xffffffff]) {
    const enc = new Uint8Array([0xaa, ...encodeULEB128(n), 0xbb]);
    const dec = decodeULEB128(enc, 1);
    assert.equal(dec.value, n);
    assert.equal(dec.nextOffset, enc.length - 1);
  }

  // Unterminated ULEB128 buffer and >35-bit overflow guard return cleanly without hanging
  assert.deepEqual(decodeULEB128(new Uint8Array([0x80, 0x80]), 0), { value: 0, nextOffset: 2 });
  assert.deepEqual(
    decodeULEB128(new Uint8Array([0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x01]), 0),
    { value: 0, nextOffset: 6 }
  );

  // SLEB128 standard signed vectors
  assert.deepEqual(encodeSLEB128(0), [0x00]);
  assert.deepEqual(encodeSLEB128(63), [0x3f]);
  assert.deepEqual(encodeSLEB128(64), [0xc0, 0x00]);
  assert.deepEqual(encodeSLEB128(-1), [0x7f]);
  assert.deepEqual(encodeSLEB128(-64), [0x40]);
  assert.deepEqual(encodeSLEB128(-65), [0xbf, 0x7f]);
  assert.deepEqual(encodeSLEB128(-123456), [0xc0, 0xbb, 0x78]);
  assert.deepEqual(encodeSLEB128(-1640531535), [0xb1, 0xf3, 0xdd, 0xf1, 0x79]);
  assert.deepEqual(encodeSLEB128(NaN), [0x00]);
  assert.deepEqual(encodeSLEB128(12.9), [0x0c]);
});

/* ============================================================================
   4. WebAssembly 1.0 Assembler, Inspector & Live Executor
   ============================================================================ */

test('WASM_SECTION_NAMES and WASM_KERNEL_PRESETS expose complete well-formed catalogs', () => {
  assert.equal(WASM_SECTION_NAMES[0], 'Custom');
  assert.equal(WASM_SECTION_NAMES[1], 'Type');
  assert.equal(WASM_SECTION_NAMES[7], 'Export');
  assert.equal(WASM_SECTION_NAMES[10], 'Code');
  assert.equal(WASM_SECTION_NAMES[12], 'DataCount');

  assert.equal(WASM_KERNEL_PRESETS.length, 4);
  const ids = WASM_KERNEL_PRESETS.map((p) => p.id);
  assert.deepEqual(ids, ['add_i32', 'fib_i32', 'checksum_xor', 'clamped_scale']);
  for (const preset of WASM_KERNEL_PRESETS) {
    assert.ok(preset.exportName.length > 0);
    assert.ok(preset.wat.includes('(module'));
    assert.ok(Array.isArray(preset.paramNames));
    assert.equal(preset.paramNames.length, preset.defaultArgs.length);
  }
});

test('assembleWasmPreset produces deterministic valid WebAssembly 1.0 modules for all presets and falls back cleanly', () => {
  for (const preset of WASM_KERNEL_PRESETS) {
    const first = assembleWasmPreset(preset.id);
    const second = assembleWasmPreset(preset.id);

    assert.equal(first.presetId, preset.id);
    assert.equal(first.exportName, preset.exportName);
    assert.ok(first.bytes instanceof Uint8Array);
    assert.equal(first.byteLength, first.bytes.length);
    assert.equal(first.sha256, second.sha256);
    assert.deepEqual(first.bytes, second.bytes);
    assert.equal(WebAssembly.validate(first.bytes), true);

    assert.equal(first.inspection.validMagic, true);
    assert.equal(first.inspection.magicHex, '00 61 73 6d');
    assert.equal(first.inspection.version, 1);
    assert.equal(first.inspection.error, null);
    assert.deepEqual(
      first.inspection.sections.map((s) => s.name),
      ['Type', 'Function', 'Export', 'Code']
    );
    assert.deepEqual(first.inspection.exports, [
      { name: preset.exportName, kind: 'func', index: 0 },
    ]);
  }

  // Default and unknown preset fallback to add_i32
  const def = assembleWasmPreset();
  const fallback = assembleWasmPreset('nonexistent_kernel');
  assert.equal(def.presetId, 'add_i32');
  assert.equal(fallback.presetId, 'add_i32');
  assert.equal(fallback.sha256, def.sha256);
});

test('inspectWasmBinary handles short buffers, bad magic, unknown sections, and all export kinds', () => {
  const shortRes = inspectWasmBinary(new Uint8Array([0x00, 0x61, 0x73]));
  assert.equal(shortRes.validMagic, false);
  assert.equal(shortRes.version, null);
  assert.deepEqual(shortRes.sections, []);
  assert.deepEqual(shortRes.exports, []);
  assert.match(shortRes.error, /shorter than 8-byte/);

  const badMagic = inspectWasmBinary(new Uint8Array([0xde, 0xad, 0xbe, 0xef, 0x01, 0x00, 0x00, 0x00]));
  assert.equal(badMagic.validMagic, false);
  assert.equal(badMagic.magicHex, 'de ad be ef');
  assert.equal(badMagic.version, 1);
  assert.match(badMagic.error, /Invalid WebAssembly magic header/);

  // Synthetic WASM header with Export section (func, table, memory, global, unknown) + unknown section 99
  const exportPayload = [
    0x05, // 5 exports
    0x01, 0x66, 0x00, 0x00, // "f", func, 0
    0x01, 0x74, 0x01, 0x01, // "t", table, 1
    0x01, 0x6d, 0x02, 0x00, // "m", memory, 0
    0x01, 0x67, 0x03, 0x02, // "g", global, 2
    0x01, 0x75, 0x09, 0x04, // "u", unknown, 4
  ];
  const synthetic = new Uint8Array([
    0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
    7, exportPayload.length, ...exportPayload,
    99, 2, 0xaa, 0xbb,
  ]);
  const insp = inspectWasmBinary(synthetic);
  assert.equal(insp.validMagic, true);
  assert.equal(insp.error, null);
  assert.equal(insp.sections.length, 2);
  assert.equal(insp.sections[0].name, 'Export');
  assert.equal(insp.sections[1].name, 'Section(99)');
  assert.deepEqual(insp.exports, [
    { name: 'f', kind: 'func', index: 0 },
    { name: 't', kind: 'table', index: 1 },
    { name: 'm', kind: 'memory', index: 0 },
    { name: 'g', kind: 'global', index: 2 },
    { name: 'u', kind: 'unknown', index: 4 },
  ]);
});

test('executeWasmModule executes all 4 assembled kernels with exact 32-bit WebAssembly semantics', async () => {
  // 1. add_i32 (including signed i32 wraparound)
  const addMod = assembleWasmPreset('add_i32');
  const addBasic = await executeWasmModule(addMod.bytes, 'add_i32', [17, 25]);
  assert.equal(addBasic.ok, true);
  assert.equal(addBasic.valid, true);
  assert.equal(addBasic.exportName, 'add_i32');
  assert.deepEqual(addBasic.args, [17, 25]);
  assert.equal(addBasic.result, 42);
  assert.equal(addBasic.sha256, addMod.sha256);
  assert.ok(addBasic.instantiateUs >= 1);
  assert.ok(addBasic.execUs >= 1);

  const addWrap = await executeWasmModule(addMod.bytes, null, [0x7fffffff, 1]);
  assert.equal(addWrap.ok, true);
  assert.equal(addWrap.exportName, 'add_i32');
  assert.equal(addWrap.result, -2147483648);

  // 2. fib_i32 (base cases, negative n, typical n)
  const fibMod = assembleWasmPreset('fib_i32');
  for (const [n, expected] of [[-5, 0], [0, 0], [1, 1], [2, 1], [10, 55], [20, 6765]]) {
    const res = await executeWasmModule(fibMod.bytes, 'fib_i32', [n]);
    assert.equal(res.ok, true);
    assert.equal(res.result, expected);
  }

  // 3. checksum_xor (verifies Knuth multiplier + unsigned right shift shr_u on negative a)
  const xorMod = assembleWasmPreset('checksum_xor');
  for (const [a, b] of [[1337, 4096], [-1, 0x12345678], [0, 0]]) {
    const expected = (Math.imul(a ^ b, -1640531535) ^ (a >>> 3)) | 0;
    const res = await executeWasmModule(xorMod.bytes, 'checksum_xor', [a, b]);
    assert.equal(res.ok, true);
    assert.equal(res.result, expected);
  }

  // 4. clamped_scale (default maxClamp=1000, custom maxClamp, and lower/upper clamp bounds)
  const clampDefault = assembleWasmPreset('clamped_scale');
  assert.equal((await executeWasmModule(clampDefault.bytes, 'clamped_scale', [40, 3])).result, 120);
  assert.equal((await executeWasmModule(clampDefault.bytes, 'clamped_scale', [-10, 5])).result, 0);
  assert.equal((await executeWasmModule(clampDefault.bytes, 'clamped_scale', [500, 10])).result, 1000);

  const clampCustom = assembleWasmPreset('clamped_scale', { maxClamp: 250.9 });
  assert.equal((await executeWasmModule(clampCustom.bytes, 'clamped_scale', [100, 5])).result, 250);

  const clampMin = assembleWasmPreset('clamped_scale', { maxClamp: -50 });
  assert.equal((await executeWasmModule(clampMin.bytes, 'clamped_scale', [10, 10])).result, 1);

  const clampMax = assembleWasmPreset('clamped_scale', { maxClamp: 5000000 });
  assert.equal((await executeWasmModule(clampMax.bytes, 'clamped_scale', [1500, 1000])).result, 1000000);
});

test('executeWasmModule handles invalid binaries, no-export valid modules, fallback export, and coerced args', async () => {
  const invalid = await executeWasmModule(new Uint8Array([1, 2, 3, 4]));
  assert.equal(invalid.ok, false);
  assert.equal(invalid.valid, false);
  assert.match(invalid.error, /rejected/);

  // Minimal valid empty WASM module (header only, no exports)
  const emptyValidWasm = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
  const noExports = await executeWasmModule(emptyValidWasm);
  assert.equal(noExports.ok, false);
  assert.equal(noExports.valid, true);
  assert.deepEqual(noExports.exports, []);
  assert.match(noExports.error, /no callable function export/);

  // Unknown requested export name falls back to first callable export; non-numeric/float args coerce cleanly
  const addMod = assembleWasmPreset('add_i32');
  const coerced = await executeWasmModule(addMod.bytes, 'missing_fn', ['12.8', 'not-a-num']);
  assert.equal(coerced.ok, true);
  assert.equal(coerced.exportName, 'add_i32');
  assert.deepEqual(coerced.args, [12, 0]);
  assert.equal(coerced.result, 12);

  // Non-array rawArgs defaults to empty args (0, 0)
  const noArgs = await executeWasmModule(addMod.bytes, 'add_i32', null);
  assert.equal(noArgs.ok, true);
  assert.deepEqual(noArgs.args, []);
  assert.equal(noArgs.result, 0);
});

/* ============================================================================
   5. Multi-Target Edge Synthesizer
   ============================================================================ */

test('EDGE_TARGETS and synthesizeEdgeTarget generate deterministic artifacts for all 5 targets', () => {
  assert.equal(EDGE_TARGETS.length, 5);
  const expectedIds = ['netlify-edge', 'cloudflare-worker', 'wasi-enclave', 'oci-scratch', 'kvm-microkernel'];
  assert.deepEqual(EDGE_TARGETS.map((t) => t.id), expectedIds);

  for (const target of EDGE_TARGETS) {
    const out1 = synthesizeEdgeTarget(target.id, {
      serviceName: 'Zoth Edge Node 01',
      routePath: '/api/v1/pulse',
      memoryMb: 256,
      zeroEgress: true,
      readOnlyRootfs: true,
      wasmPresetId: 'fib_i32',
    });
    const out2 = synthesizeEdgeTarget(target.id, {
      serviceName: 'Zoth Edge Node 01',
      routePath: '/api/v1/pulse',
      memoryMb: 256,
      zeroEgress: true,
      readOnlyRootfs: true,
      wasmPresetId: 'fib_i32',
    });

    assert.equal(out1.targetId, target.id);
    assert.equal(out1.version, EDGE_FORGE_VERSION);
    assert.equal(out1.config.serviceName, 'zoth-edge-node-01');
    assert.equal(out1.config.routePath, '/api/v1/pulse');
    assert.equal(out1.config.memoryMb, 256);
    assert.equal(out1.config.wasmPresetId, 'fib_i32');
    assert.equal(out1.manifestSha256, out2.manifestSha256);

    assert.equal(out1.artifacts.source.filename, target.filename);
    assert.equal(out1.artifacts.config.filename, target.configFilename);
    assert.equal(out1.artifacts.source.byteLength, new TextEncoder().encode(out1.artifacts.source.content).length);
    assert.equal(out1.artifacts.config.byteLength, new TextEncoder().encode(out1.artifacts.config.content).length);
    assert.equal(out1.artifacts.source.sha256, sha256Hex(out1.artifacts.source.content));
    assert.equal(out1.artifacts.config.sha256, sha256Hex(out1.artifacts.config.content));
    assert.ok(out1.estimatedFootprintKb >= target.baseArtifactKb);
  }
});

test('synthesizeEdgeTarget sanitizes inputs, clamps memory, and toggles zeroEgress/readOnlyRootfs policies', () => {
  // Fallback target + dirty serviceName/routePath + out-of-range memoryMb
  const sanitized = synthesizeEdgeTarget('unknown-target', {
    serviceName: '  !!!@@@  ',
    routePath: 'relative/no-leading-slash',
    memoryMb: 2,
  });
  assert.equal(sanitized.targetId, 'netlify-edge');
  assert.equal(sanitized.config.serviceName, 'zoth-edge-kernel');
  assert.equal(sanitized.config.routePath, '/api/edge/telemetry');
  assert.equal(sanitized.config.memoryMb, 16);

  const clampedHigh = synthesizeEdgeTarget('netlify-edge', {
    serviceName: 'A'.repeat(60),
    routePath: '/api/safe?inject=<script>',
    memoryMb: 999999,
  });
  assert.equal(clampedHigh.config.serviceName.length, 40);
  assert.equal(clampedHigh.config.routePath, '/api/safeinjectscript');
  assert.equal(clampedHigh.config.memoryMb, 4096);

  // WASI capability flags toggle
  const wasiStrict = JSON.parse(
    synthesizeEdgeTarget('wasi-enclave', { zeroEgress: true, readOnlyRootfs: true }).artifacts.config.content
  );
  const wasiOpen = JSON.parse(
    synthesizeEdgeTarget('wasi-enclave', { zeroEgress: false, readOnlyRootfs: false }).artifacts.config.content
  );
  assert.equal(wasiStrict.capabilities.networkSockets, false);
  assert.equal(wasiStrict.capabilities.filesystemWrite, false);
  assert.deepEqual(wasiStrict.capabilities.preopenedDirs, []);
  assert.equal(wasiOpen.capabilities.networkSockets, true);
  assert.equal(wasiOpen.capabilities.filesystemWrite, true);
  assert.deepEqual(wasiOpen.capabilities.preopenedDirs, ['/sandbox/tmp:ro']);

  // OCI seccomp syscall allowlist toggles socket/connect
  const ociStrict = JSON.parse(
    synthesizeEdgeTarget('oci-scratch', { zeroEgress: true }).artifacts.config.content
  );
  const ociOpen = JSON.parse(
    synthesizeEdgeTarget('oci-scratch', { zeroEgress: false }).artifacts.config.content
  );
  assert.equal(ociStrict.allowedSyscalls.includes('socket'), false);
  assert.equal(ociOpen.allowedSyscalls.includes('socket'), true);
  assert.equal(ociOpen.allowedSyscalls.includes('connect'), true);

  // KVM microkernel toggles -net none and readonly squashfs
  const kvmStrict = synthesizeEdgeTarget('kvm-microkernel', { zeroEgress: true, readOnlyRootfs: true });
  const kvmOpen = synthesizeEdgeTarget('kvm-microkernel', { zeroEgress: false, readOnlyRootfs: false });
  assert.ok(kvmStrict.artifacts.source.content.includes('-net none'));
  assert.ok(kvmStrict.artifacts.source.content.includes('readonly=on'));
  assert.equal(JSON.parse(kvmStrict.artifacts.config.content).networkMode, 'none (air-gapped)');
  assert.ok(kvmOpen.artifacts.source.content.includes('-netdev user,id=n0'));
  assert.ok(kvmOpen.artifacts.source.content.includes('readonly=off'));
  assert.equal(JSON.parse(kvmOpen.artifacts.config.content).rootfsMode, 'readwrite');
});

/* ============================================================================
   6. Deterministic Edge Request & Cold-Start Budget Simulator
   ============================================================================ */

test('simulateEdgeRequest handles route matching, method enforcement, timing budgets, and deterministic receipts', () => {
  // Exact match, warm start
  const exact = simulateEdgeRequest('cloudflare-worker', {
    method: ' get ',
    configuredRoute: '/api/edge/telemetry',
    requestPath: '/api/edge/telemetry',
    coldStart: false,
    zeroEgress: true,
    payloadBytes: 65536,
  });
  assert.equal(exact.targetId, 'cloudflare-worker');
  assert.equal(exact.method, 'GET');
  assert.equal(exact.routeMatch, 'exact');
  assert.equal(exact.status, 200);
  assert.equal(exact.verdict, 'ALLOWED');
  assert.equal(exact.timing.coldStartMs, 0);
  assert.equal(exact.timing.warmExecMs, 1.1);
  assert.equal(exact.timing.payloadSerializationMs, 1.4);
  assert.equal(exact.timing.totalLatencyMs, 2.5);
  assert.equal(exact.footprint.artifactKb, 12 + 64);
  assert.equal(exact.responseHeaders['x-zoth-egress-policy'], 'deny-all-wan');

  // Prefix match + cold start + zeroEgress false
  const prefix = simulateEdgeRequest('cloudflare-worker', {
    method: 'POST',
    configuredRoute: '/api/edge',
    requestPath: '/api/edge/metrics',
    coldStart: true,
    zeroEgress: false,
    payloadBytes: 1024,
  });
  assert.equal(prefix.routeMatch, 'prefix');
  assert.equal(prefix.status, 200);
  assert.equal(prefix.verdict, 'ALLOWED');
  assert.equal(prefix.timing.coldStartMs, 5);
  assert.equal(prefix.responseHeaders['x-zoth-egress-policy'], 'allowlist-only');

  // Non-slash partial prefix is a 404 miss
  const miss = simulateEdgeRequest('netlify-edge', {
    method: 'HEAD',
    configuredRoute: '/api/edge',
    requestPath: '/api/edge2',
  });
  assert.equal(miss.routeMatch, 'miss');
  assert.equal(miss.status, 404);
  assert.equal(miss.verdict, 'ROUTE_NOT_FOUND');

  // Disallowed HTTP method returns 405 regardless of route
  const blocked = simulateEdgeRequest('netlify-edge', {
    method: 'DELETE',
    configuredRoute: '/api/edge',
    requestPath: '/api/edge',
  });
  assert.equal(blocked.status, 405);
  assert.equal(blocked.verdict, 'METHOD_BLOCKED');

  // Payload clamping & fallback target
  const clamped = simulateEdgeRequest('does-not-exist', {
    payloadBytes: 99999999,
  });
  assert.equal(clamped.targetId, 'netlify-edge');
  assert.equal(clamped.footprint.artifactKb, 18 + 1024);

  const negativePayload = simulateEdgeRequest('netlify-edge', {
    payloadBytes: -500,
  });
  assert.equal(negativePayload.timing.payloadSerializationMs, 0);
  assert.equal(negativePayload.footprint.artifactKb, 18);

  // Determinism check on receiptSha256
  const exactRepeat = simulateEdgeRequest('cloudflare-worker', {
    method: 'GET',
    configuredRoute: '/api/edge/telemetry',
    requestPath: '/api/edge/telemetry',
    coldStart: false,
    zeroEgress: true,
    payloadBytes: 65536,
  });
  assert.equal(exact.receiptSha256, exactRepeat.receiptSha256);
  assert.notEqual(exact.receiptSha256, prefix.receiptSha256);
});

/* ============================================================================
   7. Host Toolchain Snapshot & Offline Fallback Builders
   ============================================================================ */

test('buildHostToolchainSnapshot computes summary flags, redacts paths, and truncates long versions', () => {
  assert.equal(EXPECTED_HOST_TOOLCHAINS.length, 10);

  const longVersion = `rustc 1.82.0 (/home/demo/.rustup) ${'x'.repeat(150)}`;
  const snap = buildHostToolchainSnapshot({
    kvm: true,
    checkedAt: '2026-12-08T00:00:00.000Z',
    toolchains: [
      {
        id: 'wat2wasm',
        label: 'wat2wasm',
        category: 'WASM',
        installed: true,
        path: '/home/demo/.local/bin/wat2wasm',
        version: '1.0.34',
      },
      {
        id: 'qemu-system-x86_64',
        installed: true,
        path: '/usr/bin/qemu-system-x86_64',
        version: longVersion,
      },
      {
        id: 'docker',
        installed: false,
      },
    ],
  });

  assert.equal(snap.mode, 'LIVE_HOST_TOOLCHAINS');
  assert.equal(snap.checkedAt, '2026-12-08T00:00:00.000Z');
  assert.equal(snap.kvm, true);
  assert.deepEqual(snap.summary, {
    total: 3,
    installed: 2,
    missing: 1,
    wat2wasmReady: true,
    kvmReady: true,
  });
  assert.equal(snap.toolchains[0].path, '~/.local/bin/wat2wasm');
  assert.equal(snap.toolchains[1].label, 'qemu-system-x86_64');
  assert.equal(snap.toolchains[1].category, 'Toolchain');
  assert.equal(snap.toolchains[1].version.length, 120);
  assert.ok(snap.toolchains[1].version.includes('~/.rustup'));
  assert.equal(snap.toolchains[2].path, null);
  assert.equal(snap.toolchains[2].version, null);
  assert.equal(snap.presets.length, WASM_KERNEL_PRESETS.length);
  assert.equal(snap.targets.length, EDGE_TARGETS.length);

  // kvmReady requires both kvm=true AND qemu-system-x86_64 installed
  const noQemu = buildHostToolchainSnapshot({ kvm: true, toolchains: [] });
  assert.equal(noQemu.summary.kvmReady, false);
  const noKvm = buildHostToolchainSnapshot({
    kvm: false,
    toolchains: [{ id: 'qemu-system-x86_64', installed: true }],
  });
  assert.equal(noKvm.summary.kvmReady, false);
});

test('buildOfflineToolchainSnapshot populates all expected toolchains as unavailable and redacts reason', () => {
  const offline = buildOfflineToolchainSnapshot('Failed reading /home/demo/studio.sock');
  assert.equal(offline.version, EDGE_FORGE_VERSION);
  assert.equal(offline.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(offline.reason, 'Failed reading ~/studio.sock');
  assert.equal(offline.kvm, false);
  assert.deepEqual(offline.summary, {
    total: EXPECTED_HOST_TOOLCHAINS.length,
    installed: 0,
    missing: EXPECTED_HOST_TOOLCHAINS.length,
    wat2wasmReady: false,
    kvmReady: false,
  });
  assert.equal(offline.toolchains.length, EXPECTED_HOST_TOOLCHAINS.length);
  assert.ok(offline.toolchains.every((tc) => tc.installed === false && tc.path === null));
});

/* ============================================================================
   8. Sanitized JSON, Markdown & Formula-Safe CSV Exporters
   ============================================================================ */

test('exportEdgeJson outputs valid redacted manifest for both minimal and full payloads', async () => {
  const minimal = JSON.parse(exportEdgeJson());
  assert.equal(minimal.schema, 'zoth.edge-forge.manifest.v2');
  assert.equal(minimal.version, EDGE_FORGE_VERSION);
  assert.equal(minimal.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(minimal.wasmModule, null);
  assert.equal(minimal.edgeTarget, null);
  assert.equal(minimal.requestSimulation, null);
  assert.equal(minimal.hostToolchains, null);

  const wasm = assembleWasmPreset('add_i32');
  const execution = await executeWasmModule(wasm.bytes, 'add_i32', [5, 7]);
  const targetSynthesis = synthesizeEdgeTarget('wasi-enclave', { serviceName: 'demo-enclave' });
  const simulation = simulateEdgeRequest('wasi-enclave', { method: 'GET' });
  const hostSnapshot = buildHostToolchainSnapshot({
    kvm: false,
    toolchains: [{ id: 'rustc', installed: true, path: '/home/demo/.cargo/bin/rustc', version: '1.82.0' }],
  });

  const rawJson = exportEdgeJson({ wasm, execution, targetSynthesis, simulation, hostSnapshot });
  assert.equal(rawJson.includes('/home/demo'), false);

  const parsed = JSON.parse(rawJson);
  assert.equal(parsed.mode, 'LIVE_HOST_TOOLCHAINS');
  assert.equal(parsed.wasmModule.presetId, 'add_i32');
  assert.equal(parsed.wasmModule.execution.result, 12);
  assert.equal(parsed.edgeTarget.targetId, 'wasi-enclave');
  assert.equal(parsed.edgeTarget.files.length, 2);
  assert.equal(parsed.requestSimulation.status, 200);
  assert.equal(parsed.hostToolchains.toolchains[0].path, '~/.cargo/bin/rustc');
});

test('exportEdgeMarkdown renders complete redacted dossier and handles minimal/failed execution states', async () => {
  const minimalMd = exportEdgeMarkdown();
  assert.ok(minimalMd.includes(`v${EDGE_FORGE_VERSION}`));
  assert.ok(minimalMd.includes('`BROWSER_OFFLINE_FALLBACK`'));
  assert.ok(minimalMd.includes('`UNAVAILABLE`'));
  assert.ok(minimalMd.includes('Engineered by Neal Frazier Tech (@1nc0gn30)'));
  assert.equal(minimalMd.includes('## 1. WebAssembly Binary Module'), false);

  const wasm = assembleWasmPreset('fib_i32');
  const execution = await executeWasmModule(wasm.bytes, 'fib_i32', [10]);
  const targetSynthesis = synthesizeEdgeTarget('kvm-microkernel');
  const simulation = simulateEdgeRequest('kvm-microkernel', { coldStart: true });
  const hostSnapshot = buildHostToolchainSnapshot({
    kvm: true,
    toolchains: [
      { id: 'wasmtime', category: 'WASI', installed: true, path: '/home/alice/.wasmtime/bin/wasmtime', version: '24.0.0' },
    ],
  });

  const md = exportEdgeMarkdown({ wasm, execution, targetSynthesis, simulation, hostSnapshot });
  assert.equal(md.includes('/home/alice'), false);
  assert.ok(md.includes('`AVAILABLE (/dev/kvm)`'));
  assert.ok(md.includes('## 1. WebAssembly Binary Module'));
  assert.ok(md.includes('fib_i32(10) = 55'));
  assert.ok(md.includes('## 2. Synthesized Edge / Micro-Kernel Target'));
  assert.ok(md.includes('## 3. Deterministic Request Dry-Run'));
  assert.ok(md.includes('## 4. Host Toolchain Inventory'));
  assert.ok(md.includes('`~/.wasmtime/bin/wasmtime`'));

  // Failed execution should not emit Live Execution Result bullet
  const failedMd = exportEdgeMarkdown({ wasm, execution: { ok: false, error: 'bad' } });
  assert.equal(failedMd.includes('Live Execution Result'), false);
});

test('exportEdgeCsv exports targets, toolchains, and custom rows with formula neutralization and path redaction', () => {
  const hostSnapshot = buildHostToolchainSnapshot({
    toolchains: [
      {
        id: 'wat2wasm',
        category: 'WASM',
        installed: true,
        path: '/home/demo/bin/wat2wasm',
        version: '1.0.34',
        purpose: 'Compile .wat, safely',
      },
    ],
  });

  const csv = exportEdgeCsv({
    hostSnapshot,
    customRows: [
      {
        rowType: 'AUDIT',
        id: '=CMD|calc',
        category: '+risk',
        status: 'WARN',
        artifact: '/Users/bob/report.csv',
        metric: '-99',
        latency: 12,
        note: 'Contains "quotes", comma, and\nnewline',
      },
    ],
  });

  assert.equal(csv.includes('/home/demo'), false);
  assert.equal(csv.includes('/Users/bob'), false);

  const lines = csv.split('\n');
  assert.equal(
    lines[0],
    'RowType,Identifier,Category,Status,ArtifactOrPath,FootprintOrVersion,ColdStartMs,IsolationOrPurpose'
  );
  // 5 EDGE_TARGET rows appear right after header
  assert.ok(lines[1].startsWith('EDGE_TARGET,netlify-edge,'));
  assert.ok(lines[5].startsWith('EDGE_TARGET,kvm-microkernel,'));
  // HOST_TOOLCHAIN row with redacted path and quoted comma in purpose
  assert.ok(lines[6].includes('HOST_TOOLCHAIN,wat2wasm,WASM,INSTALLED,~/bin/wat2wasm,1.0.34,0,"Compile .wat, safely"'));
  // Custom row neutralizes =, +, -, redacts /Users/bob, and quotes/doubles quotes + newline
  assert.ok(csv.includes("AUDIT,'=CMD|calc,'+risk,WARN,~/report.csv,'-99,12,\"Contains \"\"quotes\"\", comma, and\nnewline\""));
});

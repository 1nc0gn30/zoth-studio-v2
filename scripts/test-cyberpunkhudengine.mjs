import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  CYBERPUNK_HUD_SCHEMA_VERSION,
  ENTROPY_SAMPLE_PACKETS,
  redactHomePaths,
  redactPayload,
  sha256Hex,
  classifyEntropyTier,
  computeShannonEntropy,
  computeLatencyPercentiles,
  formatUptime,
  classifyThermalBand,
  buildCyberpunkHudSnapshot,
  buildBrowserOfflineTelemetry,
  neutralizeCsvCell,
  exportHudJson,
  exportHudMarkdown,
  exportHudCsv,
  diffHudSnapshots,
  formatHudDiff,
} from '../src/utils/cyberpunkHudEngine.js';

// Dynamically assembled synthetic fixtures (zero literal secret/token prefixes)
function makeSyntheticToken(parts, sep = '') {
  return parts.join(sep);
}

const DEMO_HOME = ['', 'home', 'demo'].join('/');
const DEMO_USERS = ['', 'Users', 'demo'].join('/');
const DEMO_TMP = ['', 'tmp', 'demo'].join('/');
const FIXED_TS = '2026-12-01T12:00:00.000Z';
const LATER_TS = '2026-12-01T12:05:00.000Z';

function nodeSha256(input) {
  return crypto.createHash('sha256').update(input).digest('hex');
}

// ============================================================================
// 1. Constants & Sample Packets
// ============================================================================

test('schema version and frozen entropy sample packets', () => {
  assert.equal(CYBERPUNK_HUD_SCHEMA_VERSION, '2.4.0');
  assert.equal(Object.isFrozen(ENTROPY_SAMPLE_PACKETS), true);
  assert.equal(ENTROPY_SAMPLE_PACKETS.length, 5);

  const byId = new Map(ENTROPY_SAMPLE_PACKETS.map((p) => [p.id, p]));
  for (const id of [
    'structured-json',
    'zero-padding',
    'binary-alternation',
    'hex-loopback-log',
    'high-entropy-digest',
  ]) {
    const pkt = byId.get(id);
    assert.ok(pkt, `expected sample packet ${id}`);
    assert.equal(typeof pkt.label, 'string');
    assert.equal(typeof pkt.description, 'string');
    assert.equal(typeof pkt.payload, 'string');
    assert.ok(pkt.payload.length > 0);
  }

  const zeroStats = computeShannonEntropy(byId.get('zero-padding').payload);
  assert.equal(zeroStats.entropyBitsPerByte, 0);
  assert.equal(zeroStats.uniqueSymbols, 1);
  assert.equal(zeroStats.tier, 'STRUCTURED_TEXT');

  const binStats = computeShannonEntropy(byId.get('binary-alternation').payload);
  assert.equal(binStats.entropyBitsPerByte, 1);
  assert.equal(binStats.uniqueSymbols, 2);
  assert.equal(binStats.efficiencyPct, 12.5);
  assert.equal(binStats.tier, 'STRUCTURED_TEXT');

  const jsonStats = computeShannonEntropy(byId.get('structured-json').payload);
  assert.equal(jsonStats.tier, 'TELEMETRY_DENSE');

  const highStats = computeShannonEntropy(byId.get('high-entropy-digest').payload);
  assert.ok(highStats.entropyBitsPerByte >= 5.2);
  assert.equal(highStats.tier, 'COMPRESSED_OR_CIPHERTEXT');
});

// ============================================================================
// 2. Redaction & Payload Sanitization
// ============================================================================

test('redactHomePaths strips control chars, home paths, file URIs, and synthetic tokens', () => {
  assert.equal(redactHomePaths(null), '');
  assert.equal(redactHomePaths(undefined), '');
  assert.equal(redactHomePaths(42), '42');

  // Strips disallowed ASCII control chars while keeping \t, \n, \r
  assert.equal(redactHomePaths('ok\u0000\u0007\u001F\u007F\tline\nnext\r'), 'ok\tline\nnext\r');

  // POSIX & macOS home paths and file URIs
  assert.equal(redactHomePaths(`${DEMO_HOME}/workspace/app`), '~/workspace/app');
  assert.equal(redactHomePaths(`dir=${DEMO_HOME}`), 'dir=~');
  assert.equal(redactHomePaths(`${DEMO_USERS}/projects/main.js`), '~/projects/main.js');
  assert.equal(redactHomePaths(`file://${DEMO_HOME}/notes.md`), '~/notes.md');
  assert.equal(redactHomePaths(`file://${DEMO_USERS}`), '~');

  // Non-home paths remain untouched
  assert.equal(redactHomePaths(`${DEMO_TMP}/output.log`), `${DEMO_TMP}/output.log`);

  // Dynamically assembled synthetic credential patterns are scrubbed
  const patterns = [
    makeSyntheticToken(['s', 'k', '-', 'demo0123456789abcd']),
    makeSyntheticToken(['g', 'h', 'p', '_', 'demo0123456789abcd']),
    makeSyntheticToken(['github', '_', 'pat', '_', 'demo0123456789abcdefgh']),
    makeSyntheticToken(['A', 'I', 'z', 'a', 'demo0123456789abcdefgh']),
    makeSyntheticToken(['x', 'o', 'x', 'b', '-', 'demo0123456789abcd']),
    makeSyntheticToken(['A', 'K', 'I', 'A', '0123456789ABCDEF']),
  ];
  for (const tok of patterns) {
    assert.equal(redactHomePaths(`prefix ${tok} suffix`), 'prefix [REDACTED_SECRET] suffix');
  }
});

test('redactPayload recursively sanitizes objects, keys, arrays, and preserves primitives', () => {
  const synth = makeSyntheticToken(['s', 'k', '-', 'synthetic9876543210']);
  const input = {
    [`${DEMO_HOME}/key`]: `${DEMO_USERS}/val`,
    nested: {
      secret: `tok=${synth}`,
      list: [`file://${DEMO_HOME}/a`, 123, true, false, null, undefined],
    },
    count: 7,
  };

  const out = redactPayload(input);
  assert.deepEqual(out, {
    '~/key': '~/val',
    nested: {
      secret: 'tok=[REDACTED_SECRET]',
      list: ['~/a', 123, true, false, null, undefined],
    },
    count: 7,
  });
});

// ============================================================================
// 3. Pure-JS FIPS 180-4 SHA-256
// ============================================================================

test('sha256Hex matches FIPS 180-4 vectors and node:crypto across types and block sizes', () => {
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  // 56-byte boundary triggers extra padding block
  const boundary56 = 'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq';
  assert.equal(
    sha256Hex(boundary56),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );

  // Null / undefined hash as empty string
  assert.equal(sha256Hex(null), sha256Hex(''));
  assert.equal(sha256Hex(undefined), sha256Hex(''));

  // Multibyte UTF-8
  const utf8 = 'Zoth HUD — café 日本語 🚀';
  assert.equal(sha256Hex(utf8), nodeSha256(utf8));

  // Uint8Array and sliced DataView (ArrayBufferView with non-zero byteOffset)
  const raw = Uint8Array.from({ length: 300 }, (_, i) => (i * 37) & 0xff);
  assert.equal(sha256Hex(raw), nodeSha256(raw));

  const view = new DataView(raw.buffer, 17, 128);
  assert.equal(sha256Hex(view), nodeSha256(raw.subarray(17, 145)));
});

// ============================================================================
// 4. Shannon Entropy & Tier Classification
// ============================================================================

test('classifyEntropyTier covers all threshold boundaries', () => {
  assert.equal(classifyEntropyTier(5.0, 0), 'EMPTY_FRAME');
  assert.equal(classifyEntropyTier(5.0, -1), 'EMPTY_FRAME');
  assert.equal(classifyEntropyTier(0, 10), 'STRUCTURED_TEXT');
  assert.equal(classifyEntropyTier(3.4999, 10), 'STRUCTURED_TEXT');
  assert.equal(classifyEntropyTier(3.5, 10), 'TELEMETRY_DENSE');
  assert.equal(classifyEntropyTier(5.1999, 10), 'TELEMETRY_DENSE');
  assert.equal(classifyEntropyTier(5.2, 10), 'COMPRESSED_OR_CIPHERTEXT');
  assert.equal(classifyEntropyTier(7.1999, 10), 'COMPRESSED_OR_CIPHERTEXT');
  assert.equal(classifyEntropyTier(7.2, 10), 'HIGH_ENTROPY_ANOMALY');
  assert.equal(classifyEntropyTier(8.0, 256), 'HIGH_ENTROPY_ANOMALY');
});

test('computeShannonEntropy handles empty, uniform, full 256-symbol, and special byte labels', () => {
  const empty = computeShannonEntropy('');
  assert.deepEqual(empty, {
    byteLength: 0,
    uniqueSymbols: 0,
    entropyBitsPerByte: 0,
    efficiencyPct: 0,
    tier: 'EMPTY_FRAME',
    topBytes: [],
    sha256: nodeSha256(''),
  });

  // Maximum 8.0 bits/byte across all 256 distinct byte values
  const all256 = Uint8Array.from({ length: 256 }, (_, i) => i);
  const full = computeShannonEntropy(all256);
  assert.equal(full.byteLength, 256);
  assert.equal(full.uniqueSymbols, 256);
  assert.equal(full.entropyBitsPerByte, 8);
  assert.equal(full.efficiencyPct, 100);
  assert.equal(full.tier, 'HIGH_ENTROPY_ANOMALY');
  assert.equal(full.topBytes.length, 12);
  // Equal count ties break by ascending byte value
  assert.equal(full.topBytes[0].byte, 0);
  assert.equal(full.topBytes[0].hex, '0x00');
  assert.equal(full.topBytes[0].label, '0x00');
  assert.equal(full.topBytes[9].label, 'TAB');
  assert.equal(full.topBytes[10].label, 'LF');
  assert.equal(full.sha256, nodeSha256(all256));

  // Verify special printable/whitespace byte labels
  const special = computeShannonEntropy(new Uint8Array([0x20, 0x20, 0x0d, 0x41, 0xff]));
  const labels = new Map(special.topBytes.map((b) => [b.byte, b.label]));
  assert.equal(labels.get(0x20), 'SP');
  assert.equal(labels.get(0x0d), 'CR');
  assert.equal(labels.get(0x41), 'A');
  assert.equal(labels.get(0xff), '0xFF');
  assert.equal(special.topBytes[0].byte, 0x20);
  assert.equal(special.topBytes[0].ratioPct, 40);
});

// ============================================================================
// 5. Latency Percentiles, Uptime & Thermal Band
// ============================================================================

test('computeLatencyPercentiles handles invalid, empty, single, and unsorted datasets', () => {
  const zero = { count: 0, min: 0, p50: 0, p95: 0, max: 0, avg: 0 };
  assert.deepEqual(computeLatencyPercentiles(), zero);
  assert.deepEqual(computeLatencyPercentiles([]), zero);
  assert.deepEqual(computeLatencyPercentiles(null), zero);
  assert.deepEqual(computeLatencyPercentiles([-5, NaN, Infinity, -Infinity, 'nope']), zero);

  assert.deepEqual(computeLatencyPercentiles([4.567]), {
    count: 1,
    min: 4.57,
    p50: 4.57,
    p95: 4.57,
    max: 4.57,
    avg: 4.57,
  });

  // 20 values 1..20 in shuffled order plus invalid entries that must be filtered
  const shuffled = [
    15, 2, 20, -1, 8, 11, NaN, 1, 19, 6, 14, 3, 17, 10, 5, 18, 12, 4, 16, 9, 7, 13, Infinity,
  ];
  assert.deepEqual(computeLatencyPercentiles(shuffled), {
    count: 20,
    min: 1,
    p50: 10,
    p95: 19,
    max: 20,
    avg: 10.5,
  });

  // Zero latencies are valid non-negative measurements
  assert.deepEqual(computeLatencyPercentiles([0, 0, 3]), {
    count: 3,
    min: 0,
    p50: 0,
    p95: 3,
    max: 3,
    avg: 1,
  });
});

test('formatUptime formats seconds, minutes, hours, and days', () => {
  assert.equal(formatUptime(0), '0m 00s');
  assert.equal(formatUptime(-50), '0m 00s');
  assert.equal(formatUptime(NaN), '0m 00s');
  assert.equal(formatUptime(65.9), '1m 05s');
  assert.equal(formatUptime(3661), '1h 01m');
  assert.equal(formatUptime(90061), '1d 01h 01m');
});

test('classifyThermalBand classifies UNKNOWN, COOL, WARM, HOT, and CRITICAL', () => {
  assert.deepEqual(classifyThermalBand(null), { state: 'UNKNOWN', critical: false });
  assert.deepEqual(classifyThermalBand(undefined), { state: 'UNKNOWN', critical: false });
  assert.deepEqual(classifyThermalBand(NaN), { state: 'UNKNOWN', critical: false });
  assert.deepEqual(classifyThermalBand('invalid'), { state: 'UNKNOWN', critical: false });
  assert.deepEqual(classifyThermalBand(61.9), { state: 'COOL', critical: false });
  assert.deepEqual(classifyThermalBand(62), { state: 'WARM', critical: false });
  assert.deepEqual(classifyThermalBand(74.9), { state: 'WARM', critical: false });
  assert.deepEqual(classifyThermalBand(75), { state: 'HOT', critical: false });
  assert.deepEqual(classifyThermalBand(84.9), { state: 'HOT', critical: false });
  assert.deepEqual(classifyThermalBand(85), { state: 'CRITICAL', critical: true });
  assert.deepEqual(classifyThermalBand(99), { state: 'CRITICAL', critical: true });
});

// ============================================================================
// 6. Live Telemetry Snapshot Builder
// ============================================================================

test('buildCyberpunkHudSnapshot normalizes, clamps, redacts, and fingerprints deterministically', () => {
  const synth = makeSyntheticToken(['g', 'h', 'p', '_', 'demo00112233445566']);
  const params = {
    timestamp: FIXED_TS,
    host: {
      isZothOS: true,
      distro: `ZothOS (${DEMO_HOME})`,
      release: '2.4',
      kernel: '6.12.0',
      arch: 'x86_64',
      hostname: `node-${synth}`,
      cpus: 8,
      cpuModel: 'Demo Core 8',
      cpuPct: 142.5, // clamped to 100
      loadavg: [2.0, -5, 9999], // clamped to [2, 0, 1024]
      totalMem: 16384,
      freeMem: 8192,
      disk: { mount: `${DEMO_HOME}/data`, totalGiB: 500, freeGiB: 300 },
      thermalZones: [
        { name: `${DEMO_HOME}/z0`, type: 'pkg', tempC: 55.25 },
        { name: 'z1', type: 'nvme', tempC: 76.44 },
        { name: 'bad-hi', type: 'sensor', tempC: 200 },
        { name: 'bad-lo', type: 'sensor', tempC: -40 },
        { name: 'bad-nan', type: 'sensor', tempC: 'x' },
      ],
      gpu: {
        name: `DemoGPU ${DEMO_USERS}`,
        tempC: 64.26,
        utilizationPct: 88.88,
        memoryUsedMiB: 4096,
        memoryTotalMiB: 8192,
      },
      audioDevice: 'PipeWire Loopback',
      uptime: 7320,
    },
    status: {
      kvm: true,
      services: {
        ollama: { up: true, port: 11434, models: ['m1', 'm2'] },
        memory: { up: true, name: `Mem ${DEMO_HOME}`, port: 8094 },
        vault: { up: false, port: 8787 },
        ignoredUnknown: { up: true, port: 9999 },
      },
    },
    fleet: {
      checkedAt: FIXED_TS,
      ports: [
        { port: 8102, id: 'bridge', name: `Bridge ${DEMO_HOME}`, category: 'Core', up: true, latencyMs: 3.456, statusCode: 200, isCore: true },
        { port: 3000, id: 'studio', name: 'Studio', category: 'Core', up: true, latencyMs: 1.234 },
        { port: 8787, id: 'vault', name: 'Vault', category: 'Core', up: false, latencyMs: 99, statusCode: 503 },
        { port: -1, id: 'invalid', up: true },
        { port: 0, id: 'zero', up: true },
      ],
    },
    reality: { mode: 'matrix', allModes: ['gold', 'matrix'] },
  };

  const snapA = buildCyberpunkHudSnapshot(params);
  const snapB = buildCyberpunkHudSnapshot(params);

  // Strict determinism
  assert.deepEqual(snapA, snapB);
  assert.equal(snapA.mode, 'LIVE_HOST_TELEMETRY');
  assert.equal(snapA.version, CYBERPUNK_HUD_SCHEMA_VERSION);
  assert.equal(snapA.schemaVersion, CYBERPUNK_HUD_SCHEMA_VERSION);
  assert.equal(snapA.checkedAt, FIXED_TS);

  // Host normalization & clamping
  assert.equal(snapA.host.distro, 'ZothOS (~)');
  assert.equal(snapA.host.hostname, 'node-[REDACTED_SECRET]');
  assert.equal(snapA.host.cpu.cores, 8);
  assert.equal(snapA.host.cpu.pct, 100);
  assert.deepEqual(snapA.host.cpu.loadavg, [2, 0, 1024]);
  assert.equal(snapA.host.cpu.loadPerCore, 0.25);
  assert.deepEqual(snapA.host.memory, { totalMiB: 16384, freeMiB: 8192, usedMiB: 8192, usedPct: 50 });
  assert.deepEqual(snapA.host.disk, { mount: '~/data', totalGiB: 500, usedGiB: 200, freeGiB: 300, usedPct: 40 });
  assert.equal(snapA.host.thermal.count, 2);
  assert.equal(snapA.host.thermal.minTempC, 55.3);
  assert.equal(snapA.host.thermal.maxTempC, 76.4);
  assert.equal(snapA.host.thermal.state, 'HOT');
  assert.equal(snapA.host.thermal.critical, false);
  assert.equal(snapA.host.thermal.zones[0].name, '~/z0');
  assert.deepEqual(snapA.host.gpu, {
    name: 'DemoGPU ~',
    tempC: 64.3,
    utilizationPct: 88.9,
    memoryUsedMiB: 4096,
    memoryTotalMiB: 8192,
    memoryPct: 50,
  });
  assert.deepEqual(snapA.host.audio, {
    subsystem: 'Detected',
    device: 'PipeWire Loopback',
    detected: true,
  });
  assert.equal(snapA.host.uptimeFormatted, '2h 02m');

  // Daemons preferred ordering & unknown filtering
  assert.equal(snapA.daemons.kvm, true);
  assert.equal(snapA.daemons.totalCount, 3);
  assert.equal(snapA.daemons.onlineCount, 2);
  assert.deepEqual(
    snapA.daemons.core.map((d) => d.id),
    ['memory', 'vault', 'ollama']
  );
  assert.equal(snapA.daemons.core[0].name, 'Mem ~');
  assert.equal(snapA.daemons.core[1].status, 'OFFLINE');
  assert.equal(snapA.daemons.core[2].modelsCount, 2);

  // Fleet sorting, filtering, dark port zeroing, latency stats
  assert.equal(snapA.fleet.total, 3);
  assert.equal(snapA.fleet.live, 2);
  assert.equal(snapA.fleet.dark, 1);
  assert.equal(snapA.fleet.healthPct, 66.7);
  assert.deepEqual(
    snapA.fleet.ports.map((p) => p.port),
    [3000, 8102, 8787]
  );
  assert.equal(snapA.fleet.ports[0].statusCode, 200);
  assert.equal(snapA.fleet.ports[1].name, 'Bridge ~');
  assert.equal(snapA.fleet.ports[2].status, 'DARK');
  assert.equal(snapA.fleet.ports[2].latencyMs, 0);
  assert.equal(snapA.fleet.ports[2].statusCode, 0);
  assert.equal(snapA.fleet.ports[0].frameHash.length, 12);
  assert.equal(snapA.fleet.latencyStats.count, 2);
  assert.equal(snapA.fleet.latencyStats.min, 1.23);
  assert.equal(snapA.fleet.latencyStats.max, 3.46);

  // Receipt integrity
  assert.equal(snapA.frameReceipt.algorithm, 'SHA-256 (FIPS 180-4)');
  assert.equal(snapA.frameReceipt.sha256, snapA.entropy.sha256);
  assert.equal(snapA.frameReceipt.packetBytes, snapA.entropy.byteLength);
  assert.equal(snapA.frameReceipt.deterministic, true);
  assert.deepEqual(snapA.reality, { mode: 'matrix', allModes: ['gold', 'matrix'] });
});

test('buildCyberpunkHudSnapshot handles empty default arguments cleanly', () => {
  const snap = buildCyberpunkHudSnapshot({ timestamp: FIXED_TS });
  assert.equal(snap.mode, 'LIVE_HOST_TELEMETRY');
  assert.equal(snap.host.cpu.cores, 1);
  assert.equal(snap.host.gpu, null);
  assert.equal(snap.host.thermal.state, 'UNKNOWN');
  assert.equal(snap.host.audio.detected, false);
  assert.equal(snap.daemons.totalCount, 0);
  assert.equal(snap.fleet.total, 0);
  assert.equal(snap.fleet.healthPct, 0);
  assert.equal(snap.reality.mode, 'gold');
});

// ============================================================================
// 7. Browser Offline Telemetry Fallback
// ============================================================================

test('buildBrowserOfflineTelemetry builds sanitized offline fallback from injected runtime', () => {
  const full = buildBrowserOfflineTelemetry(
    {
      hardwareConcurrency: 12,
      deviceMemory: 16,
      onLine: false,
      language: 'en-GB',
      userAgentData: { platform: `Linux ${DEMO_HOME}` },
    },
    { now: () => 432.129 },
    { width: 1920, height: 1080, colorDepth: 30 }
  );

  assert.equal(full.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(full.version, CYBERPUNK_HUD_SCHEMA_VERSION);
  assert.equal(full.host, null);
  assert.equal(full.browser.platform, 'Linux ~');
  assert.equal(full.browser.hardwareConcurrency, 12);
  assert.equal(full.browser.deviceMemoryGiB, 16);
  assert.equal(full.browser.monotonicMs, 432.13);
  assert.equal(full.browser.screenResolution, '1920x1080');
  assert.equal(full.browser.colorDepth, 30);
  assert.equal(full.browser.online, false);
  assert.equal(full.browser.language, 'en-GB');
  assert.equal(full.daemons.totalCount, 0);
  assert.equal(full.fleet.total, 0);
  assert.equal(full.frameReceipt.sha256, full.entropy.sha256);
  assert.equal(full.frameReceipt.deterministic, true);
  assert.equal(full.reality.mode, 'browser');

  // Minimal empty inputs fall back safely
  const minimal = buildBrowserOfflineTelemetry({}, {}, {});
  assert.equal(minimal.browser.hardwareConcurrency, 1);
  assert.equal(minimal.browser.deviceMemoryGiB, null);
  assert.equal(minimal.browser.monotonicMs, 0);
  assert.equal(minimal.browser.screenResolution, 'Unavailable');
  assert.equal(minimal.browser.colorDepth, 24);
  assert.equal(minimal.browser.online, true);
  assert.equal(minimal.browser.language, 'en-US');
  assert.equal(minimal.browser.platform, 'Browser Sandbox');
});

// ============================================================================
// 8. Sanitized Exporters (CSV, JSON, Markdown)
// ============================================================================

test('neutralizeCsvCell prevents formula injection, quotes RFC4180 chars, and redacts paths/secrets', () => {
  const synth = makeSyntheticToken(['A', 'K', 'I', 'A', '9988776655443322']);
  assert.equal(neutralizeCsvCell(null), '');
  assert.equal(neutralizeCsvCell('plain'), 'plain');
  assert.equal(neutralizeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(neutralizeCsvCell('+1+2'), "'+1+2");
  assert.equal(neutralizeCsvCell('-5+1'), "'-5+1");
  assert.equal(neutralizeCsvCell('@SUM(A1:A2)'), "'@SUM(A1:A2)");
  assert.equal(neutralizeCsvCell('\tcell'), "'\tcell");
  assert.equal(neutralizeCsvCell('\rcell'), `"'${'\r'}cell"`);
  assert.equal(neutralizeCsvCell('a,b'), '"a,b"');
  assert.equal(neutralizeCsvCell('say "hi"'), '"say ""hi"""');
  assert.equal(neutralizeCsvCell('=HYPERLINK("a","b")'), `"'=HYPERLINK(""a"",""b"")"`);
  assert.equal(neutralizeCsvCell(`${DEMO_HOME}/x`), '~/x');
  assert.equal(neutralizeCsvCell(`key=${synth}`), 'key=[REDACTED_SECRET]');
});

test('exportHudJson, exportHudMarkdown, and exportHudCsv produce sanitized structured outputs', () => {
  const synth = makeSyntheticToken(['s', 'k', '-', 'export0123456789abcd']);
  const liveSnap = buildCyberpunkHudSnapshot({
    timestamp: FIXED_TS,
    host: {
      distro: 'ZothOS',
      kernel: '6.12',
      arch: 'x86_64',
      cpus: 4,
      cpuPct: 25,
      loadavg: [1.0, 0.8, 0.5],
      totalMem: 8192,
      freeMem: 4096,
      disk: { mount: '/', totalGiB: 100, usedGiB: 40, freeGiB: 60 },
      thermalZones: [{ name: 'cpu', type: 'pkg', tempC: 50 }],
      gpu: { name: 'DemoGPU', tempC: 45, memoryUsedMiB: 1024, memoryTotalMiB: 4096 },
      audio: { subsystem: 'PipeWire', device: 'Built-in', detected: true },
    },
    status: {
      kvm: true,
      services: {
        ollama: { up: true, port: 11434, name: `=Ollama ${DEMO_HOME}`, modelsCount: 3 },
      },
    },
    fleet: {
      checkedAt: FIXED_TS,
      ports: [
        { port: 3000, id: 'studio', name: `+Studio,${synth}`, category: 'Core', up: true, latencyMs: 2.5, statusCode: 200 },
      ],
    },
  });

  // JSON export
  const jsonText = exportHudJson(liveSnap);
  assert.equal(jsonText.includes(DEMO_HOME), false);
  assert.equal(jsonText.includes(synth), false);
  const parsed = JSON.parse(jsonText);
  assert.equal(parsed.version, CYBERPUNK_HUD_SCHEMA_VERSION);
  assert.equal(parsed.mode, 'LIVE_HOST_TELEMETRY');
  assert.equal(parsed.frameReceipt.sha256, liveSnap.frameReceipt.sha256);

  // Markdown export (live host)
  const md = exportHudMarkdown(liveSnap);
  assert.ok(md.includes('# Cyberpunk Telemetry HUD Cockpit — Diagnostic Snapshot'));
  assert.ok(md.includes('## Live Host Telemetry'));
  assert.ok(md.includes('## Core Daemons (1/1 ONLINE · KVM UP)'));
  assert.ok(md.includes('## Loopback Fleet Stream (1/1 LIVE'));
  assert.ok(md.includes('| :3000 |'));
  assert.ok(md.includes('Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform'));
  assert.equal(md.includes(DEMO_HOME), false);
  assert.equal(md.includes(synth), false);

  // Markdown export (offline browser fallback)
  const offlineSnap = buildBrowserOfflineTelemetry(
    { hardwareConcurrency: 4, deviceMemory: 8, onLine: true, language: 'en-US', platform: 'Linux' },
    { now: () => 12.5 },
    { width: 1280, height: 720, colorDepth: 24 }
  );
  const offlineMd = exportHudMarkdown(offlineSnap);
  assert.ok(offlineMd.includes('## Browser Offline Telemetry Fallback'));
  assert.ok(offlineMd.includes('Loopback port scan unavailable in browser offline fallback mode.'));

  // CSV export
  const csv = exportHudCsv(liveSnap);
  const lines = csv.split('\n');
  assert.equal(
    lines[0],
    'record_type,id,name,category,status,port,latency_ms,status_code,detail'
  );
  assert.equal(lines.length, 4); // header + summary + 1 daemon + 1 fleet_port
  assert.ok(lines[1].startsWith('summary,cyberpunk-hud,LIVE_HOST_TELEMETRY,telemetry,'));
  assert.ok(lines[2].startsWith("daemon,ollama,'=Ollama ~,Core Daemon,ONLINE,11434,0,200,models=3"));
  assert.ok(lines[3].includes(`"'+Studio,[REDACTED_SECRET]"`));
  assert.equal(csv.includes(DEMO_HOME), false);
  assert.equal(csv.includes(synth), false);

  // Empty-object safety for all three exporters
  assert.doesNotThrow(() => JSON.parse(exportHudJson()));
  assert.ok(exportHudMarkdown().includes('BROWSER_OFFLINE_FALLBACK'));
  assert.ok(exportHudCsv().startsWith('record_type,id,name,category,status,port,latency_ms,status_code,detail\n'));
});

// ============================================================================
// 9. Snapshot Diff & Diff Formatter
// ============================================================================

test('diffHudSnapshots rejects non-live snapshots and computes accurate deltas, verdicts, and port flips', () => {
  const offline = buildBrowserOfflineTelemetry({}, {}, {});
  const bad1 = diffHudSnapshots(offline, offline);
  assert.equal(bad1.isValid, false);
  assert.ok(bad1.error.includes('LIVE_HOST_TELEMETRY'));

  const bad2 = diffHudSnapshots(null, undefined);
  assert.equal(bad2.isValid, false);

  const before = buildCyberpunkHudSnapshot({
    timestamp: FIXED_TS,
    host: {
      cpus: 4,
      cpuPct: 40,
      totalMem: 1000,
      freeMem: 400, // 60% used
      disk: { totalGiB: 100, usedGiB: 50 },
      thermalZones: [{ name: 'z0', tempC: 70 }],
      gpu: { name: 'DemoGPU', tempC: 60 },
    },
    status: {
      services: {
        memory: { up: true, port: 8094 },
        vault: { up: false, port: 8787 },
      },
    },
    fleet: {
      checkedAt: FIXED_TS,
      ports: [
        { port: 3000, up: true, latencyMs: 10 },
        { port: 8094, up: true, latencyMs: 20 },
        { port: 8787, up: false, latencyMs: 0 },
      ],
    },
  });

  const after = buildCyberpunkHudSnapshot({
    timestamp: LATER_TS,
    host: {
      cpus: 4,
      cpuPct: 25, // down -> better
      totalMem: 1000,
      freeMem: 200, // 80% used -> up -> worse
      disk: { totalGiB: 100, usedGiB: 50 }, // flat -> same
      thermalZones: [{ name: 'z0', tempC: 65 }], // down -> better
      gpu: { name: 'DemoGPU', tempC: 68 }, // up -> worse
    },
    status: {
      services: {
        memory: { up: true, port: 8094 },
        vault: { up: true, port: 8787 }, // onlineCount 1 -> 2 -> better
      },
    },
    fleet: {
      checkedAt: LATER_TS,
      ports: [
        { port: 3000, up: true, latencyMs: 5 },
        { port: 8094, up: false, latencyMs: 0 }, // went dark
        { port: 8787, up: true, latencyMs: 12 }, // newly live
        { port: 11434, up: true, latencyMs: 8 }, // newly live
      ],
    },
  });

  const diff = diffHudSnapshots(before, after);
  assert.equal(diff.isValid, true);
  assert.deepEqual(diff.checkedAt, { before: FIXED_TS, after: LATER_TS });
  assert.deepEqual(diff.portsUp, [8787, 11434]);
  assert.deepEqual(diff.portsDown, [8094]);

  const byMetric = new Map(diff.deltas.map((d) => [d.metric, d]));
  assert.equal(diff.deltas.length, 12);
  assert.equal(byMetric.get('cpuPct').delta, -15);
  assert.equal(byMetric.get('cpuPct').verdict, 'better');
  assert.equal(byMetric.get('memUsedPct').delta, 20);
  assert.equal(byMetric.get('memUsedPct').verdict, 'worse');
  assert.equal(byMetric.get('diskUsedPct').delta, 0);
  assert.equal(byMetric.get('diskUsedPct').verdict, 'same');
  assert.equal(byMetric.get('daemonsOnline').delta, 1);
  assert.equal(byMetric.get('daemonsOnline').verdict, 'better');
  assert.equal(byMetric.get('fleetLive').delta, 1);
  assert.equal(byMetric.get('fleetLive').verdict, 'better');
  assert.equal(byMetric.get('entropy').verdict, 'info');

  const totalCounted =
    diff.summary.better + diff.summary.worse + diff.summary.same + diff.summary.info;
  assert.equal(totalCounted, diff.deltas.length);

  // Format valid diff
  const md = formatHudDiff(diff);
  assert.ok(md.includes('# Cyberpunk HUD Snapshot Diff'));
  assert.ok(md.includes(`Baseline: ${FIXED_TS} → Current: ${LATER_TS}`));
  assert.ok(md.includes('| CPU load | 40% | 25% | -15% | BETTER |'));
  assert.ok(md.includes('| Memory used | 60% | 80% | +20% | WORSE |'));
  assert.ok(md.includes('Ports newly live: 8787, 11434'));
  assert.ok(md.includes('Ports gone dark: 8094'));
  assert.ok(md.includes(`Summary: ${diff.summary.better} better · ${diff.summary.worse} worse · ${diff.summary.same} same · ${diff.summary.info} info.`));

  // Format invalid / missing diff
  const invalidMd = formatHudDiff(bad1);
  assert.ok(invalidMd.includes('No comparable baseline pinned'));
  assert.ok(invalidMd.includes('LIVE_HOST_TELEMETRY'));
  assert.ok(formatHudDiff(null).includes('No comparable baseline pinned.'));
});

test('diffHudSnapshots skips GPU temp metric when GPU is absent', () => {
  const snap1 = buildCyberpunkHudSnapshot({ timestamp: FIXED_TS, host: { cpuPct: 10 } });
  const snap2 = buildCyberpunkHudSnapshot({ timestamp: LATER_TS, host: { cpuPct: 20 } });
  const diff = diffHudSnapshots(snap1, snap2);
  assert.equal(diff.isValid, true);
  assert.equal(diff.deltas.some((d) => d.metric === 'gpuTempC'), false);
  assert.equal(diff.deltas.length, 11);
});

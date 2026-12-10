import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  BUS_MONITOR_VERSION,
  ALLOWED_LOOPBACK_HOSTS,
  LOOPBACK_BUS_TARGETS,
  BUS_STATUS_FILTERS,
  BUS_LINK_QUERY_CAP,
  isLoopbackHostString,
  validateLoopbackPort,
  classifyProbeStatus,
  computeLatencyStats,
  normalizeBridgeChannels,
  inspectEnvelopeStructure,
  signHmacSha256Envelope,
  verifyHmacSha256Envelope,
  escapeCsvCell,
  exportBusReportJson,
  exportBusReportCsv,
  exportBusReportMarkdown,
  parseBusDeepLink,
  buildBusDeepLink,
} from '../src/utils/busMonitorEngine.js';

const FIXED_TIMESTAMP = '2026-01-15T12:00:00.000Z';
const FIXED_EPOCH = '1768478400';
const FIXED_NONCE = 'a1b2c3d4e5f60718293a4b5c';
const FIXED_SECRET = Buffer.from(Array.from({ length: 32 }, (_, i) => (i * 13 + 7) & 0xff)).toString('hex');

test('exported constants are frozen and structurally valid', () => {
  assert.equal(BUS_MONITOR_VERSION, '2.4.0');
  assert.equal(Object.isFrozen(ALLOWED_LOOPBACK_HOSTS), true);
  assert.deepEqual(ALLOWED_LOOPBACK_HOSTS, ['127.0.0.1', 'localhost', '[::1]', '::1']);

  assert.equal(Object.isFrozen(BUS_STATUS_FILTERS), true);
  assert.deepEqual(BUS_STATUS_FILTERS, ['ALL', 'ONLINE', 'OFFLINE']);
  assert.equal(BUS_LINK_QUERY_CAP, 200);

  assert.equal(Object.isFrozen(LOOPBACK_BUS_TARGETS), true);
  assert.equal(LOOPBACK_BUS_TARGETS.length, 12);

  const ids = new Set();
  const codes = new Set();
  const ports = new Set();
  for (const target of LOOPBACK_BUS_TARGETS) {
    assert.equal(typeof target.id, 'string');
    assert.ok(target.id.length > 0);
    assert.equal(typeof target.code, 'string');
    assert.equal(target.code.length, 3);
    assert.equal(typeof target.name, 'string');
    assert.equal(Number.isInteger(target.port), true);
    assert.ok(target.port >= 1024 && target.port <= 65535);
    assert.ok(target.probePath.startsWith('/'));
    assert.ok(['HTTP', 'TCP'].includes(target.protocol));
    ids.add(target.id);
    codes.add(target.code);
    ports.add(target.port);
  }
  assert.equal(ids.size, LOOPBACK_BUS_TARGETS.length);
  assert.equal(codes.size, LOOPBACK_BUS_TARGETS.length);
  assert.equal(ports.size, LOOPBACK_BUS_TARGETS.length);
});

test('isLoopbackHostString accepts loopback hosts with optional ports and blocks SSRF inputs', () => {
  for (const valid of [
    '127.0.0.1',
    '127.0.0.1:3000',
    '  127.0.0.1:8094  ',
    'localhost',
    'LOCALHOST:8102',
    '[::1]',
    '[::1]:11434',
  ]) {
    assert.equal(isLoopbackHostString(valid), true, `expected valid loopback host: ${valid}`);
  }

  for (const invalid of [
    '',
    '   ',
    null,
    undefined,
    '::1',
    '0.0.0.0',
    '127.0.0.2',
    '169.254.169.254',
    '192.168.1.10',
    '10.0.0.1:3000',
    'example.com',
    '127.0.0.1.evil.test',
    'http://127.0.0.1:3000',
    '127.0.0.1/api/health',
    '127.0.0.1?x=1',
    '127.0.0.1#frag',
    'user@127.0.0.1',
    '127.0.0.1\\bad',
    '127.0.0.1 extra',
    '127.0.0.1:abc',
  ]) {
    assert.equal(isLoopbackHostString(invalid), false, `expected rejected host: ${String(invalid)}`);
  }
});

test('validateLoopbackPort validates catalog/unprivileged ports and blocks non-loopback hosts', () => {
  const studio = validateLoopbackPort(3000);
  assert.equal(studio.valid, true);
  assert.equal(studio.host, '127.0.0.1');
  assert.equal(studio.port, 3000);
  assert.equal(studio.target?.id, 'zoth-studio');

  const trimmedStr = validateLoopbackPort(' 8094 ', { host: 'LOCALHOST' });
  assert.equal(trimmedStr.valid, true);
  assert.equal(trimmedStr.host, '127.0.0.1');
  assert.equal(trimmedStr.port, 8094);
  assert.equal(trimmedStr.target?.id, 'neuro-memory');

  const minBound = validateLoopbackPort(1024, { host: '[::1]' });
  assert.equal(minBound.valid, true);
  assert.equal(minBound.port, 1024);
  assert.equal(minBound.target, null);

  const maxBound = validateLoopbackPort('65535', { host: '::1' });
  assert.equal(maxBound.valid, true);
  assert.equal(maxBound.port, 65535);
  assert.equal(maxBound.target, null);

  for (const badHost of ['169.254.169.254', '192.168.1.1', 'evil.example', '0.0.0.0', 'http://127.0.0.1']) {
    const res = validateLoopbackPort(3000, { host: badHost });
    assert.equal(res.valid, false);
    assert.match(res.error, /blocked/i);
  }

  const longHost = 'a'.repeat(100);
  const longHostRes = validateLoopbackPort(3000, { host: longHost });
  assert.equal(longHostRes.valid, false);
  assert.ok(longHostRes.error.includes('a'.repeat(64)));
  assert.ok(!longHostRes.error.includes('a'.repeat(65)));

  for (const badPort of [
    null,
    undefined,
    true,
    false,
    '',
    '80',
    '999',
    '1023',
    '65536',
    '100000',
    '+3000',
    '3000.5',
    '3000px',
    'abc',
    0,
    -1,
    80,
    1023,
    65536,
    3000.25,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ]) {
    const res = validateLoopbackPort(badPort);
    assert.equal(res.valid, false, `expected invalid port: ${String(badPort)}`);
    assert.equal(typeof res.error, 'string');
  }
});

test('classifyProbeStatus classifies OFFLINE, ONLINE, and DEGRADED honestly across boundaries', () => {
  assert.equal(classifyProbeStatus(), 'OFFLINE');
  assert.equal(classifyProbeStatus({ ok: false, rttMs: 1 }), 'OFFLINE');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: 0 }), 'ONLINE');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: 249.9 }), 'ONLINE');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: 250 }), 'DEGRADED');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: 800 }), 'DEGRADED');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: 99, degradedMs: 100 }), 'ONLINE');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: 100, degradedMs: 100 }), 'DEGRADED');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: null }), 'ONLINE');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: Number.NaN }), 'ONLINE');
  assert.equal(classifyProbeStatus({ ok: true, rttMs: Number.POSITIVE_INFINITY }), 'ONLINE');
});

test('computeLatencyStats computes exact percentiles and returns null metrics when no valid RTTs exist', () => {
  const empty = computeLatencyStats([]);
  assert.deepEqual(empty, {
    count: 0,
    onlineCount: 0,
    degradedCount: 0,
    offlineCount: 0,
    minMs: null,
    p50Ms: null,
    p95Ms: null,
    maxMs: null,
    avgMs: null,
  });

  assert.deepEqual(computeLatencyStats(null), empty);
  assert.deepEqual(computeLatencyStats('invalid'), empty);

  const allOffline = computeLatencyStats([
    { ok: false, rttMs: 5 },
    { status: 'OFFLINE', rttMs: 10 },
    { status: 'ONLINE', ok: false, rttMs: 3 },
    -5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ]);
  assert.deepEqual(allOffline, {
    count: 6,
    onlineCount: 0,
    degradedCount: 0,
    offlineCount: 6,
    minMs: null,
    p50Ms: null,
    p95Ms: null,
    maxMs: null,
    avgMs: null,
  });

  const onlineWithoutRtt = computeLatencyStats([{ ok: true, rttMs: null }]);
  assert.equal(onlineWithoutRtt.onlineCount, 1);
  assert.equal(onlineWithoutRtt.offlineCount, 0);
  assert.equal(onlineWithoutRtt.minMs, null);
  assert.equal(onlineWithoutRtt.avgMs, null);

  const unsorted = [100.05, 10.14, 50, 30.25, 20.16, 80, 70, 60, 40, 90];
  const snapshotCopy = [...unsorted];
  const numericStats = computeLatencyStats(unsorted);
  assert.deepEqual(unsorted, snapshotCopy);
  assert.deepEqual(numericStats, {
    count: 10,
    onlineCount: 10,
    degradedCount: 0,
    offlineCount: 0,
    minMs: 10.1,
    p50Ms: 50,
    p95Ms: 100.1,
    maxMs: 100.1,
    avgMs: 55.1,
  });

  const mixedObjects = computeLatencyStats([
    { ok: true, rttMs: 12.34 },
    { ok: true, rttMs: 300.56 },
    { status: 'DEGRADED', ok: true, rttMs: 260 },
    { ok: false, rttMs: null },
  ]);
  assert.deepEqual(mixedObjects, {
    count: 4,
    onlineCount: 3,
    degradedCount: 2,
    offlineCount: 1,
    minMs: 12.3,
    p50Ms: 260,
    p95Ms: 300.6,
    maxMs: 300.6,
    avgMs: 191,
  });
});

test('normalizeBridgeChannels produces unique IDs, unique codes, honest mock flags, and safe defaults', () => {
  assert.deepEqual(normalizeBridgeChannels(null), []);
  assert.deepEqual(normalizeBridgeChannels(undefined), []);

  const normalized = normalizeBridgeChannels([
    { id: 'signal', type: 'signal', name: 'Signal Primary', account: '+15550000000', latency_ms: 14.26 },
    { id: 'signal', type: 'signal', name: 'Signal Secondary', endpoint: '127.0.0.1:8102', latencyMs: 22.84, status: 'online' },
    { type: 'webhook', name: 'Ops Webhook', url: 'http://127.0.0.1:9000/hook' },
    { type: 'http', name: 'HTTP Relay', endpoint: 'http://127.0.0.1:9001/relay', latency_ms: 'bad' },
    { name: 'SimpleX Local Relay', ws_url: ['ws', '://smp-test-node:5225'].join('') },
    { name: 'Go', latencyMs: 0 },
    { name: '!!!' },
    null,
  ]);

  assert.equal(normalized.length, 8);

  const ids = normalized.map((c) => c.id);
  const codes = normalized.map((c) => c.code);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(codes).size, codes.length);

  // Signal primary (mock account detected)
  assert.equal(normalized[0].id, 'signal');
  assert.equal(normalized[0].code, 'SGNL');
  assert.equal(normalized[0].isStaticMock, true);
  assert.equal(normalized[0].status, 'CONFIGURED');
  assert.equal(normalized[0].latencyMs, 14.3);
  assert.equal(normalized[0].color, '#38BDF8');

  // Signal secondary (deduplicated ID and code)
  assert.equal(normalized[1].id, 'signal-2');
  assert.equal(normalized[1].code, 'SGN2');
  assert.equal(normalized[1].isStaticMock, false);
  assert.equal(normalized[1].status, 'ONLINE');
  assert.equal(normalized[1].latencyMs, 22.8);

  // Webhook + HTTP both map to HOOK -> disambiguated HOOK vs HOO2
  assert.equal(normalized[2].code, 'HOOK');
  assert.equal(normalized[3].code, 'HOO2');
  assert.equal(normalized[3].latencyMs, null);

  // Name fallback detects SimpleX + smp-test-node mock
  assert.equal(normalized[4].code, 'SMPX');
  assert.equal(normalized[4].isStaticMock, true);
  assert.equal(normalized[4].status, 'CONFIGURED');

  // Short alpha fallback padded to 3 chars, zero latency preserved
  assert.equal(normalized[5].code, 'GOX');
  assert.equal(normalized[5].latencyMs, 0);

  // Symbol-only name fallback + null item safe defaults
  assert.equal(normalized[6].code, 'CH7');
  assert.equal(normalized[7].id, 'channel-7');
  assert.equal(normalized[7].endpoint, '127.0.0.1:8102');
  assert.equal(normalized[7].encryption, 'HKDF-SHA256 / HMAC-SHA256');
  assert.equal(normalized[7].status, 'UNKNOWN');
  assert.equal(normalized[7].latencyMs, null);
});

test('inspectEnvelopeStructure validates all structural checks and edge cases deterministically', () => {
  const validNoSig = inspectEnvelopeStructure({
    payload: { event: 'heartbeat', node: 'zoth-studio' },
    secret: FIXED_SECRET,
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
  });
  assert.equal(validNoSig.valid, true);
  assert.equal(validNoSig.passedCount, 5);
  assert.equal(validNoSig.totalChecks, 5);
  assert.equal(
    validNoSig.canonicalInput,
    `${FIXED_EPOCH}.${FIXED_NONCE}.{"event":"heartbeat","node":"zoth-studio"}`
  );
  assert.match(validNoSig.checks[0].detail, /valid JSON/);

  const validWithSig = inspectEnvelopeStructure({
    payload: 'raw utf8 telemetry message',
    secret: '1234567890123456',
    nonce: '0123456789abcdef',
    timestamp: 1700000001,
    signatureHex: 'A'.repeat(64),
    algorithm: 'HMAC-SHA256',
  });
  assert.equal(validWithSig.valid, true);
  assert.equal(validWithSig.passedCount, 6);
  assert.equal(validWithSig.totalChecks, 6);
  assert.match(validWithSig.checks[0].detail, /raw UTF-8 text/);

  const invalidAll = inspectEnvelopeStructure({
    payload: '   ',
    secret: 'short',
    nonce: 'not-hex-nonce!!!',
    timestamp: '1700000000',
    signatureHex: 'deadbeef',
    algorithm: 'NONE',
  });
  assert.equal(invalidAll.valid, false);
  assert.equal(invalidAll.passedCount, 0);
  assert.equal(invalidAll.totalChecks, 6);
  assert.deepEqual(
    invalidAll.checks.map((c) => [c.id, c.pass]),
    [
      ['payload-present', false],
      ['secret-strength', false],
      ['nonce-hex', false],
      ['timestamp-epoch', false],
      ['algorithm-honesty', false],
      ['signature-format', false],
    ]
  );

  const oversized = inspectEnvelopeStructure({
    payload: 'x'.repeat(65537),
    secret: FIXED_SECRET,
    nonce: 'f'.repeat(64),
    timestamp: FIXED_EPOCH,
  });
  assert.equal(oversized.valid, false);
  assert.equal(oversized.checks.find((c) => c.id === 'payload-present')?.pass, false);
  assert.equal(oversized.checks.find((c) => c.id === 'nonce-hex')?.pass, true);
});

test('signHmacSha256Envelope and verifyHmacSha256Envelope match RFC HMAC-SHA256 and detect tampering', async () => {
  const payload = { op: 'ping', port: 8102 };
  const signed = await signHmacSha256Envelope({
    payload,
    secret: FIXED_SECRET,
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
  });

  const expectedCanonical = `${FIXED_EPOCH}.${FIXED_NONCE}.${JSON.stringify(payload)}`;
  const expectedSig = createHmac('sha256', Buffer.from(FIXED_SECRET, 'utf8')).update(expectedCanonical).digest('hex');

  assert.equal(signed.schemaVersion, BUS_MONITOR_VERSION);
  assert.equal(signed.algorithm, 'HKDF-SHA256 / HMAC-SHA256');
  assert.equal(signed.canonicalInput, expectedCanonical);
  assert.equal(signed.signatureHex, expectedSig);
  assert.match(signed.signatureHex, /^[0-9a-f]{64}$/);

  const okExact = await verifyHmacSha256Envelope({
    payload,
    secret: FIXED_SECRET,
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
    signatureHex: signed.signatureHex,
  });
  assert.equal(okExact.verified, true);
  assert.equal(okExact.expectedSignatureHex, expectedSig);

  const okUpper = await verifyHmacSha256Envelope({
    payload,
    secret: FIXED_SECRET,
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
    signatureHex: signed.signatureHex.toUpperCase(),
  });
  assert.equal(okUpper.verified, true);
  assert.equal(okUpper.providedSignatureHex, expectedSig);

  const tamperedPayload = await verifyHmacSha256Envelope({
    payload: { op: 'ping', port: 8103 },
    secret: FIXED_SECRET,
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
    signatureHex: signed.signatureHex,
  });
  assert.equal(tamperedPayload.verified, false);
  assert.match(tamperedPayload.reason, /mismatch/i);

  const tamperedNonce = await verifyHmacSha256Envelope({
    payload,
    secret: FIXED_SECRET,
    nonce: '000000000000000000000000',
    timestamp: FIXED_EPOCH,
    signatureHex: signed.signatureHex,
  });
  assert.equal(tamperedNonce.verified, false);

  const flippedChar = signed.signatureHex[0] === '0' ? '1' : '0';
  const tamperedSig = await verifyHmacSha256Envelope({
    payload,
    secret: FIXED_SECRET,
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
    signatureHex: flippedChar + signed.signatureHex.slice(1),
  });
  assert.equal(tamperedSig.verified, false);

  const wrongLen = await verifyHmacSha256Envelope({
    payload,
    secret: FIXED_SECRET,
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
    signatureHex: signed.signatureHex.slice(0, 62),
  });
  assert.equal(wrongLen.verified, false);

  const missingSecret = await verifyHmacSha256Envelope({
    payload,
    secret: '',
    nonce: FIXED_NONCE,
    timestamp: FIXED_EPOCH,
    signatureHex: signed.signatureHex,
  });
  assert.equal(missingSecret.verified, false);
  assert.match(missingSecret.reason, /required/i);

  const defaultNonceSigned = await signHmacSha256Envelope({
    payload: 'hello',
    secret: FIXED_SECRET,
    timestamp: FIXED_EPOCH,
  });
  assert.equal(defaultNonceSigned.nonce, '00112233445566778899aabb');
  assert.equal(defaultNonceSigned.canonicalInput, `${FIXED_EPOCH}.00112233445566778899aabb.hello`);
});

test('escapeCsvCell neutralizes spreadsheet formula injection and applies RFC-4180 quoting', () => {
  assert.equal(escapeCsvCell(null), '');
  assert.equal(escapeCsvCell(undefined), '');
  assert.equal(escapeCsvCell(42), '42');
  assert.equal(escapeCsvCell('Zoth Studio'), 'Zoth Studio');

  assert.equal(escapeCsvCell('=1+1'), "'=1+1");
  assert.equal(escapeCsvCell('+SUM(A1:A2)'), "'+SUM(A1:A2)");
  assert.equal(escapeCsvCell('-10'), "'-10");
  assert.equal(escapeCsvCell('@cmd'), "'@cmd");
  assert.equal(escapeCsvCell('\tpayload'), "'\tpayload");
  assert.equal(escapeCsvCell('\rpayload'), `"'` + '\rpayload"');

  assert.equal(escapeCsvCell('a,b'), '"a,b"');
  assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
  assert.equal(escapeCsvCell('line1\nline2'), '"line1\nline2"');
  assert.equal(escapeCsvCell('=HYPERLINK("http://x","y")'), `"'=HYPERLINK(""http://x"",""y"")"`);
});

test('exportBusReportJson, exportBusReportCsv, and exportBusReportMarkdown format reports deterministically', () => {
  const snapshot = {
    timestamp: FIXED_TIMESTAMP,
    bridge: { online: true, channels: 2 },
    unixSockets: ['/tmp/zoth-bus.sock'],
    nodes: [
      {
        id: 'zoth-studio',
        code: 'STD',
        name: 'Zoth | Studio, "Main"',
        port: 3000,
        protocol: 'HTTP',
        category: 'Hub',
        ok: true,
        httpStatus: 200,
        rttMs: 12.34,
      },
      {
        id: 'evil-node',
        code: '',
        name: '=CMD()|bad',
        port: 8094,
        ok: false,
        httpStatus: null,
        rttMs: null,
      },
    ],
  };

  const jsonStr = exportBusReportJson(snapshot);
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.schemaVersion, BUS_MONITOR_VERSION);
  assert.equal(parsed.tool, 'bus-monitor');
  assert.equal(parsed.generatedAt, FIXED_TIMESTAMP);
  assert.equal(parsed.summary.count, 2);
  assert.equal(parsed.summary.onlineCount, 1);
  assert.equal(parsed.summary.offlineCount, 1);
  assert.equal(parsed.summary.minMs, 12.3);
  assert.equal(parsed.nodes[0].host, '127.0.0.1');
  assert.equal(parsed.nodes[0].status, 'ONLINE');
  assert.equal(parsed.nodes[0].rttMs, 12.3);
  assert.equal(parsed.nodes[1].status, 'OFFLINE');
  assert.equal(parsed.nodes[1].protocol, 'HTTP');
  assert.equal(parsed.nodes[1].category, 'Loopback');
  assert.equal(parsed.nodes[1].rttMs, null);
  assert.deepEqual(parsed.bridge, { online: true, channels: 2 });
  assert.deepEqual(parsed.unixSockets, ['/tmp/zoth-bus.sock']);

  const csv = exportBusReportCsv(snapshot);
  const csvLines = csv.split('\n');
  assert.equal(csvLines.length, 3);
  assert.equal(csvLines[0], 'id,code,name,host,port,protocol,category,status,httpStatus,rttMs');
  assert.equal(
    csvLines[1],
    'zoth-studio,STD,"Zoth | Studio, ""Main""",127.0.0.1,3000,HTTP,Hub,ONLINE,200,12.3'
  );
  assert.equal(
    csvLines[2],
    "evil-node,,'=CMD()|bad,127.0.0.1,8094,HTTP,Loopback,OFFLINE,,"
  );
  assert.equal(exportBusReportCsv({}), 'id,code,name,host,port,protocol,category,status,httpStatus,rttMs');

  const md = exportBusReportMarkdown(snapshot);
  assert.ok(md.endsWith('\n'));
  assert.ok(md.includes(`(v${BUS_MONITOR_VERSION})`));
  assert.ok(md.includes(`\`${FIXED_TIMESTAMP}\``));
  assert.ok(md.includes('`1/2` online (`1` offline)'));
  assert.ok(md.includes('p50 `12.3 ms`'));
  assert.ok(md.includes('Unix Sockets Detected:** `1`'));
  assert.ok(md.includes('| `STD` | Zoth \\| Studio, "Main" | `127.0.0.1:3000` | **ONLINE** | 200 | 12.3 |'));
  assert.ok(md.includes('| `SVC` | =CMD()\\|bad | `127.0.0.1:8094` | **OFFLINE** | — | — |'));

  const emptyMd = exportBusReportMarkdown({ timestamp: FIXED_TIMESTAMP, nodes: [] });
  assert.ok(emptyMd.includes('p50 `N/A ms`'));
});

test('parseBusDeepLink and buildBusDeepLink enforce filter allowlist, query cap, and loopback port rules', () => {
  assert.deepEqual(parseBusDeepLink(''), { filter: 'ALL', q: '', port: null });
  assert.deepEqual(parseBusDeepLink(null), { filter: 'ALL', q: '', port: null });

  const parsed = parseBusDeepLink('?filter=online&q=ollama&port=11434');
  assert.deepEqual(parsed, { filter: 'ONLINE', q: 'ollama', port: '11434' });

  const longQuery = 'z'.repeat(300);
  const sanitized = parseBusDeepLink(`?filter=bogus&q=${longQuery}&port=80`);
  assert.equal(sanitized.filter, 'ALL');
  assert.equal(sanitized.q.length, BUS_LINK_QUERY_CAP);
  assert.equal(sanitized.port, null);

  const builtClean = buildBusDeepLink('https://zoth.nullai.tech', '/tools/bus-monitor', {
    filter: 'ALL',
    q: '',
    port: '80',
  });
  assert.equal(builtClean, 'https://zoth.nullai.tech/tools/bus-monitor');

  const builtFull = buildBusDeepLink('https://zoth.nullai.tech', '/tools/bus-monitor', {
    filter: 'offline',
    q: 'x'.repeat(250),
    port: 8094,
  });
  const url = new URL(builtFull);
  assert.equal(url.origin, 'https://zoth.nullai.tech');
  assert.equal(url.pathname, '/tools/bus-monitor');

  const roundTrip = parseBusDeepLink(url.search);
  assert.deepEqual(roundTrip, {
    filter: 'OFFLINE',
    q: 'x'.repeat(BUS_LINK_QUERY_CAP),
    port: '8094',
  });
});

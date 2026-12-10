import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  MISSION_CONTROL_SCHEMA_VERSION,
  MISSION_PRESETS,
  MISSION_TAB_COUNT,
  MISSION_STATUS_FILTERS,
  MISSION_QUERY_CAP,
  redactMissionControlText,
  redactMissionControlPayload,
  sanitizeCsvCell,
  sha256Hex,
  computeLatencyPercentiles,
  evaluatePbftQuorum,
  normalizeFleetSnapshot,
  normalizeCoreDaemons,
  buildIncidentTriage,
  buildMissionControlSnapshot,
  buildOfflineMissionControlSnapshot,
  planMissionDag,
  formatMissionControlExports,
  parseMissionDeepLink,
  buildMissionDeepLink,
} from '../src/utils/missionControlEngine.js';

// Assemble synthetic test fixtures dynamically so static secret scanners stay clean.
function makeSyntheticToken(prefixParts, bodyChar, bodyLen) {
  return [...prefixParts, bodyChar.repeat(bodyLen)].join('');
}

function makeSyntheticAuthHeader() {
  const scheme = ['Bear', 'er'].join('');
  const body = ['demo', 'tok', '01', 'alpha', 'beta'].join('_');
  return `${scheme} ${body}`;
}

function makeSyntheticPemBlock() {
  const head = ['-----BEG', 'IN ', 'TEST ', 'PRI', 'VATE ', 'KEY-----'].join('');
  const body = ['MII', 'DEMO', 'PAYLOAD', '0001'].join('');
  const tail = ['-----END ', 'TEST ', 'PRI', 'VATE ', 'KEY-----'].join('');
  return `${head}\n${body}\n${tail}`;
}

test('schema constants and frozen presets are well-formed', () => {
  assert.equal(MISSION_CONTROL_SCHEMA_VERSION, '2.5.1');
  assert.equal(Object.isFrozen(MISSION_PRESETS), true);
  assert.equal(MISSION_PRESETS.length, 4);
  assert.equal(MISSION_TAB_COUNT, 4);
  assert.equal(Object.isFrozen(MISSION_STATUS_FILTERS), true);
  assert.deepEqual(MISSION_STATUS_FILTERS, ['all', 'live', 'dark', 'core']);
  assert.equal(MISSION_QUERY_CAP, 200);

  const ids = new Set(MISSION_PRESETS.map((p) => p.id));
  assert.equal(ids.size, MISSION_PRESETS.length);
  for (const preset of MISSION_PRESETS) {
    assert.ok(preset.name.length > 0);
    assert.ok(Array.isArray(preset.stages) && preset.stages.length >= 4);
    assert.ok(preset.pbft && preset.pbft.n >= 3 * preset.pbft.f + 1);
  }
});

test('redactMissionControlText scrubs home paths, PEM blocks, auth headers, and key-value secrets', () => {
  assert.equal(redactMissionControlText(null), '');
  assert.equal(redactMissionControlText(undefined), '');
  assert.equal(redactMissionControlText(12345), '12345');

  // Home directory paths
  assert.equal(
    redactMissionControlText('Log at /home/demo/project/run.log and root /home/demo'),
    'Log at ~/project/run.log and root ~'
  );
  assert.equal(
    redactMissionControlText('Mac path /Users/demo/workspace/app.js'),
    'Mac path ~/workspace/app.js'
  );

  // PEM block
  assert.equal(
    redactMissionControlText(`before ${makeSyntheticPemBlock()} after`),
    'before [REDACTED_PRIVATE_KEY] after'
  );

  // Authorization header
  const authScheme = ['Bear', 'er'].join('');
  assert.equal(
    redactMissionControlText(`Header: ${makeSyntheticAuthHeader()}`),
    `Header: ${authScheme} [REDACTED_TOKEN]`
  );

  // Prefix-shaped synthetic credentials
  const prefixedFixtures = [
    makeSyntheticToken(['gh', 'p', '_'], 'a', 20),
    makeSyntheticToken(['git', 'hub', '_', 'pat', '_'], 'b', 22),
    makeSyntheticToken(['s', 'k', '-'], 'c', 20),
    makeSyntheticToken(['xa', 'i', '-'], 'd', 20),
    makeSyntheticToken(['AK', 'IA'], '0', 16),
  ];
  for (const synthetic of prefixedFixtures) {
    assert.equal(redactMissionControlText(`val=${synthetic}`), 'val=[REDACTED_SECRET]');
  }

  // Key=value and key:value credentials (8+ chars redacted, short values preserved)
  const kvVal = ['demo', 'secret', '99'].join('_');
  const kvInput = [['api', '_key'].join(''), '=', kvVal, ' ', ['pass', 'word'].join(''), ': ', kvVal].join('');
  const kvOut = redactMissionControlText(kvInput);
  assert.equal(kvOut.includes(kvVal), false);
  assert.ok(kvOut.includes('[REDACTED]'));
  assert.equal(redactMissionControlText('status=ok mode=live'), 'status=ok mode=live');
});

test('redactMissionControlPayload recursively redacts sensitive keys, strings, arrays, and enforces max depth', () => {
  const synthSecret = ['demo', 'tok', '01', 'val'].join('_');
  const secretKey = ['api', '_', 'key'].join('');
  const pwKey = ['pass', 'word'].join('');
  const payload = {
    path: '/home/demo/config/app.json',
    [secretKey]: synthSecret,
    [pwKey]: 'short',
    token: 42, // non-string value under sensitive key should pass through
    nested: {
      authorization: makeSyntheticAuthHeader(),
      list: ['/Users/demo/notes.md', true, null, 7],
    },
  };

  const out = redactMissionControlPayload(payload);
  assert.equal(out.path, '~/config/app.json');
  assert.equal(out[secretKey], '[REDACTED]');
  assert.equal(out[pwKey], '[REDACTED]');
  assert.equal(out.token, 42);
  assert.equal(out.nested.authorization, '[REDACTED]');
  assert.deepEqual(out.nested.list, ['~/notes.md', true, null, 7]);

  // Depth limit (> 16 returns null)
  let deep = { leaf: 'ok' };
  for (let i = 0; i < 20; i++) {
    deep = { child: deep };
  }
  const truncated = redactMissionControlPayload(deep);
  let cursor = truncated;
  let levels = 0;
  while (cursor && typeof cursor === 'object') {
    cursor = cursor.child;
    levels += 1;
  }
  assert.equal(cursor, null);
  assert.equal(levels, 17);
});

test('sanitizeCsvCell neutralizes spreadsheet formula prefixes, escapes quotes, and redacts paths', () => {
  assert.equal(sanitizeCsvCell(null), '""');
  assert.equal(sanitizeCsvCell(undefined), '""');
  assert.equal(sanitizeCsvCell('plain text'), '"plain text"');
  assert.equal(sanitizeCsvCell('say "hello"'), '"say ""hello"""');
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell('+1+2'), `"'+1+2"`);
  assert.equal(sanitizeCsvCell('-cmd'), `"'-cmd"`);
  assert.equal(sanitizeCsvCell('@host'), `"'@host"`);
  assert.equal(sanitizeCsvCell('\tindented'), `"'\tindented"`);
  assert.equal(sanitizeCsvCell('\rcarriage'), `"'\rcarriage"`);
  assert.equal(sanitizeCsvCell('/home/demo/file.csv'), '"~/file.csv"');
});

test('sha256Hex matches FIPS 180-4 vectors and node:crypto for ASCII, multi-byte UTF-8, and empty inputs', () => {
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
  assert.equal(sha256Hex(null), sha256Hex(''));
  assert.equal(sha256Hex(undefined), sha256Hex(''));
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  assert.equal(
    sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'
  );

  // Multi-byte UTF-8: 2-byte (é), 3-byte (中), 4-byte surrogate pair (🚀), and >64 byte payload
  const utf8Samples = [
    'café · 中文 · 🚀',
    'a'.repeat(55),
    'a'.repeat(56),
    'a'.repeat(64),
    'zoth-mission-control-'.repeat(12),
  ];
  for (const sample of utf8Samples) {
    const expected = crypto.createHash('sha256').update(sample, 'utf8').digest('hex');
    assert.equal(sha256Hex(sample), expected);
    assert.match(sha256Hex(sample), /^[0-9a-f]{64}$/);
  }
});

test('computeLatencyPercentiles handles empty, invalid, single, zero, and unsorted arrays', () => {
  const zeroResult = { count: 0, min: 0, p50: 0, p95: 0, max: 0, avg: 0 };
  assert.deepEqual(computeLatencyPercentiles(null), zeroResult);
  assert.deepEqual(computeLatencyPercentiles([]), zeroResult);
  assert.deepEqual(computeLatencyPercentiles([-5, NaN, Infinity, 'bad', undefined]), zeroResult);

  assert.deepEqual(computeLatencyPercentiles([42.126]), {
    count: 1,
    min: 42.13,
    p50: 42.13,
    p95: 42.13,
    max: 42.13,
    avg: 42.13,
  });

  assert.deepEqual(computeLatencyPercentiles([0, 0]), {
    count: 2,
    min: 0,
    p50: 0,
    p95: 0,
    max: 0,
    avg: 0,
  });

  const stats = computeLatencyPercentiles([100, -10, 10, '20', NaN, 30, 40, 50, 60, 70, 80, 90]);
  assert.deepEqual(stats, {
    count: 10,
    min: 10,
    p50: 50,
    p95: 100,
    max: 100,
    avg: 55,
  });
});

test('evaluatePbftQuorum validates safety, liveness, explicit zero live nodes, and bounds clamping', () => {
  const nominal = evaluatePbftQuorum();
  assert.equal(nominal.n, 7);
  assert.equal(nominal.f, 2);
  assert.equal(nominal.fMax, 2);
  assert.equal(nominal.minNodesForF, 7);
  assert.equal(nominal.quorumRequired, 5);
  assert.equal(nominal.quorumSafe, true);
  assert.equal(nominal.margin, 0);
  assert.equal(nominal.liveNodes, 7);
  assert.equal(nominal.liveMeetsQuorum, true);
  assert.ok(nominal.safetyFormula.includes('>='));
  assert.ok(nominal.livenessNote.includes('Quorum reachable'));

  const unsafe = evaluatePbftQuorum(6, 2, 6);
  assert.equal(unsafe.quorumSafe, false);
  assert.equal(unsafe.margin, -1);
  assert.equal(unsafe.liveMeetsQuorum, false);
  assert.ok(unsafe.safetyFormula.includes('<'));
  assert.ok(unsafe.livenessNote.includes('Safety violated'));

  const degraded = evaluatePbftQuorum(7, 2, 4);
  assert.equal(degraded.quorumSafe, true);
  assert.equal(degraded.liveNodes, 4);
  assert.equal(degraded.liveMeetsQuorum, false);
  assert.ok(degraded.livenessNote.includes('Liveness degraded'));

  const zeroLive = evaluatePbftQuorum(4, 1, 0);
  assert.equal(zeroLive.quorumSafe, true);
  assert.equal(zeroLive.liveNodes, 0);
  assert.equal(zeroLive.liveMeetsQuorum, false);

  const clamped = evaluatePbftQuorum(5000, 999, 9999);
  assert.equal(clamped.n, 1000);
  assert.equal(clamped.f, 333);
  assert.equal(clamped.minNodesForF, 1000);
  assert.equal(clamped.quorumSafe, true);
  assert.equal(clamped.liveNodes, 1000);

  const lowClamp = evaluatePbftQuorum(0, -4, -10);
  assert.equal(lowClamp.n, 1);
  assert.equal(lowClamp.f, 0);
  assert.equal(lowClamp.liveNodes, 0);
  assert.equal(lowClamp.quorumSafe, true);
  assert.equal(lowClamp.liveMeetsQuorum, false);
});

test('normalizeFleetSnapshot supports fleet/services/ports shapes, sorts ports, redacts paths, and computes categories', () => {
  const empty = normalizeFleetSnapshot(null);
  assert.equal(empty.total, 0);
  assert.equal(empty.live, 0);
  assert.equal(empty.dark, 0);
  assert.equal(empty.availabilityPct, 0);
  assert.deepEqual(empty.categories, []);

  const snap = normalizeFleetSnapshot({
    services: [
      { port: 8102.9, id: 'bridge', name: 'Bridge /home/demo/bin', category: 'Core IPC', isCore: true, up: true, latency: 12.346, pid: 4100 },
      { port: 3000, id: 'studio', name: 'Studio', category: 'Hub', isCore: true, up: true, latencyMs: 5, statusCode: 200 },
      { port: 8094, id: 'mem', name: 'Memory', category: 'Core IPC', isCore: true, up: false, latencyMs: 999, pid: -2 },
      { port: 'invalid', id: 'skip-me' },
      null,
    ],
  });

  assert.equal(snap.total, 3);
  assert.equal(snap.live, 2);
  assert.equal(snap.dark, 1);
  assert.equal(snap.availabilityPct, 66.7);
  assert.deepEqual(snap.ports.map((p) => p.port), [3000, 8094, 8102]);
  assert.equal(snap.ports[2].name, 'Bridge ~/bin');
  assert.equal(snap.ports[2].latencyMs, 12.35);
  assert.equal(snap.ports[2].pid, 4100);
  assert.equal(snap.ports[1].pid, null);
  assert.equal(snap.ports[1].status, 'dark');
  // Latency percentiles only consider live ports (5 and 12.35), excluding dark port 999
  assert.equal(snap.latency.count, 2);
  assert.equal(snap.latency.max, 12.35);

  assert.deepEqual(snap.categories, [
    { category: 'Core IPC', total: 2, live: 1, dark: 1 },
    { category: 'Hub', total: 1, live: 1, dark: 0 },
  ]);

  // Also verify .ports input alias
  const fromPorts = normalizeFleetSnapshot({ ports: [{ port: 9000, up: true }] });
  assert.equal(fromPorts.total, 1);
  assert.equal(fromPorts.ports[0].id, 'port-9000');
  assert.equal(fromPorts.ports[0].name, 'Service :9000');
});

test('normalizeCoreDaemons sorts online first, handles malformed entries, and redacts details', () => {
  assert.deepEqual(normalizeCoreDaemons(null), {
    kvm: false,
    total: 0,
    live: 0,
    dark: 0,
    daemons: [],
  });

  const synthTok = ['demo', 'tok', '99', 'secret'].join('_');
  const norm = normalizeCoreDaemons({
    kvm: true,
    services: {
      zebra: { name: 'Zebra', port: 9100, up: true, detail: { token: synthTok, path: '/home/demo/z' } },
      alpha: { name: 'Alpha', port: 'bad', up: false },
      beta: { name: 'Beta', port: 8094, up: true },
    },
  });

  assert.equal(norm.kvm, true);
  assert.equal(norm.total, 3);
  assert.equal(norm.live, 2);
  assert.equal(norm.dark, 1);
  assert.deepEqual(norm.daemons.map((d) => d.id), ['beta', 'zebra', 'alpha']);
  assert.equal(norm.daemons[1].detail.token, '[REDACTED]');
  assert.equal(norm.daemons[1].detail.path, '~/z');
  assert.equal(norm.daemons[2].port, null);
  assert.equal(norm.daemons[2].status, 'offline');
});

test('buildIncidentTriage prioritizes severities, deduplicates, caps slow ports, and handles offline fallback', () => {
  const offline = buildIncidentTriage({
    fleet: null,
    daemons: null,
    hermes: null,
    konsoleRelay: null,
    mode: 'BROWSER_OFFLINE_FALLBACK',
  });
  assert.equal(offline.length, 1);
  assert.equal(offline[0].id, 'mc-offline-fallback');
  assert.equal(offline[0].severity, 'info');

  const slowFleet = normalizeFleetSnapshot({
    fleet: [
      { port: 4001, name: 'S1', up: true, latencyMs: 950 },
      { port: 4002, name: 'S2', up: true, latencyMs: 850 },
      { port: 4003, name: 'S3', up: true, latencyMs: 500 },
      { port: 4004, name: 'S4', up: true, latencyMs: 400 },
      { port: 4005, name: 'S5', up: true, latencyMs: 300 },
      { port: 4006, name: 'S6', up: true, latencyMs: 260 }, // 6th slowest -> capped out
      { port: 4007, name: 'S7', up: false, latencyMs: 1200 }, // dark -> ignored
    ],
  });
  const daemons = normalizeCoreDaemons({
    services: {
      memory: { name: 'Neuro-Memory', port: 8094, up: false },
      bridge: { name: 'Bridge', port: 8102, up: false },
      ollama: { name: 'Ollama', port: 11434, up: false }, // non-priority -> no incident
    },
  });

  const incidents = buildIncidentTriage({
    fleet: slowFleet,
    daemons,
    hermes: {
      liveApiReachable: true,
      active: false,
      unit: 'hermes-gateway.service',
      maintenanceRunbookPath: '/home/demo/runbooks/hermes.md',
      warnings: [
        { code: 'ram-cap', severity: 'warning', title: 'RAM near ceiling', detail: 'Check /home/demo/logs' },
        { code: 'ram-cap', severity: 'warning', title: 'Duplicate advisory should be deduped' },
      ],
      webchat: {
        advisories: [{ code: 'bind-check', severity: 'info', title: 'Tailnet check', detail: 'ok' }],
      },
    },
    konsoleRelay: {
      active: false,
      unit: 'konsole-relay.service',
      posture: { tokenHardened: false },
    },
    mode: 'LIVE_LOOPBACK',
  });

  // Verify deterministic severity ordering: critical -> warning -> info
  const sevRank = { critical: 0, warning: 1, info: 2 };
  for (let i = 1; i < incidents.length; i++) {
    const prev = incidents[i - 1];
    const curr = incidents[i];
    assert.ok(
      sevRank[prev.severity] < sevRank[curr.severity] ||
      (sevRank[prev.severity] === sevRank[curr.severity] && prev.id.localeCompare(curr.id) <= 0)
    );
  }

  const ids = incidents.map((i) => i.id);
  assert.ok(ids.includes('daemon-down-memory'));
  assert.ok(ids.includes('hermes-gateway-inactive'));
  assert.ok(ids.includes('daemon-down-bridge'));
  assert.equal(ids.includes('daemon-down-ollama'), false);
  assert.ok(ids.includes('konsole-relay-inactive'));
  assert.ok(ids.includes('konsole-relay-token-mode'));
  assert.equal(ids.filter((id) => id === 'hermes-ram-cap').length, 1);

  // Slow port cap = 5 (4001..4005 present, 4006 excluded, dark 4007 excluded)
  const slowIds = ids.filter((id) => id.startsWith('slow-port-'));
  assert.equal(slowIds.length, 5);
  assert.equal(slowIds.includes('slow-port-4006'), false);
  assert.equal(slowIds.includes('slow-port-4007'), false);
  assert.equal(incidents.find((i) => i.id === 'slow-port-4001').severity, 'warning');
  assert.equal(incidents.find((i) => i.id === 'slow-port-4005').severity, 'info');

  // Redaction on warning remediation/detail
  const ramInc = incidents.find((i) => i.id === 'hermes-ram-cap');
  assert.equal(ramInc.detail, 'Check ~/logs');
  assert.ok(ramInc.remediation.includes('~/runbooks/hermes.md'));
});

test('buildMissionControlSnapshot and buildOfflineMissionControlSnapshot produce deterministic redacted receipts', () => {
  const off1 = buildOfflineMissionControlSnapshot();
  const off2 = buildOfflineMissionControlSnapshot('2026-01-01T00:00:00.000Z');
  assert.equal(off1.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(off1.liveApiReachable, false);
  assert.equal(off1.readOnly, true);
  assert.equal(off1.checkedAt, '1970-01-01T00:00:00.000Z');
  assert.equal(off1.summary.healthState, 'offline-fallback');
  assert.equal(off1.fleet.total, 9);
  assert.equal(off1.daemons.total, 6);
  assert.equal(off1.receiptSha256, off2.receiptSha256);
  assert.match(off1.receiptSha256, /^[0-9a-f]{64}$/);

  const synthSecret = ['demo', 'secret', 'key', '01'].join('_');
  const liveNominal = buildMissionControlSnapshot({
    fleet: {
      fleet: [
        { port: 3000, id: 'studio', name: 'Studio', isCore: true, up: true, latencyMs: 8 },
        { port: 8094, id: 'memory', name: 'Memory', isCore: true, up: true, latencyMs: 14 },
        { port: 8102, id: 'bridge', name: 'Bridge', isCore: true, up: true, latencyMs: 11 },
        { port: 8797, id: 'relay', name: 'Relay', isCore: true, up: true, latencyMs: 9 },
      ],
    },
    status: {
      kvm: true,
      services: {
        memory: { name: 'Memory', port: 8094, up: true },
        bridge: { name: 'Bridge', port: 8102, up: true },
      },
    },
    hermes: {
      liveApiReachable: true,
      active: true,
      systemd: { pid: 1234 },
      secret: synthSecret,
      webchat: { active: true, systemd: { pid: 1235 }, advisories: [] },
    },
    konsoleRelay: {
      active: true,
      systemd: { pid: 1236 },
      posture: { tokenHardened: true },
    },
    checkedAt: '2026-05-01T12:00:00.000Z',
    mode: 'LIVE_LOOPBACK',
  });

  assert.equal(liveNominal.summary.healthState, 'nominal');
  assert.equal(liveNominal.summary.hermesGatewayPid, 1234);
  assert.equal(liveNominal.summary.hermesWebchatPid, 1235);
  assert.equal(liveNominal.summary.konsoleRelayPid, 1236);
  assert.equal(liveNominal.pbft.n, 4);
  assert.equal(liveNominal.pbft.f, 1);
  assert.equal(liveNominal.pbft.liveMeetsQuorum, true);
  assert.equal(liveNominal.hermes.secret, '[REDACTED]');
  assert.equal(liveNominal.triage.length, 0);
});

test('planMissionDag schedules presets, computes diamond critical path, detects cycles, and validates edge cases', () => {
  // All built-in presets must plan deterministically
  const liveFleet = [
    { port: 3000, up: true, latencyMs: 5 },
    { port: 8094, up: true, latencyMs: 12 },
    { port: 8102, up: true, latencyMs: 8 },
    { port: 8141, up: true, latencyMs: 15 },
    { port: 8178, up: true, latencyMs: 20 },
    { port: 8797, up: true, latencyMs: 6 },
    { port: 11434, up: true, latencyMs: 25 },
    { port: 18000, up: true, latencyMs: 11 },
  ];
  for (const preset of MISSION_PRESETS) {
    const planA = planMissionDag(preset, { fleetPorts: liveFleet, mode: 'LIVE_LOOPBACK' });
    const planB = planMissionDag(preset, { fleetPorts: liveFleet, mode: 'LIVE_LOOPBACK' });
    assert.equal(planA.ok, true);
    assert.equal(planA.hasCycle, false);
    assert.equal(planA.readinessScore, 100);
    assert.equal(planA.blockingStages.length, 0);
    assert.equal(planA.receiptSha256, planB.receiptSha256);
    assert.match(planA.receiptSha256, /^[0-9a-f]{64}$/);
  }

  // Diamond DAG critical path & parallel speedup
  const diamond = planMissionDag({
    id: 'diamond-demo',
    name: 'Diamond Path /home/demo/spec',
    pbft: { n: 4, f: 1 },
    stages: [
      { id: 'start', name: 'Start', estimatedMs: 100, port: 3000, dependsOn: [] },
      { id: 'slow-branch', name: 'Slow', estimatedMs: 300, port: 8094, dependsOn: ['start'] },
      { id: 'fast-branch', name: 'Fast', estimatedMs: 100, port: 9999, dependsOn: ['start', 'start'], critical: false },
      { id: 'finish', name: 'Finish', estimatedMs: 50, port: null, dependsOn: ['slow-branch', 'fast-branch'] },
    ],
  }, {
    fleetPorts: [{ port: 3000, up: true, latencyMs: 4 }, { port: 8094, up: false, latencyMs: 0 }],
    mode: 'LIVE_LOOPBACK',
  });

  assert.equal(diamond.ok, true);
  assert.equal(diamond.name, 'Diamond Path ~/spec');
  assert.equal(diamond.waveCount, 3);
  assert.deepEqual(diamond.waves.map((w) => w.stageIds), [
    ['start'],
    ['fast-branch', 'slow-branch'],
    ['finish'],
  ]);
  assert.deepEqual(diamond.criticalPathStageIds, ['start', 'slow-branch', 'finish']);
  assert.equal(diamond.criticalPathMs, 450);
  assert.equal(diamond.totalSequentialMs, 550);
  assert.equal(diamond.parallelSpeedup, 1.22);
  // start (ready) + finish (client-only) = 2/4 ready -> 50%; only slow-branch is critical & offline
  assert.equal(diamond.readyStages, 2);
  assert.equal(diamond.readinessScore, 50);
  assert.deepEqual(diamond.blockingStages.map((b) => b.id), ['slow-branch']);

  // Offline fallback marks port-bound stages unprobed while keeping port:null client-only
  const offlinePlan = planMissionDag({
    id: 'offline-dag',
    stages: [
      { id: 'local', port: null, estimatedMs: 50 },
      { id: 'remote', port: 3000, estimatedMs: 50, dependsOn: ['local'] },
    ],
  }, { mode: 'BROWSER_OFFLINE_FALLBACK' });
  assert.equal(offlinePlan.ok, true);
  assert.equal(offlinePlan.waves[0].stages[0].readiness.status, 'client-only');
  assert.equal(offlinePlan.waves[1].stages[0].readiness.status, 'unprobed');

  // Cycle detection: self-loop and multi-node cycle with leading acyclic root
  const selfCycle = planMissionDag({ stages: [{ id: 'loop', dependsOn: ['loop'] }] });
  assert.equal(selfCycle.ok, false);
  assert.equal(selfCycle.hasCycle, true);
  assert.deepEqual(selfCycle.cycleNodes, ['loop']);

  const graphCycle = planMissionDag({
    stages: [
      { id: 'root', dependsOn: [] },
      { id: 'b', dependsOn: ['root', 'c'] },
      { id: 'c', dependsOn: ['b'] },
    ],
  });
  assert.equal(graphCycle.ok, false);
  assert.equal(graphCycle.hasCycle, true);
  assert.deepEqual(graphCycle.cycleNodes, ['b', 'c']);

  // Validation error branches
  assert.equal(planMissionDag(null).ok, false);
  assert.equal(planMissionDag([]).ok, false);
  assert.equal(planMissionDag({ stages: [] }).ok, false);
  assert.equal(
    planMissionDag({ stages: Array.from({ length: 33 }, (_, i) => ({ id: `s-${i}` })) }).ok,
    false
  );
  assert.equal(planMissionDag({ stages: [null] }).ok, false);
  assert.equal(planMissionDag({ stages: [{ id: 'bad id!' }] }).ok, false);
  assert.equal(planMissionDag({ stages: [{ id: 'dup' }, { id: 'dup' }] }).ok, false);
  assert.equal(planMissionDag({ stages: [{ id: 'a', estimatedMs: 0 }] }).ok, false);
  assert.equal(planMissionDag({ stages: [{ id: 'a', estimatedMs: 600001 }] }).ok, false);
  assert.equal(planMissionDag({ stages: [{ id: 'a', port: 70000 }] }).ok, false);
  assert.equal(planMissionDag({ stages: [{ id: 'a', port: 80.5 }] }).ok, false);
  assert.equal(planMissionDag({ stages: [{ id: 'a', dependsOn: ['missing'] }] }).ok, false);
});

test('formatMissionControlExports emits valid JSON, formula-safe CSV, Markdown, and YAML with redaction', () => {
  // Default fallback export with null inputs
  const defExports = formatMissionControlExports();
  assert.match(defExports.receiptSha256, /^[0-9a-f]{64}$/);
  const parsedDefault = JSON.parse(defExports.json);
  assert.equal(parsedDefault.mode, 'BROWSER_OFFLINE_FALLBACK');
  assert.equal(parsedDefault.missionPlan.ok, true);

  // Custom snapshot with formula injection attempt, pipe character, and home path
  const snap = buildMissionControlSnapshot({
    fleet: {
      fleet: [
        { port: 3000, id: 'hub', name: '=CMD|Studio /home/demo/app', category: 'Core', isCore: true, up: true, latencyMs: 10 },
      ],
    },
    status: { kvm: false, services: {} },
    checkedAt: '2026-06-01T00:00:00.000Z',
    mode: 'LIVE_LOOPBACK',
  });
  const plan = planMissionDag({
    id: 'export-dag',
    name: 'Export | Test',
    stages: [
      { id: 's1', name: 'Pipe | Stage /home/demo/run', port: null, estimatedMs: 80 },
    ],
  });

  const ex1 = formatMissionControlExports(snap, plan);
  const ex2 = formatMissionControlExports(snap, plan);
  assert.equal(ex1.receiptSha256, ex2.receiptSha256);

  // Zero-incident markdown fallback + escaped pipe + redacted path
  assert.ok(ex1.markdown.includes('Zero active incidents'));
  assert.ok(ex1.markdown.includes('Pipe \\| Stage ~/run'));
  assert.equal(ex1.markdown.includes('/home/demo'), false);

  // CSV formula neutralization
  assert.ok(ex1.csv.includes(`"'=CMD|Studio ~/app"`));
  assert.equal(ex1.csv.includes('/home/demo'), false);

  // YAML structure
  assert.ok(ex1.yaml.includes(`schemaVersion: "${MISSION_CONTROL_SCHEMA_VERSION}"`));
  assert.ok(ex1.yaml.includes('port: null'));
  assert.equal(ex1.yaml.includes('/home/demo'), false);

  // Failed plan omits DAG section in markdown safely
  const failedEx = formatMissionControlExports(snap, { ok: false, error: 'Cycle' });
  assert.equal(failedEx.markdown.includes('## Scheduled Mission DAG:'), false);
});

test('parseMissionDeepLink and buildMissionDeepLink clamp bounds, drop defaults, and round-trip cleanly', () => {
  assert.deepEqual(parseMissionDeepLink(''), { tab: 0, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink(null), { tab: 0, status: 'all', q: '' });
  assert.deepEqual(parseMissionDeepLink('?tab=2&status=core&q=hermes'), {
    tab: 2,
    status: 'core',
    q: 'hermes',
  });
  assert.deepEqual(parseMissionDeepLink('tab=99&status=invalid&q=' + 'x'.repeat(250)), {
    tab: 0,
    status: 'all',
    q: 'x'.repeat(MISSION_QUERY_CAP),
  });
  assert.deepEqual(parseMissionDeepLink('?tab=-1&status=dark'), {
    tab: 0,
    status: 'dark',
    q: '',
  });

  assert.equal(
    buildMissionDeepLink('https://example.test', '/tools/mission-control', { tab: 0, status: 'all', q: '' }),
    'https://example.test/tools/mission-control'
  );
  const url = buildMissionDeepLink('https://example.test', '/tools/mission-control', {
    tab: 3,
    status: 'live',
    q: 'bridge :8102',
  });
  assert.equal(url, 'https://example.test/tools/mission-control?tab=3&status=live&q=bridge+%3A8102');
  assert.deepEqual(parseMissionDeepLink(new URL(url).search), {
    tab: 3,
    status: 'live',
    q: 'bridge :8102',
  });

  // Out-of-bounds options ignored cleanly
  assert.equal(
    buildMissionDeepLink('', '/mc', { tab: 4, status: 'unknown', q: 'y'.repeat(250) }),
    `/mc?q=${'y'.repeat(MISSION_QUERY_CAP)}`
  );
});

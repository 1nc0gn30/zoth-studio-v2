import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  HERMES_GATEWAY_SCHEMA_VERSION,
  HERMES_GATEWAY_UNIT,
  HERMES_WEBCHAT_UNIT,
  HERMES_WEBCHAT_DEFAULT_PORT,
  STATE_DB_WARNING_BYTES,
  MEMORY_HIGH_BYTES,
  MEMORY_MAX_BYTES,
  UPSTREAM_SECURITY_UI_ADVISORIES,
  SAFE_OPERATOR_COMMANDS,
  GATEWAY_LINK_DIAG_CAP,
  redactHermesPathsAndSecrets,
  parseLoopbackListenerPort,
  synthesizeGatewayHealth,
  buildOfflineHermesGatewaySnapshot,
  parseOperatorDiagnosticText,
  neutralizeCsvCell,
  formatHermesTelemetryExports,
  parseWebchatListener,
  synthesizeWebchatStatus,
  buildOfflineHermesWebchatSnapshot,
  parseGatewayDeepLink,
  buildGatewayDeepLink,
} from '../src/utils/hermesGatewayEngine.js';

const FIXED_ISO = '2026-06-15T12:00:00.000Z';

// Dynamic builders for synthetic security test fixtures (never literal secrets or public IPs)
const mkSk = () => ['s', 'k', '-', 'demo', 'Alpha0123456789'].join('');
const mkGh = (kind = 'p') => ['g', 'h', kind, '_', 'Demo0123456789', 'ABCDEF'].join('');
const mkGhPat = () => ['github', 'pat', '0123456789abcdef0123'].join('_');
const mkGoogleKey = () => ['AI', 'za', 'DemoKey0123456789', 'abcdef'].join('');
const mkSlack = (kind = 'b') => ['xo', 'x', kind, '-', '1234567890', '-demoToken'].join('');
const mkBearer = () => ['Bea', 'rer ', ['demo', 'tok', '0123456789ab'].join('_')].join('');
const mkPem = () => [
  ['-----BEG', 'IN RSA PRI', 'VATE KEY-----'].join(''),
  'MIIE-synthetic-demo-body-line',
  ['-----E', 'ND RSA PRI', 'VATE KEY-----'].join(''),
].join('\n');
const mkIp = (...octets) => octets.join('.');

describe('hermesGatewayEngine constants', () => {
  it('exports expected schema, unit, port, and byte threshold constants', () => {
    assert.equal(HERMES_GATEWAY_SCHEMA_VERSION, '2.4.1');
    assert.equal(HERMES_GATEWAY_UNIT, 'hermes-gateway.service');
    assert.equal(HERMES_WEBCHAT_UNIT, 'zoth-webchat.service');
    assert.equal(HERMES_WEBCHAT_DEFAULT_PORT, 8178);
    assert.equal(STATE_DB_WARNING_BYTES, 1024 ** 3);
    assert.equal(MEMORY_HIGH_BYTES, 3 * (1024 ** 3));
    assert.equal(MEMORY_MAX_BYTES, 4 * (1024 ** 3));
    assert.equal(GATEWAY_LINK_DIAG_CAP, 2000);
  });

  it('freezes upstream advisories and safe operator commands with valid entries', () => {
    assert.equal(Object.isFrozen(UPSTREAM_SECURITY_UI_ADVISORIES), true);
    assert.equal(UPSTREAM_SECURITY_UI_ADVISORIES.length, 4);
    const advisoryIds = new Set(UPSTREAM_SECURITY_UI_ADVISORIES.map((a) => a.id));
    assert.equal(advisoryIds.size, UPSTREAM_SECURITY_UI_ADVISORIES.length);
    for (const adv of UPSTREAM_SECURITY_UI_ADVISORIES) {
      assert.equal(typeof adv.id, 'string');
      assert.equal(typeof adv.severity, 'string');
      assert.equal(typeof adv.area, 'string');
      assert.ok(adv.summary.length > 10);
    }

    assert.equal(Object.isFrozen(SAFE_OPERATOR_COMMANDS), true);
    assert.equal(SAFE_OPERATOR_COMMANDS.length, 5);
    for (const cmd of SAFE_OPERATOR_COMMANDS) {
      assert.equal(typeof cmd.id, 'string');
      assert.equal(typeof cmd.label, 'string');
      assert.equal(typeof cmd.command, 'string');
    }
  });
});

describe('redactHermesPathsAndSecrets', () => {
  it('redacts Linux, macOS, and file:// home paths while preserving /tmp paths', () => {
    const linuxPath = '/home/demo/.hermes/state.db';
    const macPath = '/Users/demo.user/Library/Logs/gateway.log';
    const fileUri = 'file:///home/demo/.config/systemd/user/hermes-gateway.service';
    const bareHome = 'cwd=/home/demo';
    const tmpPath = '/tmp/demo/work.json';

    assert.equal(redactHermesPathsAndSecrets(linuxPath), '~/.hermes/state.db');
    assert.equal(redactHermesPathsAndSecrets(macPath), '~/Library/Logs/gateway.log');
    assert.equal(redactHermesPathsAndSecrets(fileUri), '~/.config/systemd/user/hermes-gateway.service');
    assert.equal(redactHermesPathsAndSecrets(bareHome), 'cwd=~');
    assert.equal(redactHermesPathsAndSecrets(tmpPath), '/tmp/demo/work.json');
  });

  it('scrubs synthetic secret value patterns inside strings', () => {
    const samples = [
      mkSk(),
      mkGh('p'),
      mkGh('s'),
      mkGhPat(),
      mkGoogleKey(),
      mkSlack('b'),
      mkBearer(),
      mkPem(),
    ];

    for (const sample of samples) {
      const redacted = redactHermesPathsAndSecrets(`prefix ${sample} suffix`);
      assert.equal(redacted, 'prefix [REDACTED] suffix');
      assert.equal(redacted.includes(sample), false);
    }
  });

  it('recursively redacts sensitive object keys, arrays, and nested structures without mutating input', () => {
    const input = {
      token: ['demo', 'tok', '01'].join('_'),
      API_KEY: 'plain-value',
      apiKey: 'plain-camel',
      password: 'demo-value',
      authorization: mkBearer(),
      private_key: 'demo-priv',
      refresh_token: 'demo-ref',
      client_secret: 'demo-cs',
      env_path: '/home/demo/.hermes/.env',
      nested: {
        bot_token: 'demo-bot',
        items: ['/home/demo/a', mkSk(), 42, true, null],
      },
      safeKey: 'ok',
    };

    const output = redactHermesPathsAndSecrets(input);

    assert.notStrictEqual(output, input);
    assert.equal(input.env_path, '/home/demo/.hermes/.env');
    assert.equal(output.token, '[REDACTED]');
    assert.equal(output.API_KEY, '[REDACTED]');
    assert.equal(output.apiKey, '[REDACTED]');
    assert.equal(output.password, '[REDACTED]');
    assert.equal(output.authorization, '[REDACTED]');
    assert.equal(output.private_key, '[REDACTED]');
    assert.equal(output.refresh_token, '[REDACTED]');
    assert.equal(output.client_secret, '[REDACTED]');
    assert.equal(output.env_path, '~/.hermes/.env');
    assert.equal(output.nested.bot_token, '[REDACTED]');
    assert.deepEqual(output.nested.items, ['~/a', '[REDACTED]', 42, true, null]);
    assert.equal(output.safeKey, 'ok');
  });

  it('returns primitives unchanged', () => {
    assert.equal(redactHermesPathsAndSecrets(null), null);
    assert.equal(redactHermesPathsAndSecrets(undefined), undefined);
    assert.equal(redactHermesPathsAndSecrets(12345), 12345);
    assert.equal(redactHermesPathsAndSecrets(false), false);
  });
});

describe('parseLoopbackListenerPort', () => {
  it('returns null for empty, whitespace, or non-string input', () => {
    assert.equal(parseLoopbackListenerPort(''), null);
    assert.equal(parseLoopbackListenerPort('   \n  '), null);
    assert.equal(parseLoopbackListenerPort(null), null);
    assert.equal(parseLoopbackListenerPort(undefined), null);
    assert.equal(parseLoopbackListenerPort(42), null);
  });

  it('prefers exact PID match (number or numeric string) over earlier hermes fallback', () => {
    const ssOut = [
      'State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process',
      'LISTEN 0      128    127.0.0.1:18001    0.0.0.0:*         users:(("hermes",pid=1111,fd=7))',
      'LISTEN 0      128    127.0.0.1:18421    0.0.0.0:*         users:(("python3",pid=4242,fd=9))',
    ].join('\n');

    assert.equal(parseLoopbackListenerPort(ssOut, 4242), 18421);
    assert.equal(parseLoopbackListenerPort(ssOut, '4242'), 18421);
    assert.equal(parseLoopbackListenerPort(ssOut, null), 18001);
    assert.equal(parseLoopbackListenerPort(ssOut, 9999), 18001);
  });

  it('rejects wildcard 0.0.0.0 and IPv6 wildcard even when 127.0.0.1 appears as peer', () => {
    const ssOut = [
      'LISTEN 0 128 0.0.0.0:18421 127.0.0.1:50000 users:(("hermes",pid=4242,fd=5))',
      'LISTEN 0 128 [::]:18422    127.0.0.1:50001 users:(("hermes",pid=4242,fd=6))',
    ].join('\r\n');

    assert.equal(parseLoopbackListenerPort(ssOut, 4242), null);
  });

  it('rejects privileged (<1024), out-of-range (>65535), and unrelated process ports', () => {
    const ssOut = [
      'LISTEN 0 128 127.0.0.1:80    0.0.0.0:* users:(("hermes",pid=100,fd=3))',
      'LISTEN 0 128 127.0.0.1:1023  0.0.0.0:* users:(("hermes",pid=100,fd=4))',
      'LISTEN 0 128 127.0.0.1:70000 0.0.0.0:* users:(("hermes",pid=100,fd=5))',
      'LISTEN 0 128 127.0.0.1:8080  0.0.0.0:* users:(("nginx",pid=200,fd=6))',
    ].join('\n');

    assert.equal(parseLoopbackListenerPort(ssOut, 100), null);
    assert.equal(parseLoopbackListenerPort(ssOut, null), null);
  });

  it('accepts boundary ports 1024 and 65535', () => {
    const low = 'LISTEN 0 128 127.0.0.1:1024 0.0.0.0:* users:(("hermes",pid=301,fd=4))';
    const high = 'LISTEN 0 128 127.0.0.1:65535 0.0.0.0:* users:(("hermes",pid=302,fd=4))';

    assert.equal(parseLoopbackListenerPort(low, 301), 1024);
    assert.equal(parseLoopbackListenerPort(high, 302), 65535);
  });
});

describe('synthesizeGatewayHealth', () => {
  it('returns an honest offline report when called with empty defaults', () => {
    const res = synthesizeGatewayHealth({ checkedAt: FIXED_ISO });

    assert.equal(res.schemaVersion, HERMES_GATEWAY_SCHEMA_VERSION);
    assert.equal(res.mode, 'LIVE_LOOPBACK_TELEMETRY');
    assert.equal(res.liveApiReachable, true);
    assert.equal(res.readOnly, true);
    assert.equal(res.checkedAt, FIXED_ISO);
    assert.equal(res.unit, HERMES_GATEWAY_UNIT);
    assert.equal(res.active, false);
    assert.equal(res.reconciledHealth, 'offline');
    assert.equal(res.systemd.pid, null);
    assert.equal(res.listener.port, null);
    assert.equal(res.listener.discovery, 'none');
    assert.equal(res.storage.bloated, false);
    assert.deepEqual(res.warnings, []);
  });

  it('synthesizes a healthy active snapshot with normalized profiles and byte conversions', () => {
    const halfGib = 512 * 1024 * 1024;
    const res = synthesizeGatewayHealth({
      checkedAt: FIXED_ISO,
      systemd: {
        available: true,
        active: true,
        activeState: 'active',
        subState: 'running',
        unitFileState: 'enabled',
        pid: 4100,
        tasks: 12,
        memoryCurrentBytes: halfGib,
        memoryPeakBytes: 1024 ** 3,
        fragmentPath: '/home/demo/.config/systemd/user/hermes-gateway.service',
        hardening: { noNewPrivileges: true, privateTmp: true, umask: '0077', memoryMax: '4G' },
      },
      health: {
        ok: true,
        displayVersion: 'v2.4.1',
        commit: 'abc1234',
        auth_required: true,
      },
      status: {
        overall: 'ok',
        gateway_state: 'running',
        active_agents: 2,
        active_sessions: 5,
        memory: { gateway_rss_mb: 148.5 },
        gateway_shared_with: [' main ', 'ops', 'main', '', null],
        gateway_platforms: {
          telegram: { state: 'ok', updated_at: '2026-06-15T11:00:00Z' },
        },
      },
      stateDbBytes: 256 * 1024 * 1024,
      socketExists: true,
      listenerPort: 18421,
    });

    assert.equal(res.active, true);
    assert.equal(res.reconciledHealth, 'healthy');
    assert.equal(res.warnings.length, 0);
    assert.equal(res.systemd.pid, 4100);
    assert.equal(res.systemd.memoryCurrentGib, 0.5);
    assert.equal(res.systemd.memoryCurrentMib, 512);
    assert.equal(res.systemd.memoryPeakGib, 1);
    assert.equal(res.systemd.fragmentPath, '~/.config/systemd/user/hermes-gateway.service');
    assert.equal(res.listener.host, '127.0.0.1');
    assert.equal(res.listener.port, 18421);
    assert.equal(res.listener.url, 'http://127.0.0.1:18421');
    assert.equal(res.listener.healthUrl, 'http://127.0.0.1:18421/api/health');
    assert.equal(res.listener.discovery, 'ss-loopback-pid');
    assert.equal(res.socket.exists, true);
    assert.equal(res.storage.stateDbGib, 0.25);
    assert.equal(res.storage.bloated, false);
    assert.deepEqual(res.gateway.profiles, ['main', 'ops']);
    assert.equal(res.gateway.profileCount, 2);
    assert.equal(res.gateway.platforms.telegram.source, '/api/status');
    assert.equal(res.gateway.version, 'v2.4.1');
    assert.equal(res.gateway.authRequired, true);
  });

  it('reconciles contradictions, bloat, memory peaks, memory limits, and deferred hardening', () => {
    const res = synthesizeGatewayHealth({
      checkedAt: FIXED_ISO,
      systemd: {
        available: true,
        activeState: 'active',
        pid: -5,
        memoryCurrentBytes: 2 * (1024 ** 3),
        memoryPeakBytes: MEMORY_MAX_BYTES,
        hardening: { noNewPrivileges: false, privateTmp: true, umask: '', memoryMax: '' },
      },
      status: {
        overall: 'ok',
        gateway_pid: 7788,
        memory: { gateway_rss_mb: 310 },
      },
      gatewayState: {
        served_profiles: ['default'],
        platforms: {
          whatsapp: {
            state: 'fatal',
            error_code: 'whatsapp_not_paired',
            updated_at: '2026-06-01T00:00:00Z',
          },
        },
      },
      stateDbBytes: STATE_DB_WARNING_BYTES,
      listenerPort: 80, // invalid privileged port -> rejected
      memoryLimits: {
        memoryMdChars: 2400,
        memoryMdLimit: 2200,
        userMdChars: 1500,
        userMdLimit: 1375,
      },
    });

    assert.equal(res.active, true);
    assert.equal(res.reconciledHealth, 'degraded-advisory');
    assert.equal(res.systemd.pid, 7788);
    assert.equal(res.listener.port, null);
    assert.equal(res.storage.bloated, true);

    const byCode = Object.fromEntries(res.warnings.map((w) => [w.code, w]));
    assert.ok(byCode.PLATFORM_WHATSAPP_STALE_FATAL);
    assert.match(byCode.PLATFORM_WHATSAPP_STALE_FATAL.detail, /overall=ok/);
    assert.match(byCode.PLATFORM_WHATSAPP_STALE_FATAL.detail, /2026-06-01/);
    assert.ok(byCode.STATE_DB_BLOAT);
    assert.equal(byCode.CGROUP_MEMORY_PEAK.severity, 'warning');
    assert.match(byCode.CGROUP_MEMORY_PEAK.detail, /310 MiB/);
    assert.ok(byCode.MEMORY_MD_OVER_LIMIT);
    assert.ok(byCode.USER_MD_OVER_LIMIT);
    assert.equal(byCode.SYSTEMD_HARDENING_DEFERRED.severity, 'info');
  });

  it('keeps reconciledHealth healthy when only info-level advisories exist (3 GiB <= peak < 4 GiB)', () => {
    const res = synthesizeGatewayHealth({
      checkedAt: FIXED_ISO,
      health: { ok: true },
      systemd: {
        available: true,
        memoryPeakBytes: MEMORY_HIGH_BYTES,
        hardening: { noNewPrivileges: true, privateTmp: false },
      },
      memoryLimits: {
        memoryMdChars: 2200,
        memoryMdLimit: 2200,
        userMdChars: 1375,
        userMdLimit: 1375,
      },
    });

    assert.equal(res.active, true);
    assert.equal(res.reconciledHealth, 'healthy');
    assert.equal(res.warnings.length, 2);
    assert.equal(res.warnings.every((w) => w.severity === 'info'), true);
  });

  it('redacts embedded secrets and handles negative byte values cleanly', () => {
    const res = synthesizeGatewayHealth({
      checkedAt: FIXED_ISO,
      systemd: {
        memoryCurrentBytes: -10,
        memoryPeakBytes: Number.NaN,
        fragmentPath: `/home/demo/unit-${mkSk()}`,
      },
      stateDbBytes: -1,
    });

    assert.equal(res.systemd.memoryCurrentGib, null);
    assert.equal(res.systemd.memoryCurrentMib, null);
    assert.equal(res.systemd.memoryPeakGib, null);
    assert.equal(res.storage.stateDbBytes, null);
    assert.equal(res.systemd.fragmentPath, '~/unit-[REDACTED]');
  });
});

describe('buildOfflineHermesGatewaySnapshot', () => {
  it('builds a deterministic offline snapshot with zero fabricated live values', () => {
    const snap = buildOfflineHermesGatewaySnapshot(FIXED_ISO);

    assert.equal(snap.schemaVersion, HERMES_GATEWAY_SCHEMA_VERSION);
    assert.equal(snap.mode, 'BROWSER_OFFLINE_FALLBACK');
    assert.equal(snap.liveApiReachable, false);
    assert.equal(snap.readOnly, true);
    assert.equal(snap.checkedAt, FIXED_ISO);
    assert.equal(snap.active, false);
    assert.equal(snap.reconciledHealth, 'offline-browser');
    assert.equal(snap.systemd.pid, null);
    assert.equal(snap.listener.port, null);
    assert.equal(snap.listener.url, null);
    assert.equal(snap.listener.discovery, 'offline-fallback');
    assert.equal(snap.warnings.length, 1);
    assert.equal(snap.warnings[0].code, 'STUDIO_LOOPBACK_OFFLINE');
    assert.equal(snap.upstreamAdvisories.length, UPSTREAM_SECURITY_UI_ADVISORIES.length);
    assert.equal(snap.operatorCommands.length, SAFE_OPERATOR_COMMANDS.length);
  });

  it('defaults checkedAt to a valid ISO timestamp when omitted', () => {
    const snap = buildOfflineHermesGatewaySnapshot();
    assert.ok(!Number.isNaN(Date.parse(snap.checkedAt)));
  });
});

describe('parseOperatorDiagnosticText', () => {
  it('handles empty or nullish input without throwing', () => {
    const res = parseOperatorDiagnosticText(null);
    assert.equal(res.ok, true);
    assert.equal(res.mode, 'DIAGNOSTIC_PARSER');
    assert.equal(res.redacted, true);
    assert.equal(res.snapshot.active, false);
    assert.deepEqual(res.recommendedMaintenance, []);
  });

  it('parses systemctl show + diagnostic prose, computes recommendations, and redacts secrets/paths', () => {
    const sample = [
      'Id=hermes-gateway.service',
      'ActiveState=active',
      'SubState=running',
      'UnitFileState=enabled',
      'MainPID=5150',
      `MemoryCurrent=${1024 ** 3}`,
      `MemoryPeak=${4 * (1024 ** 3)}`,
      'ExecMainStartTimestamp=Mon 2026-06-15 10:00:00 UTC',
      'FragmentPath=/home/demo/.config/systemd/user/hermes-gateway.service',
      'NoNewPrivileges=no',
      'PrivateTmp=no',
      'UMask=0022',
      'MemoryMax=infinity',
      'LISTEN 0 128 127.0.0.1:19420 0.0.0.0:* users:(("hermes",pid=5150,fd=8))',
      'Socket: /home/demo/.hermes/gateway.sock',
      'state.db size: 1.5 GiB',
      'whatsapp status: fatal (whatsapp_not_paired)',
      'MEMORY.md 2450 / 2200 chars',
      'USER.md 1420 / 1375 chars',
      `Authorization: ${mkBearer()}`,
      'profiles: default, ops, default, 999',
    ].join('\n');

    const res = parseOperatorDiagnosticText(sample);

    assert.equal(res.ok, true);
    assert.equal(res.mode, 'DIAGNOSTIC_PARSER');
    assert.equal(res.redacted, true);
    assert.equal(res.lineCount, 21);

    const { snapshot } = res;
    assert.equal(snapshot.active, true);
    assert.equal(snapshot.systemd.pid, 5150);
    assert.equal(snapshot.systemd.fragmentPath, '~/.config/systemd/user/hermes-gateway.service');
    assert.equal(snapshot.listener.port, 19420);
    assert.equal(snapshot.socket.exists, true);
    assert.equal(snapshot.storage.bloated, true);
    assert.equal(snapshot.storage.stateDbGib, 1.5);
    assert.deepEqual(snapshot.gateway.profiles, ['default', 'ops']);
    assert.equal(snapshot.gateway.platforms.whatsapp.state, 'fatal');

    assert.equal(res.recommendedMaintenance.length, 4);
    assert.ok(res.recommendedMaintenance.some((cmd) => cmd.includes('optimize-storage')));
    assert.ok(res.recommendedMaintenance.some((cmd) => cmd.includes('MEMORY.md')));
    assert.ok(res.recommendedMaintenance.some((cmd) => cmd.includes('gateway_state.json')));
    assert.ok(res.recommendedMaintenance.some((cmd) => cmd.includes('daemon-reload')));

    const serialized = JSON.stringify(res);
    assert.equal(serialized.includes('/home/demo'), false);
    assert.equal(serialized.includes(mkBearer()), false);
  });

  it('parses prose fallback PID, MiB state.db, and loopback listener without systemctl KV', () => {
    const prose = [
      'Hermes gateway service is running',
      'PID: 8282',
      'Listening on 127.0.0.1:21000',
      'state.db 256 MiB',
    ].join('\n');

    const res = parseOperatorDiagnosticText(prose);
    assert.equal(res.snapshot.active, true);
    assert.equal(res.snapshot.systemd.pid, 8282);
    assert.equal(res.snapshot.listener.port, 21000);
    assert.equal(res.snapshot.storage.stateDbGib, 0.25);
    assert.equal(res.snapshot.storage.bloated, false);
  });

  it('truncates inputs larger than 64 KiB safely', () => {
    const oversized = 'A'.repeat(70 * 1024) + '\nMainPID=9999\n';
    const res = parseOperatorDiagnosticText(oversized);
    assert.equal(res.ok, true);
    assert.equal(res.snapshot.systemd.pid, null);
  });
});

describe('neutralizeCsvCell', () => {
  it('prefixes formula-injection characters with a single quote and escapes quotes', () => {
    assert.equal(neutralizeCsvCell('=1+1'), `"'=1+1"`);
    assert.equal(neutralizeCsvCell('+cmd|arg'), `"'+cmd|arg"`);
    assert.equal(neutralizeCsvCell('-100'), `"'-100"`);
    assert.equal(neutralizeCsvCell('@SUM(A1:A2)'), `"'@SUM(A1:A2)"`);
    assert.equal(neutralizeCsvCell('\t=HYPERLINK'), `"'\t=HYPERLINK"`);
    assert.equal(neutralizeCsvCell('\r+2'), `"'\r+2"`);
    assert.equal(neutralizeCsvCell('say "hello"'), '"say ""hello"""');
  });

  it('handles nullish, numeric, normal, and sensitive values', () => {
    assert.equal(neutralizeCsvCell(null), '""');
    assert.equal(neutralizeCsvCell(undefined), '""');
    assert.equal(neutralizeCsvCell(42), '"42"');
    assert.equal(neutralizeCsvCell('healthy'), '"healthy"');
    assert.equal(neutralizeCsvCell(`/home/demo/${mkSk()}`), '"~/[REDACTED]"');
  });
});

describe('formatHermesTelemetryExports', () => {
  it('defaults to offline snapshot when called with no argument', () => {
    const out = formatHermesTelemetryExports();
    const parsed = JSON.parse(out.json);

    assert.equal(parsed.mode, 'BROWSER_OFFLINE_FALLBACK');
    assert.match(out.markdown, /# Hermes Agent Gateway — Read-Only Operator Brief/);
    assert.match(out.markdown, /none reported/);
    assert.match(out.csv, /^"Section","Key","Value","Status"/);
  });

  it('produces sanitized JSON, Markdown, and formula-safe CSV for custom snapshots', () => {
    const snap = synthesizeGatewayHealth({
      checkedAt: FIXED_ISO,
      systemd: {
        available: true,
        active: true,
        pid: 3344,
        memoryCurrentBytes: 1024 ** 3,
        memoryPeakBytes: MEMORY_HIGH_BYTES,
        fragmentPath: '/home/demo/.config/systemd/user/hermes-gateway.service',
        hardening: { noNewPrivileges: true, privateTmp: true },
      },
      status: {
        gateway_shared_with: ['=malicious', 'ops'],
      },
      stateDbBytes: STATE_DB_WARNING_BYTES,
      socketExists: true,
      listenerPort: 18500,
    });
    // Inject a synthetic secret to verify export-time re-redaction
    snap.extraNote = `leak ${mkGh('p')} at /home/demo/secret`;

    const out = formatHermesTelemetryExports(snap);
    const parsed = JSON.parse(out.json);

    assert.equal(parsed.extraNote, 'leak [REDACTED] at ~/secret');
    assert.equal(out.json.includes('/home/demo'), false);
    assert.equal(out.markdown.includes('/home/demo'), false);
    assert.equal(out.csv.includes('/home/demo'), false);

    assert.match(out.markdown, /http:\/\/127\.0\.0\.1:18500/);
    assert.match(out.markdown, /\(present\)/);
    assert.match(out.markdown, /STATE_DB_BLOAT/);

    // Formula cell neutralization in CSV for '=malicious, ops'
    assert.ok(out.csv.includes(`"'=malicious, ops"`));
    assert.ok(out.csv.includes('"Systemd","memory_peak_gib","3","warning"'));
    assert.ok(out.csv.includes('"Storage","state_db_gib","1","warning"'));
  });
});

describe('parseWebchatListener', () => {
  it('returns default none descriptor for empty/non-string input and invalid expectedPort', () => {
    assert.deepEqual(parseWebchatListener(''), {
      host: null,
      port: HERMES_WEBCHAT_DEFAULT_PORT,
      url: null,
      tailnetOnly: false,
      discovery: 'none',
    });
    assert.deepEqual(parseWebchatListener(null, null, 'bad'), {
      host: null,
      port: HERMES_WEBCHAT_DEFAULT_PORT,
      url: null,
      tailnetOnly: false,
      discovery: 'none',
    });
  });

  it('accepts IPv4 loopback, IPv6 loopback, and Tailscale CGNAT (100.64.0.0/10)', () => {
    const tailIpLow = mkIp(100, 64, 0, 1);
    const tailIpHigh = mkIp(100, 127, 255, 254);

    const ssLoop4 = 'LISTEN 0 128 127.0.0.1:8178 0.0.0.0:* users:(("node",pid=501,fd=12))';
    const ssLoop6 = 'LISTEN 0 128 [::1]:8178 [::]:* users:(("node",pid=502,fd=12))';
    const ssTailLow = `LISTEN 0 128 ${tailIpLow}:8178 0.0.0.0:* users:(("node",pid=503,fd=12))`;
    const ssTailHigh = `LISTEN 0 128 ${tailIpHigh}:8199 0.0.0.0:* users:(("node",pid=504,fd=12))`;

    assert.deepEqual(parseWebchatListener(ssLoop4, 501), {
      host: '127.0.0.1',
      port: 8178,
      url: 'http://127.0.0.1:8178',
      tailnetOnly: false,
      discovery: 'ss-pid',
    });

    assert.deepEqual(parseWebchatListener(ssLoop6, null), {
      host: '::1',
      port: 8178,
      url: 'http://[::1]:8178',
      tailnetOnly: false,
      discovery: 'ss-port',
    });

    assert.deepEqual(parseWebchatListener(ssTailLow, '503'), {
      host: tailIpLow,
      port: 8178,
      url: `http://${tailIpLow}:8178`,
      tailnetOnly: true,
      discovery: 'ss-pid',
    });

    assert.deepEqual(parseWebchatListener(ssTailHigh, 504), {
      host: tailIpHigh,
      port: 8199,
      url: `http://${tailIpHigh}:8199`,
      tailnetOnly: true,
      discovery: 'ss-pid',
    });
  });

  it('rejects wildcard, non-CGNAT 100.x, public/TEST-NET IPs, non-LISTEN rows, and bad ports', () => {
    const outOfRangeLow = mkIp(100, 63, 255, 254);
    const outOfRangeHigh = mkIp(100, 128, 0, 1);
    const invalidOctet = mkIp(100, 64, 256, 1);
    const testNet = mkIp(192, 0, 2, 10);

    const ssOut = [
      'ESTAB  0 0   127.0.0.1:8178 127.0.0.1:50000 users:(("node",pid=600,fd=5))',
      'LISTEN 0 128 0.0.0.0:8178   0.0.0.0:*       users:(("node",pid=601,fd=6))',
      'LISTEN 0 128 [::]:8178      [::]:*          users:(("node",pid=602,fd=7))',
      `LISTEN 0 128 ${outOfRangeLow}:8178 0.0.0.0:* users:(("node",pid=603,fd=8))`,
      `LISTEN 0 128 ${outOfRangeHigh}:8178 0.0.0.0:* users:(("node",pid=604,fd=9))`,
      `LISTEN 0 128 ${invalidOctet}:8178 0.0.0.0:* users:(("node",pid=605,fd=10))`,
      `LISTEN 0 128 ${testNet}:8178 0.0.0.0:* users:(("node",pid=606,fd=11))`,
      'LISTEN 0 128 127.0.0.1:80   0.0.0.0:*       users:(("node",pid=607,fd=12))',
    ].join('\n');

    assert.equal(parseWebchatListener(ssOut, 600).discovery, 'none');
    assert.equal(parseWebchatListener(ssOut, 601).discovery, 'none');
    assert.equal(parseWebchatListener(ssOut, 603).discovery, 'none');
    assert.equal(parseWebchatListener(ssOut, 604).discovery, 'none');
    assert.equal(parseWebchatListener(ssOut, 605).discovery, 'none');
    assert.equal(parseWebchatListener(ssOut, 606).discovery, 'none');
    assert.equal(parseWebchatListener(ssOut, 607).discovery, 'none');
    assert.equal(parseWebchatListener(ssOut, null).discovery, 'none');
  });

  it('prioritizes PID match over earlier expected-port fallback', () => {
    const tailIp = mkIp(100, 100, 1, 2);
    const ssOut = [
      'LISTEN 0 128 127.0.0.1:8178 0.0.0.0:* users:(("other",pid=700,fd=5))',
      `LISTEN 0 128 ${tailIp}:8188 0.0.0.0:* users:(("node",pid=701,fd=6))`,
    ].join('\n');

    const res = parseWebchatListener(ssOut, 701, 8178);
    assert.equal(res.host, tailIp);
    assert.equal(res.port, 8188);
    assert.equal(res.discovery, 'ss-pid');
  });
});

describe('synthesizeWebchatStatus and buildOfflineHermesWebchatSnapshot', () => {
  it('synthesizes default inactive status cleanly', () => {
    const status = synthesizeWebchatStatus({ checkedAt: FIXED_ISO });

    assert.equal(status.service, 'hermes-webchat');
    assert.equal(status.version, '2.1.0');
    assert.equal(status.unit, HERMES_WEBCHAT_UNIT);
    assert.equal(status.readOnly, true);
    assert.equal(status.active, false);
    assert.equal(status.checkedAt, FIXED_ISO);
    assert.equal(status.listener.port, HERMES_WEBCHAT_DEFAULT_PORT);
    assert.deepEqual(status.advisories, []);
  });

  it('emits permission and hardening advisories and redacts paths/secrets', () => {
    const tailIp = mkIp(100, 77, 1, 5);
    const status = synthesizeWebchatStatus({
      checkedAt: FIXED_ISO,
      systemd: {
        available: true,
        activeState: 'active',
        subState: 'running',
        pid: 6200,
        tasks: 6,
        memoryCurrentBytes: 64 * 1024 * 1024,
        memoryPeakBytes: 128 * 1024 * 1024,
        fragmentPath: '/home/demo/.config/systemd/user/zoth-webchat.service',
        hardening: { noNewPrivileges: false, privateTmp: true, umask: '0022', memoryMax: '' },
      },
      listener: {
        host: tailIp,
        port: 8178,
        url: `http://${tailIp}:8178`,
        tailnetOnly: true,
        discovery: 'ss-pid',
      },
      permissions: {
        tokenFile: { exists: true, mode: '0644', worldOrGroupPermissive: true, path: '/home/demo/.config/zoth-webchat/token' },
        tokenDir: { exists: true, mode: '0755', worldOrGroupPermissive: true },
        historyFile: { exists: true, mode: '0644', worldOrGroupPermissive: true },
        token: mkSk(),
      },
    });

    assert.equal(status.active, true);
    assert.equal(status.systemd.memoryCurrentMb, 64);
    assert.equal(status.systemd.memoryPeakMb, 128);
    assert.equal(status.systemd.fragmentPath, '~/.config/systemd/user/zoth-webchat.service');
    assert.equal(status.permissions.tokenFile.path, '~/.config/zoth-webchat/token');
    assert.equal(status.permissions.token, '[REDACTED]');

    const codes = status.advisories.map((a) => a.code);
    assert.deepEqual(codes, [
      'WEBCHAT_TOKEN_PERMS',
      'WEBCHAT_TOKEN_DIR_PERMS',
      'WEBCHAT_HISTORY_PERMS',
      'WEBCHAT_HARDENING_DEFERRED',
    ]);
  });

  it('emits WEBCHAT_TOKEN_MISSING when tokenFile does not exist', () => {
    const status = synthesizeWebchatStatus({
      checkedAt: FIXED_ISO,
      permissions: {
        tokenFile: { exists: false, worldOrGroupPermissive: true },
      },
    });

    assert.equal(status.advisories.length, 1);
    assert.equal(status.advisories[0].code, 'WEBCHAT_TOKEN_MISSING');
    assert.equal(status.advisories[0].severity, 'warning');
  });

  it('builds a deterministic offline webchat snapshot', () => {
    const snap = buildOfflineHermesWebchatSnapshot(FIXED_ISO);
    assert.equal(snap.service, 'hermes-webchat');
    assert.equal(snap.unit, HERMES_WEBCHAT_UNIT);
    assert.equal(snap.active, false);
    assert.equal(snap.checkedAt, FIXED_ISO);
    assert.equal(snap.systemd.activeState, 'unprobed');
    assert.equal(snap.systemd.subState, 'browser-offline');
    assert.equal(snap.listener.port, HERMES_WEBCHAT_DEFAULT_PORT);
    assert.equal(snap.listener.tailnetOnly, true);
    assert.equal(snap.listener.discovery, 'offline-fallback');
    assert.deepEqual(snap.advisories, []);

    const snapAuto = buildOfflineHermesWebchatSnapshot();
    assert.ok(!Number.isNaN(Date.parse(snapAuto.checkedAt)));
  });
});

describe('parseGatewayDeepLink and buildGatewayDeepLink', () => {
  it('returns null diag for empty, missing, or blank query strings', () => {
    assert.deepEqual(parseGatewayDeepLink(''), { diag: null });
    assert.deepEqual(parseGatewayDeepLink(null), { diag: null });
    assert.deepEqual(parseGatewayDeepLink(undefined), { diag: null });
    assert.deepEqual(parseGatewayDeepLink('?foo=bar'), { diag: null });
    assert.deepEqual(parseGatewayDeepLink('?diag='), { diag: null });
  });

  it('round-trips diagnostic text and enforces GATEWAY_LINK_DIAG_CAP', () => {
    const diagText = 'ActiveState=active\nMainPID=1234 & mode=check';
    const url = buildGatewayDeepLink('https://demo.invalid', '/tools/hermes-gateway', { diag: diagText });

    assert.ok(url.startsWith('https://demo.invalid/tools/hermes-gateway?diag='));
    const qs = url.slice(url.indexOf('?'));
    assert.deepEqual(parseGatewayDeepLink(qs), { diag: diagText });

    const longDiag = 'x'.repeat(GATEWAY_LINK_DIAG_CAP + 500);
    const cappedUrl = buildGatewayDeepLink('https://demo.invalid', '/tools/hermes-gateway', { diag: longDiag });
    const parsedFromCapped = parseGatewayDeepLink(cappedUrl.slice(cappedUrl.indexOf('?')));
    assert.equal(parsedFromCapped.diag.length, GATEWAY_LINK_DIAG_CAP);

    const parsedDirect = parseGatewayDeepLink(`?diag=${'y'.repeat(GATEWAY_LINK_DIAG_CAP + 250)}`);
    assert.equal(parsedDirect.diag.length, GATEWAY_LINK_DIAG_CAP);
  });

  it('omits query string when opts.diag is absent or empty', () => {
    assert.equal(buildGatewayDeepLink('https://demo.invalid', '/tools/hermes-gateway'), 'https://demo.invalid/tools/hermes-gateway');
    assert.equal(buildGatewayDeepLink('https://demo.invalid', '/tools/hermes-gateway', { diag: '' }), 'https://demo.invalid/tools/hermes-gateway');
    assert.equal(buildGatewayDeepLink('', '/tools/hermes-gateway', {}), '/tools/hermes-gateway');
  });
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  KONSOLE_RELAY_SCHEMA_VERSION,
  KONSOLE_RELAY_UNIT,
  KONSOLE_RELAY_DEFAULT_PORT,
  KONSOLE_RELAY_CLI_PRESETS,
  redactKonsoleRelayText,
  redactKonsoleRelayPaths,
  parseKonsoleRelayListener,
  scoreKonsoleRelayPosture,
  synthesizeMaintenanceChecklist,
  synthesizeKonsoleRelayStatus,
  buildOfflineKonsoleRelaySnapshot,
  parseKonsoleDeepLink,
  buildKonsoleDeepLink,
} from '../src/utils/konsoleRelayEngine.js';

describe('konsoleRelayEngine constants & presets', () => {
  it('exports expected schema version, unit name, and default port', () => {
    assert.equal(KONSOLE_RELAY_SCHEMA_VERSION, '2.2.0');
    assert.equal(KONSOLE_RELAY_UNIT, 'konsole-relay.service');
    assert.equal(KONSOLE_RELAY_DEFAULT_PORT, 8797);
  });

  it('exports frozen strictly read-only CLI presets with required fields', () => {
    assert.equal(Object.isFrozen(KONSOLE_RELAY_CLI_PRESETS), true);
    assert.equal(KONSOLE_RELAY_CLI_PRESETS.length, 5);
    assert.deepEqual(
      KONSOLE_RELAY_CLI_PRESETS.map((p) => p.id),
      ['status', 'ls', 'health', 'audit', 'journal'],
    );
    for (const preset of KONSOLE_RELAY_CLI_PRESETS) {
      assert.equal(preset.readOnly, true);
      assert.equal(typeof preset.label, 'string');
      assert.equal(typeof preset.command, 'string');
      assert.equal(typeof preset.description, 'string');
      assert.ok(preset.command.length > 0);
      assert.equal(/\/send\b/i.test(preset.command), false);
    }
  });
});

describe('redactKonsoleRelayText', () => {
  it('returns non-string and empty values unchanged', () => {
    assert.equal(redactKonsoleRelayText(''), '');
    assert.equal(redactKonsoleRelayText(null), null);
    assert.equal(redactKonsoleRelayText(undefined), undefined);
    assert.equal(redactKonsoleRelayText(42), 42);
    assert.equal(redactKonsoleRelayText(false), false);
  });

  it('redacts Linux /home/<user> and macOS /Users/<user> prefixes to ~', () => {
    assert.equal(
      redactKonsoleRelayText('/home/alice/.config/konsole-relay/audit.log'),
      '~/.config/konsole-relay/audit.log',
    );
    assert.equal(
      redactKonsoleRelayText('/Users/bob.smith-1_2/Documents/file.txt'),
      '~/Documents/file.txt',
    );
    assert.equal(redactKonsoleRelayText('/home/charlie'), '~');
    assert.equal(
      redactKonsoleRelayText('paths: /home/u1/a and /Users/u2/b'),
      'paths: ~/a and ~/b',
    );
  });

  it('does not redact /home/.config or mid-path /home/<user> segments', () => {
    assert.equal(
      redactKonsoleRelayText('/home/.config/konsole-relay'),
      '/home/.config/konsole-relay',
    );
    assert.equal(
      redactKonsoleRelayText('backup/home/alice/file'),
      'backup/home/alice/file',
    );
    assert.equal(
      redactKonsoleRelayText('https://example.com/Users/alice/profile'),
      'https://example.com/Users/alice/profile',
    );
  });

  it('redacts Bearer tokens of length >= 16 case-insensitively while sparing short tokens', () => {
    assert.equal(
      redactKonsoleRelayText('Authorization: Bearer abcdef1234567890XYZ'),
      'Authorization: Bearer [REDACTED]',
    );
    assert.equal(
      redactKonsoleRelayText('bearer ' + Buffer.from('{"alg":"HS256"}').toString('base64url') + '.payload123456.sig'),
      'bearer [REDACTED]',
    );
    assert.equal(
      redactKonsoleRelayText('Authorization: Bearer short123'),
      'Authorization: Bearer short123',
    );
  });

  it('redacts known API/provider secret token prefixes', () => {
    const input = [
      'openai=' + ['sk', '12345678'].join('-'),
      'gh=' + ['ghp', '1234567890ab'].join('_'),
      'pat=' + ['github', 'pat', '1234567890', 'ab'].join('_'),
      'google=' + ['AIza', 'SyA1234567890abcdefg'].join(''),
    ].join(' ');
    const redacted = redactKonsoleRelayText(input);
    assert.equal(redacted, 'openai=[REDACTED] gh=[REDACTED] pat=[REDACTED] google=[REDACTED]');
    // Below minimum length threshold stays untouched
    assert.equal(redactKonsoleRelayText('sk-1234567'), 'sk-1234567');
  });

  it('redacts key=value and key: value secrets while preserving surrounding delimiters', () => {
    assert.equal(
      redactKonsoleRelayText('password=hunter2&user=demo'),
      'password=[REDACTED]&user=demo',
    );
    assert.equal(
      redactKonsoleRelayText('{"passwd": "topsecret", "api_key": "k999"}'),
      '{"passwd": "topsecret", "api_key": "k999"}',
    );
    assert.equal(
      redactKonsoleRelayText('passwd: topsecret; api-key=mykey123, access_token=tok_abc'),
      'passwd: [REDACTED]; api-key=[REDACTED], access_token=[REDACTED]',
    );
    assert.equal(
      redactKonsoleRelayText('SECRET=shhh TOKEN=xyz APIKEY=abc'),
      'SECRET=[REDACTED] TOKEN=[REDACTED] APIKEY=[REDACTED]',
    );
  });
});

describe('redactKonsoleRelayPaths', () => {
  it('recursively redacts nested objects and arrays without mutating input', () => {
    const original = {
      path: '/home/demo/.config/konsole-relay',
      nested: {
        header: 'Bearer 0123456789abcdef0123',
        list: ['/Users/demo/work', { note: 'token=supersecret' }, 123, null, true],
      },
    };
    const snapshot = structuredClone(original);
    const result = redactKonsoleRelayPaths(original);

    assert.deepEqual(original, snapshot);
    assert.deepEqual(result, {
      path: '~/.config/konsole-relay',
      nested: {
        header: 'Bearer [REDACTED]',
        list: ['~/work', { note: 'token=[REDACTED]' }, 123, null, true],
      },
    });
  });

  it('returns primitives unchanged', () => {
    assert.equal(redactKonsoleRelayPaths(null), null);
    assert.equal(redactKonsoleRelayPaths(undefined), undefined);
    assert.equal(redactKonsoleRelayPaths(99), 99);
    assert.equal(redactKonsoleRelayPaths(true), true);
  });
});

describe('parseKonsoleRelayListener', () => {
  it('returns default empty descriptor for missing, blank, or non-matching ss output', () => {
    const expectedDefault = {
      host: null,
      port: KONSOLE_RELAY_DEFAULT_PORT,
      url: null,
      loopbackOnly: false,
      wildcardExposed: false,
      discovery: 'none',
    };
    assert.deepEqual(parseKonsoleRelayListener(''), expectedDefault);
    assert.deepEqual(parseKonsoleRelayListener('   \n\t '), expectedDefault);
    assert.deepEqual(parseKonsoleRelayListener(null), expectedDefault);
    assert.deepEqual(parseKonsoleRelayListener(undefined), expectedDefault);
    assert.deepEqual(
      parseKonsoleRelayListener('ESTAB 0 0 127.0.0.1:8797 127.0.0.1:51234 users:(("node",pid=100,fd=12))'),
      expectedDefault,
    );
  });

  it('parses IPv4 loopback listener by port and by pid', () => {
    const ss = [
      'State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process',
      'LISTEN 0      511    127.0.0.1:8797     0.0.0.0:*         users:(("python3",pid=4242,fd=7))',
    ].join('\n');

    assert.deepEqual(parseKonsoleRelayListener(ss), {
      host: '127.0.0.1',
      port: 8797,
      url: 'http://127.0.0.1:8797',
      loopbackOnly: true,
      wildcardExposed: false,
      discovery: 'ss-port',
    });

    assert.deepEqual(parseKonsoleRelayListener(ss, 4242), {
      host: '127.0.0.1',
      port: 8797,
      url: 'http://127.0.0.1:8797',
      loopbackOnly: true,
      wildcardExposed: false,
      discovery: 'ss-pid',
    });
  });

  it('prioritizes PID match over port-only match even on a different port', () => {
    const ss = [
      'LISTEN 0 511 0.0.0.0:8797 0.0.0.0:* users:(("other",pid=111,fd=5))',
      'LISTEN 0 511 127.0.0.1:9900 0.0.0.0:* users:(("konsole-relay",pid=222,fd=6))',
    ].join('\r\n');

    assert.deepEqual(parseKonsoleRelayListener(ss, 222, 8797), {
      host: '127.0.0.1',
      port: 9900,
      url: 'http://127.0.0.1:9900',
      loopbackOnly: true,
      wildcardExposed: false,
      discovery: 'ss-pid',
    });
  });

  it('handles IPv6 loopback [::1] and localhost as loopbackOnly with normalized URL', () => {
    const ipv6 = 'LISTEN 0 128 [::1]:8797 [::]:* users:(("node",pid=55,fd=9))';
    assert.deepEqual(parseKonsoleRelayListener(ipv6, 55), {
      host: '::1',
      port: 8797,
      url: 'http://127.0.0.1:8797',
      loopbackOnly: true,
      wildcardExposed: false,
      discovery: 'ss-pid',
    });

    const lh = 'LISTEN 0 128 localhost:8797 0.0.0.0:*';
    assert.deepEqual(parseKonsoleRelayListener(lh), {
      host: 'localhost',
      port: 8797,
      url: 'http://127.0.0.1:8797',
      loopbackOnly: true,
      wildcardExposed: false,
      discovery: 'ss-port',
    });
  });

  it('flags wildcard binds (0.0.0.0, *, [::]) as wildcardExposed and non-loopback', () => {
    for (const [addr, host] of [
      ['0.0.0.0:8797', '0.0.0.0'],
      ['*:8797', '*'],
      ['[::]:8797', '::'],
    ]) {
      const ss = `LISTEN 0 128 ${addr} 0.0.0.0:*`;
      const parsed = parseKonsoleRelayListener(ss);
      assert.equal(parsed.host, host);
      assert.equal(parsed.port, 8797);
      assert.equal(parsed.url, `http://${host}:8797`);
      assert.equal(parsed.loopbackOnly, false);
      assert.equal(parsed.wildcardExposed, true);
      assert.equal(parsed.discovery, 'ss-port');
    }
  });

  it('handles LAN IP bind as neither loopbackOnly nor wildcardExposed', () => {
    const ss = 'LISTEN 0 128 192.168.1.42:8797 0.0.0.0:*';
    assert.deepEqual(parseKonsoleRelayListener(ss), {
      host: '192.168.1.42',
      port: 8797,
      url: 'http://192.168.1.42:8797',
      loopbackOnly: false,
      wildcardExposed: false,
      discovery: 'ss-port',
    });
  });

  it('ignores malformed local addresses and out-of-range ports', () => {
    const ss = [
      'LISTEN 0 128 :8797 0.0.0.0:* users:(("bad",pid=10,fd=3))',
      'LISTEN 0 128 127.0.0.1:0 0.0.0.0:* users:(("bad",pid=10,fd=4))',
      'LISTEN 0 128 127.0.0.1:70000 0.0.0.0:* users:(("bad",pid=10,fd=5))',
      'LISTEN 0 128 127.0.0.1:abc 0.0.0.0:* users:(("bad",pid=10,fd=6))',
    ].join('\n');

    assert.deepEqual(parseKonsoleRelayListener(ss, 10, 8797), {
      host: null,
      port: 8797,
      url: null,
      loopbackOnly: false,
      wildcardExposed: false,
      discovery: 'none',
    });
  });
});

describe('scoreKonsoleRelayPosture', () => {
  const fullPassInput = () => ({
    systemd: {
      active: true,
      hardening: {
        noNewPrivileges: true,
        privateTmp: true,
        umask: '0077',
        memoryMax: '256M',
      },
    },
    listener: {
      host: '127.0.0.1',
      port: 8797,
      loopbackOnly: true,
      wildcardExposed: false,
    },
    health: { ok: true, statusCode: 200 },
    permissions: {
      confDir: { exists: true, mode: '0700' },
      tokenFile: { exists: true, mode: '0600', size: 64 },
      auditFile: { exists: true, mode: '0600', size: 1024 },
    },
    backupExcluded: true,
  });

  it('awards 100 / grade A with zero advisories when all 7 checks pass', () => {
    const res = scoreKonsoleRelayPosture(fullPassInput());
    assert.equal(res.score, 100);
    assert.equal(res.grade, 'A');
    assert.equal(res.checks.length, 7);
    assert.equal(res.checks.reduce((sum, c) => sum + c.weight, 0), 100);
    assert.ok(res.checks.every((c) => c.passed === true));
    assert.deepEqual(res.advisories, []);
  });

  it('defaults to score 25 / grade D when called with no arguments', () => {
    const res = scoreKonsoleRelayPosture();
    assert.equal(res.score, 25); // audit_mode (10) + cloud_backup_excluded (15)
    assert.equal(res.grade, 'D');
    assert.deepEqual(
      res.checks.filter((c) => c.passed).map((c) => c.id),
      ['audit_mode', 'cloud_backup_excluded'],
    );
    assert.deepEqual(
      res.advisories.map((a) => a.code),
      ['TOKEN_PERMS'],
    );
  });

  it('emits WILDCARD_BIND, TOKEN_PERMS, CLOUD_BACKUP_LEAK, and MAINTENANCE_WINDOW_CUTOVER advisories', () => {
    const res = scoreKonsoleRelayPosture({
      systemd: {
        active: true,
        hardening: {
          noNewPrivileges: true,
          privateTmp: true,
          umask: '0077',
          memoryMax: 'infinity', // fails hardening
        },
      },
      listener: { host: '0.0.0.0', port: 8797, loopbackOnly: false, wildcardExposed: true },
      health: { ok: false, statusCode: 0 },
      permissions: {
        confDir: { exists: true, mode: '0755' },
        tokenFile: { exists: true, mode: '0644', size: 32 },
        auditFile: { exists: true, mode: '0644', size: 128 },
      },
      backupExcluded: false,
    });

    assert.equal(res.score, 0);
    assert.equal(res.grade, 'D');
    assert.deepEqual(
      res.advisories.map((a) => a.code),
      ['WILDCARD_BIND', 'TOKEN_PERMS', 'CLOUD_BACKUP_LEAK', 'MAINTENANCE_WINDOW_CUTOVER'],
    );
    assert.equal(res.advisories.find((a) => a.code === 'MAINTENANCE_WINDOW_CUTOVER').severity, 'info');
  });

  it('does not emit MAINTENANCE_WINDOW_CUTOVER when systemd is inactive', () => {
    const input = fullPassInput();
    input.systemd.active = false;
    input.systemd.hardening = {};
    const res = scoreKonsoleRelayPosture(input);
    assert.equal(res.score, 85);
    assert.equal(res.grade, 'B');
    assert.deepEqual(res.advisories, []);
  });

  it('computes grade boundaries accurately (A >= 90, B >= 80, C >= 65, D < 65)', () => {
    // 90 -> A (fail conf_mode = -10)
    const a90 = fullPassInput();
    a90.permissions.confDir.mode = '0755';
    assert.equal(scoreKonsoleRelayPosture(a90).score, 90);
    assert.equal(scoreKonsoleRelayPosture(a90).grade, 'A');

    // 85 -> B (fail systemd_hardening = -15)
    const b85 = fullPassInput();
    b85.systemd.hardening.umask = '0022';
    assert.equal(scoreKonsoleRelayPosture(b85).score, 85);
    assert.equal(scoreKonsoleRelayPosture(b85).grade, 'B');

    // 80 -> B (fail loopback_bind = -20)
    const b80 = fullPassInput();
    b80.listener.loopbackOnly = false;
    assert.equal(scoreKonsoleRelayPosture(b80).score, 80);
    assert.equal(scoreKonsoleRelayPosture(b80).grade, 'B');

    // 65 -> C (fail loopback_bind -20 and health_ok -15)
    const c65 = fullPassInput();
    c65.listener.loopbackOnly = false;
    c65.health.ok = false;
    assert.equal(scoreKonsoleRelayPosture(c65).score, 65);
    assert.equal(scoreKonsoleRelayPosture(c65).grade, 'C');

    // 60 -> D (fail loopback_bind -20, conf_mode -10, audit_mode -10)
    const d60 = fullPassInput();
    d60.listener.loopbackOnly = false;
    d60.permissions.confDir.mode = '0755';
    d60.permissions.auditFile.mode = '0644';
    assert.equal(scoreKonsoleRelayPosture(d60).score, 60);
    assert.equal(scoreKonsoleRelayPosture(d60).grade, 'D');
  });

  it('passes audit_mode when audit.log does not exist yet', () => {
    const input = fullPassInput();
    input.permissions.auditFile = { exists: false, mode: null };
    const res = scoreKonsoleRelayPosture(input);
    const auditCheck = res.checks.find((c) => c.id === 'audit_mode');
    assert.equal(auditCheck.passed, true);
    assert.equal(auditCheck.detail, 'No audit.log created yet');
  });
});

describe('synthesizeMaintenanceChecklist', () => {
  it('returns 5 ordered steps and detects pendingCutover from advisories', () => {
    const noCutover = synthesizeMaintenanceChecklist();
    assert.equal(noCutover.pendingCutover, false);
    assert.equal(noCutover.steps.length, 5);
    assert.deepEqual(
      noCutover.steps.map((s) => s.step),
      [1, 2, 3, 4, 5],
    );

    const withCutover = synthesizeMaintenanceChecklist({
      advisories: [{ code: 'MAINTENANCE_WINDOW_CUTOVER', severity: 'info' }],
    });
    assert.equal(withCutover.pendingCutover, true);
    assert.equal(withCutover.steps.length, 5);
  });
});

describe('synthesizeKonsoleRelayStatus', () => {
  it('synthesizes live status, computes memory MB, and redacts home paths & secrets', () => {
    const status = synthesizeKonsoleRelayStatus({
      systemd: {
        available: true,
        active: true,
        activeState: 'active',
        subState: 'running',
        unitFileState: 'enabled',
        pid: 1337,
        tasks: 4,
        startedAt: '2026-12-10T00:00:00Z',
        memoryCurrentBytes: 15 * 1024 * 1024 + 512 * 1024, // 15.5 MB
        memoryPeakBytes: 0,
        fragmentPath: '/home/demo/.config/systemd/user/konsole-relay.service',
        hardening: {
          noNewPrivileges: true,
          privateTmp: true,
          umask: '0077',
          memoryMax: '128M',
        },
      },
      listener: {
        host: '127.0.0.1',
        port: 8797,
        url: 'http://127.0.0.1:8797',
        loopbackOnly: true,
        wildcardExposed: false,
        discovery: 'ss-pid',
      },
      health: { ok: true, statusCode: 200, latencyMs: 3.2 },
      permissions: {
        confDir: { path: '/home/demo/.config/konsole-relay', exists: true, mode: '0700' },
        tokenFile: { path: '/home/demo/.config/konsole-relay/token', exists: true, mode: '0600', size: 64 },
        auditFile: { path: '/home/demo/.config/konsole-relay/audit.log', exists: true, mode: '0600', size: 256 },
      },
      backupExcluded: true,
      konsoleSessions: 3,
    });

    assert.equal(status.schemaVersion, KONSOLE_RELAY_SCHEMA_VERSION);
    assert.equal(status.mode, 'loopback-live');
    assert.equal(status.readOnly, true);
    assert.equal(Number.isNaN(Date.parse(status.checkedAt)), false);
    assert.equal(status.active, true);
    assert.equal(status.port, 8797);
    assert.equal(status.konsoleSessions, 3);
    assert.equal(status.systemd.memoryCurrentMb, 15.5);
    assert.equal(status.systemd.memoryPeakMb, 0);
    assert.equal(status.systemd.fragmentPath, '~/.config/systemd/user/konsole-relay.service');
    assert.equal(status.permissions.confDir.path, '~/.config/konsole-relay');
    assert.equal(status.permissions.tokenFile.path, '~/.config/konsole-relay/token');
    assert.equal(status.posture.score, 100);
    assert.equal(status.posture.grade, 'A');
    assert.equal(status.maintenanceChecklist.pendingCutover, false);
    assert.equal(status.cliPresets.length, KONSOLE_RELAY_CLI_PRESETS.length);
  });

  it('marks active true if health.ok is true even when systemd.active is false', () => {
    const status = synthesizeKonsoleRelayStatus({
      systemd: { active: false },
      health: { ok: true, statusCode: 200 },
      konsoleSessions: 0,
    });
    assert.equal(status.active, true);
    assert.equal(status.konsoleSessions, 0);
    assert.equal(status.systemd.memoryCurrentMb, null);
    assert.equal(status.systemd.memoryPeakMb, null);
  });

  it('normalizes missing arguments and non-numeric konsoleSessions cleanly', () => {
    const status = synthesizeKonsoleRelayStatus({ konsoleSessions: '3' });
    assert.equal(status.active, false);
    assert.equal(status.konsoleSessions, null);
    assert.equal(status.systemd.activeState, 'unavailable');
    assert.equal(status.listener.discovery, 'none');
    assert.equal(status.health.statusCode, 0);
    assert.equal(status.health.latencyMs, null);
  });
});

describe('buildOfflineKonsoleRelaySnapshot', () => {
  it('returns deterministic offline-fallback snapshot with no leaked home paths', () => {
    const snap = buildOfflineKonsoleRelaySnapshot();
    assert.equal(snap.schemaVersion, KONSOLE_RELAY_SCHEMA_VERSION);
    assert.equal(snap.mode, 'offline-fallback');
    assert.equal(snap.readOnly, true);
    assert.equal(snap.active, false);
    assert.equal(snap.unit, KONSOLE_RELAY_UNIT);
    assert.equal(snap.port, KONSOLE_RELAY_DEFAULT_PORT);
    assert.equal(Number.isNaN(Date.parse(snap.checkedAt)), false);

    assert.equal(snap.systemd.available, false);
    assert.equal(snap.systemd.activeState, 'offline');
    assert.equal(snap.systemd.subState, 'unprobed');
    assert.equal(snap.listener.host, '127.0.0.1');
    assert.equal(snap.listener.url, 'http://127.0.0.1:8797');
    assert.equal(snap.listener.loopbackOnly, true);
    assert.equal(snap.listener.discovery, 'offline');

    assert.equal(snap.systemd.fragmentPath, '~/.config/systemd/user/konsole-relay.service');
    assert.equal(snap.permissions.confDir.path, '~/.config/konsole-relay');
    assert.equal(snap.permissions.tokenFile.path, '~/.config/konsole-relay/token');
    assert.equal(snap.permissions.auditFile.path, '~/.config/konsole-relay/audit.log');
    assert.equal(snap.permissions.confDir.exists, false);
    assert.equal(snap.permissions.tokenFile.exists, false);
    assert.equal(snap.permissions.auditFile.exists, false);
    assert.equal(snap.posture.score, 25);
    assert.equal(snap.posture.grade, 'D');
    assert.equal(snap.maintenanceChecklist.pendingCutover, false);
    assert.equal(snap.cliPresets, KONSOLE_RELAY_CLI_PRESETS);

    const serialized = JSON.stringify(snap);
    assert.equal(
      /(?<![A-Za-z0-9._:-])\/(?:home|Users)\/(?!\.config\b)[A-Za-z0-9._-]+(?=\/|$)/.test(serialized),
      false,
    );
  });
});

describe('parseKonsoleDeepLink & buildKonsoleDeepLink', () => {
  it('parses truthy runbook deep-link values case-insensitively', () => {
    assert.deepEqual(parseKonsoleDeepLink('?runbook=1'), { runbook: true });
    assert.deepEqual(parseKonsoleDeepLink('runbook=true'), { runbook: true });
    assert.deepEqual(parseKonsoleDeepLink('?tab=audit&runbook=OPEN'), { runbook: true });
    assert.deepEqual(parseKonsoleDeepLink('?runbook=TrUe'), { runbook: true });
  });

  it('returns runbook: false for falsy, unknown, empty, or nullish search strings', () => {
    for (const input of ['', null, undefined, '?runbook=0', '?runbook=false', '?runbook=yes', '?other=1']) {
      assert.deepEqual(parseKonsoleDeepLink(input), { runbook: false });
    }
  });

  it('builds deep links with and without runbook option and round-trips cleanly', () => {
    const plain = buildKonsoleDeepLink('https://zoth.nullai.tech', '/tools/konsole-relay');
    assert.equal(plain, 'https://zoth.nullai.tech/tools/konsole-relay');

    const withRunbook = buildKonsoleDeepLink('https://zoth.nullai.tech', '/tools/konsole-relay', {
      runbook: true,
    });
    assert.equal(withRunbook, 'https://zoth.nullai.tech/tools/konsole-relay?runbook=1');

    const parsed = parseKonsoleDeepLink(new URL(withRunbook).search);
    assert.deepEqual(parsed, { runbook: true });

    const falsyOpts = buildKonsoleDeepLink('', '/tools/konsole-relay', { runbook: false });
    assert.equal(falsyOpts, '/tools/konsole-relay');
  });
});

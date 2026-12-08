import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  VERSION,
  MACROS,
  CURATED_PRESETS,
  parseField,
  parseCron,
  isDayMatch,
  humanizeCron,
  getNextRuns,
  calculateHeatmap,
  toggleHourInExpression,
  transpileCron,
  buildExportBundle,
  auditDst,
  auditFleet,
} from '../src/utils/cronRhythmEngine.js';

describe('constants and presets', () => {
  it('exports VERSION and valid MACROS', () => {
    assert.equal(VERSION, '2.6.0');
    assert.deepEqual(Object.keys(MACROS).sort(), [
      '@annually',
      '@daily',
      '@hourly',
      '@midnight',
      '@monthly',
      '@weekly',
      '@yearly',
    ]);
    for (const [macro, expanded] of Object.entries(MACROS)) {
      const ast = parseCron(macro);
      assert.equal(ast.isValid, true, `Macro ${macro} should parse`);
      assert.equal(ast.expandedExpression, expanded);
    }
  });

  it('exports CURATED_PRESETS with unique IDs and valid cron expressions', () => {
    assert.ok(Array.isArray(CURATED_PRESETS) && CURATED_PRESETS.length >= 10);
    const ids = new Set();
    for (const preset of CURATED_PRESETS) {
      assert.ok(preset.id && !ids.has(preset.id), `Duplicate or empty preset id: ${preset.id}`);
      ids.add(preset.id);
      assert.ok(preset.category && preset.label && preset.desc);
      const ast = parseCron(preset.cron);
      assert.equal(ast.isValid, true, `Preset ${preset.id} (${preset.cron}) should be valid`);
      assert.ok(!humanizeCron(ast).startsWith('Invalid'), `Preset ${preset.id} should humanize`);
    }
  });
});

describe('parseField', () => {
  it('parses wildcards, question marks, lists, ranges, and steps', () => {
    const wild = parseField('*', 0, 5, 'test');
    assert.deepEqual(wild, { isValid: true, values: [0, 1, 2, 3, 4, 5], isWildcard: true, isQuestion: false });

    const q = parseField('?', 1, 4, 'test');
    assert.deepEqual(q, { isValid: true, values: [1, 2, 3, 4], isWildcard: false, isQuestion: true });

    const list = parseField('15, 5, 15, 1', 0, 59, 'minute');
    assert.equal(list.isValid, true);
    assert.deepEqual(list.values, [1, 5, 15]);

    const steppedWild = parseField('*/15', 0, 59, 'minute');
    assert.deepEqual(steppedWild.values, [0, 15, 30, 45]);

    const steppedRange = parseField('10-30/10', 0, 59, 'minute');
    assert.deepEqual(steppedRange.values, [10, 20, 30]);

    const steppedStart = parseField('10/20', 0, 59, 'minute');
    assert.deepEqual(steppedStart.values, [10, 30, 50]);
  });

  it('handles named maps and day-of-week Sunday normalization (0 and 7)', () => {
    const dowMap = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };

    const sun7 = parseField('7', 0, 6, 'day_of_week', dowMap, true);
    assert.equal(sun7.isValid, true);
    assert.deepEqual(sun7.values, [0]);

    const wrapEndZero = parseField('5-0', 0, 6, 'day_of_week', dowMap, true);
    assert.equal(wrapEndZero.isValid, true);
    assert.deepEqual(wrapEndZero.values, [0, 5, 6]);

    const wrapEndSeven = parseField('FRI-7', 0, 6, 'day_of_week', dowMap, true);
    assert.equal(wrapEndSeven.isValid, true);
    assert.deepEqual(wrapEndSeven.values, [0, 5, 6]);

    const startSeven = parseField('7-2', 0, 6, 'day_of_week', dowMap, true);
    assert.equal(startSeven.isValid, true);
    assert.deepEqual(startSeven.values, [0, 1, 2]);

    const stepFromSeven = parseField('7/2', 0, 6, 'day_of_week', dowMap, true);
    assert.equal(stepFromSeven.isValid, true);
    assert.deepEqual(stepFromSeven.values, [0, 2, 4, 6]);
  });

  it('rejects malformed, out-of-bounds, and extreme step inputs', () => {
    const invalidCases = [
      ['', 0, 59],
      ['   ', 0, 59],
      ['1,,2', 0, 59],
      ['*/2/3', 0, 59],
      ['*/0', 0, 59],
      ['*/-2', 0, 59],
      ['*/abc', 0, 59],
      ['*/1001', 0, 59],
      ['10-5', 0, 59],
      ['1-', 0, 59],
      ['-5', 0, 59],
      ['1-2-3', 0, 59],
      ['60', 0, 59],
      ['-1', 0, 59],
      ['0', 1, 31],
      ['FOO', 1, 12],
    ];
    for (const [fieldStr, minVal, maxVal] of invalidCases) {
      const res = parseField(fieldStr, minVal, maxVal, 'field');
      assert.equal(res.isValid, false, `Expected '${fieldStr}' in [${minVal}, ${maxVal}] to fail`);
      assert.ok(typeof res.error === 'string' && res.error.length > 0);
    }

    const dowOutOfBounds = parseField('8', 0, 6, 'day_of_week', null, true);
    assert.equal(dowOutOfBounds.isValid, false);
  });
});

describe('parseCron', () => {
  it('parses 5-field, 6-field, and 7-field expressions', () => {
    const five = parseCron('30 4 * * 1-5');
    assert.equal(five.isValid, true);
    assert.equal(five.hasSeconds, false);
    assert.equal(five.fieldCount, 5);
    assert.deepEqual(five.fields.second, [0]);
    assert.deepEqual(five.fields.minute, [30]);
    assert.deepEqual(five.fields.hour, [4]);
    assert.deepEqual(five.fields.dow, [1, 2, 3, 4, 5]);
    assert.equal(five.fields.year, null);
    assert.equal(five.domWildcard, true);
    assert.equal(five.dowWildcard, false);

    const six = parseCron('*/15 0 12 * JAN,DEC *');
    assert.equal(six.isValid, true);
    assert.equal(six.hasSeconds, true);
    assert.equal(six.fieldCount, 6);
    assert.deepEqual(six.fields.second, [0, 15, 30, 45]);
    assert.deepEqual(six.fields.month, [1, 12]);

    const seven = parseCron('0 30 8 ? * MON-FRI 2026-2028');
    assert.equal(seven.isValid, true);
    assert.equal(seven.hasSeconds, true);
    assert.equal(seven.fieldCount, 7);
    assert.equal(seven.domWildcard, true);
    assert.equal(seven.dowWildcard, false);
    assert.deepEqual(seven.fields.year, [2026, 2027, 2028]);

    const sevenWildYear = parseCron('0 0 12 * * ? *');
    assert.equal(sevenWildYear.isValid, true);
    assert.equal(sevenWildYear.fields.year, null);
  });

  it('parses @reboot and case-insensitive macros', () => {
    const reboot = parseCron('  @REBOOT  ');
    assert.equal(reboot.isValid, true);
    assert.equal(reboot.isReboot, true);
    assert.equal(reboot.expression, '@reboot');
    assert.equal(reboot.fieldCount, 1);

    const hourly = parseCron('@HOURLY');
    assert.equal(hourly.isValid, true);
    assert.equal(hourly.isReboot, false);
    assert.equal(hourly.expandedExpression, '0 * * * *');
  });

  it('rejects invalid expressions and boundary violations', () => {
    assert.equal(parseCron('').isValid, false);
    assert.equal(parseCron(null).isValid, false);
    assert.equal(parseCron(undefined).isValid, false);
    assert.equal(parseCron('* * * *').isValid, false);
    assert.equal(parseCron('* * * * * * * *').isValid, false);
    assert.equal(parseCron('*'.repeat(513)).isValid, false);
    assert.equal(parseCron('60 * * * *').isValid, false);
    assert.equal(parseCron('0 24 * * *').isValid, false);
    assert.equal(parseCron('0 0 32 * *').isValid, false);
    assert.equal(parseCron('0 0 * 13 *').isValid, false);
    assert.equal(parseCron('0 0 12 * * * 1969').isValid, false);
    assert.equal(parseCron('0 0 12 * * * 2100').isValid, false);
  });
});

describe('isDayMatch', () => {
  it('enforces calendar validity including leap years', () => {
    const feb29 = parseCron('0 0 29 2 *');
    assert.equal(isDayMatch(2024, 2, 29, feb29), true);
    assert.equal(isDayMatch(2025, 2, 29, feb29), false);
    assert.equal(isDayMatch(2026, 4, 31, parseCron('0 0 * * *')), false);
    assert.equal(isDayMatch(2026, 1, 0, parseCron('0 0 * * *')), false);
  });

  it('applies POSIX OR semantics when both DOM and DOW are restricted', () => {
    const ast = parseCron('0 0 13 * 5'); // 13th OR Friday
    assert.equal(isDayMatch(2026, 1, 13, ast), true);  // Tuesday the 13th
    assert.equal(isDayMatch(2026, 1, 2, ast), true);   // Friday the 2nd
    assert.equal(isDayMatch(2026, 2, 13, ast), true);  // Friday the 13th
    assert.equal(isDayMatch(2026, 1, 14, ast), false); // Wednesday the 14th
  });

  it('respects single-dimension restrictions and wildcards', () => {
    assert.equal(isDayMatch(2026, 6, 15, parseCron('0 0 * * *')), true);
    assert.equal(isDayMatch(2026, 6, 15, parseCron('0 0 15 * *')), true);
    assert.equal(isDayMatch(2026, 6, 16, parseCron('0 0 15 * *')), false);
    assert.equal(isDayMatch(2026, 1, 2, parseCron('0 0 * * FRI')), true);
    assert.equal(isDayMatch(2026, 1, 3, parseCron('0 0 * * FRI')), false);
  });
});

describe('humanizeCron', () => {
  it('formats common patterns, 12/24h times, weekdays, weekends, POSIX OR, and months', () => {
    assert.equal(humanizeCron('* * * * *'), 'Every minute, every day.');
    assert.equal(humanizeCron('*/5 * * * *'), 'Every 5 minutes, every day.');
    assert.equal(humanizeCron('0 */4 * * *'), 'Every 4 hours on the hour, every day.');
    assert.equal(humanizeCron('@hourly'), 'Every hour on the hour, every day.');
    assert.equal(humanizeCron('0 0 * * *'), 'At 00:00 (12:00 AM), every day.');
    assert.equal(humanizeCron('30 12 * * *'), 'At 12:30 (12:30 PM), every day.');
    assert.equal(humanizeCron('15 17 * * 1-5'), 'At 17:15 (5:15 PM), on Monday through Friday.');
    assert.equal(humanizeCron('0 9 * * 0,6'), 'At 09:00 (9:00 AM), on weekends (Saturday and Sunday).');
    assert.equal(humanizeCron('@reboot'), 'Runs once at system startup (@reboot).');

    const posixOr = humanizeCron('0 0 13 * 5');
    assert.match(posixOr, /on day-of-month 13 OR on Friday \(POSIX OR\)/);

    const leap = humanizeCron(parseCron('0 0 29 2 *'));
    assert.equal(leap, 'At 00:00 (12:00 AM), on day 29 of the month, in Feb.');

    const steppedOffset = humanizeCron('15,45 9-17 * * 1-5');
    assert.equal(steppedOffset, 'At minute 15-59/30 during hour 9-17, on Monday through Friday.');

    const irregularList = humanizeCron('5,17,42 9-17 * * 1-5');
    assert.equal(irregularList, 'At minute 5,17,42 during hour 9-17, on Monday through Friday.');
  });

  it('handles invalid inputs safely', () => {
    assert.match(humanizeCron('not a cron'), /^Invalid cron expression:/);
    assert.match(humanizeCron(null), /^Invalid cron expression:/);
  });
});

describe('getNextRuns', () => {
  it('computes exact deterministic UTC schedules strictly after startDate', () => {
    const start = new Date('2026-01-01T00:00:00.000Z');
    const runs = getNextRuns('*/15 * * * *', { count: 4, startDate: start, timezone: 'UTC' });
    assert.deepEqual(
      runs.map((d) => d.toISOString()),
      [
        '2026-01-01T00:15:00.000Z',
        '2026-01-01T00:30:00.000Z',
        '2026-01-01T00:45:00.000Z',
        '2026-01-01T01:00:00.000Z',
      ],
    );
  });

  it('handles leap day, POSIX OR, year rollover, and 7-field year filters', () => {
    const leapRuns = getNextRuns('0 0 29 2 *', {
      count: 3,
      startDate: new Date('2025-01-01T00:00:00.000Z'),
      timezone: 'UTC',
    });
    assert.deepEqual(
      leapRuns.map((d) => d.toISOString()),
      [
        '2028-02-29T00:00:00.000Z',
        '2032-02-29T00:00:00.000Z',
        '2036-02-29T00:00:00.000Z',
      ],
    );

    const posixRuns = getNextRuns('0 0 13 * 5', {
      count: 4,
      startDate: new Date('2026-01-01T00:00:00.000Z'),
      timezone: 'UTC',
    });
    assert.deepEqual(
      posixRuns.map((d) => d.toISOString()),
      [
        '2026-01-02T00:00:00.000Z', // Fri
        '2026-01-09T00:00:00.000Z', // Fri
        '2026-01-13T00:00:00.000Z', // Tue 13th
        '2026-01-16T00:00:00.000Z', // Fri
      ],
    );

    const rollover = getNextRuns('59 23 31 12 *', {
      count: 2,
      startDate: new Date('2025-12-31T23:58:00.000Z'),
      timezone: 'UTC',
    });
    assert.deepEqual(
      rollover.map((d) => d.toISOString()),
      ['2025-12-31T23:59:00.000Z', '2026-12-31T23:59:00.000Z'],
    );

    const boundedYears = getNextRuns('0 0 12 1 1 * 2027,2029', {
      count: 5,
      startDate: new Date('2026-01-01T00:00:00.000Z'),
      timezone: 'UTC',
    });
    assert.deepEqual(
      boundedYears.map((d) => d.toISOString()),
      ['2027-01-01T12:00:00.000Z', '2029-01-01T12:00:00.000Z'],
    );
  });

  it('clamps count, supports numeric shorthand, AST input, LOCAL mode, and impossible/invalid schedules', () => {
    const start = new Date('2026-05-01T00:00:00.000Z');
    const maxClamped = getNextRuns('* * * * *', { count: 999, startDate: start, timezone: 'UTC' });
    assert.equal(maxClamped.length, 50);

    const minClamped = getNextRuns('* * * * *', { count: -10, startDate: start, timezone: 'UTC' });
    assert.equal(minClamped.length, 1);

    const numericOpt = getNextRuns(parseCron('*/5 * * * *'), 3);
    assert.equal(numericOpt.length, 3);

    const localRuns = getNextRuns('0 12 * * *', { count: 2, startDate: start, timezone: 'LOCAL' });
    assert.equal(localRuns.length, 2);
    assert.ok(localRuns[0].getTime() > start.getTime());
    assert.ok(localRuns[1].getTime() > localRuns[0].getTime());

    assert.deepEqual(getNextRuns('0 0 31 2 *', { count: 3, startDate: start, timezone: 'UTC' }), []);
    assert.deepEqual(getNextRuns('@reboot', { count: 3, startDate: start, timezone: 'UTC' }), []);
    assert.deepEqual(getNextRuns('invalid', { count: 3, startDate: start, timezone: 'UTC' }), []);
  });
});

describe('calculateHeatmap', () => {
  it('returns accurate 7x24 matrix, totals, peak hour, and active hours', () => {
    const weekday = calculateHeatmap('*/15 9-10 * * 1-5');
    assert.equal(weekday.matrix.length, 7);
    for (const row of weekday.matrix) assert.equal(row.length, 24);
    assert.equal(weekday.total_runs_per_week, 40);
    assert.equal(weekday.peak_hour, 9);
    assert.deepEqual(weekday.active_hours, [9, 10]);

    // Rows 0..4 are Mon..Fri; rows 5..6 are Sat..Sun
    for (let r = 0; r < 5; r++) {
      assert.deepEqual(weekday.matrix[r][9], { execution_count: 4, active: true });
      assert.deepEqual(weekday.matrix[r][10], { execution_count: 4, active: true });
      assert.deepEqual(weekday.matrix[r][8], { execution_count: 0, active: false });
    }
    for (let r = 5; r < 7; r++) {
      assert.deepEqual(weekday.matrix[r][9], { execution_count: 0, active: false });
    }
  });

  it('handles fractional month/DOM schedules, POSIX OR, and invalid/@reboot expressions', () => {
    const domFractional = calculateHeatmap('0 12 1-5 * *');
    assert.equal(domFractional.matrix[0][12].active, true);
    assert.equal(domFractional.matrix[0][12].execution_count, 0.16);
    assert.equal(domFractional.peak_hour, 12);

    const ultraRare = calculateHeatmap('0 12 1 1 *');
    assert.equal(ultraRare.matrix[0][12].active, true);
    assert.equal(ultraRare.matrix[0][12].execution_count, 0);

    const posixOr = calculateHeatmap('0 6 13 * 5');
    // Friday is index 4 in [1,2,3,4,5,6,0]
    assert.equal(posixOr.matrix[4][6].execution_count, 1);
    assert.ok(posixOr.matrix[0][6].execution_count > 0 && posixOr.matrix[0][6].execution_count < 1);

    for (const bad of ['invalid', '@reboot', null]) {
      const hm = calculateHeatmap(bad);
      assert.equal(hm.total_runs_per_week, 0);
      assert.equal(hm.peak_hour, 0);
      assert.deepEqual(hm.active_hours, []);
      assert.equal(hm.matrix.length, 7);
    }
  });
});

describe('toggleHourInExpression', () => {
  it('adds, compacts, and removes hours while refusing to leave zero active hours', () => {
    assert.equal(toggleHourInExpression('0 9 * * *', 10), '0 9-10 * * *');
    assert.equal(toggleHourInExpression('0 9-11 * * *', 10), '0 9,11 * * *');
    assert.equal(toggleHourInExpression('0 9 * * *', 9), '0 9 * * *');
    assert.equal(toggleHourInExpression('0 * * * *', 0), '0 1-23 * * *');
    assert.equal(toggleHourInExpression('@reboot', 5), '@reboot');
    assert.equal(toggleHourInExpression('bad cron', 5), 'bad cron');
  });
});

describe('transpileCron', () => {
  it('transpiles systemd timers including steps, weekdays, weekends, POSIX OR warning, and @reboot', () => {
    const weekday = transpileCron('30 4 * * 1-5', 'systemd');
    assert.equal(weekday.onCalendar, 'OnCalendar=Mon..Fri *-*-* 04:30:00');
    assert.deepEqual(weekday.warnings, []);
    assert.match(weekday.syntax, /\[Timer\]/);

    const weekend = transpileCron('0 8 * * 0,6', 'systemd');
    assert.equal(weekend.onCalendar, 'OnCalendar=Sat,Sun *-*-* 08:00:00');

    const stepped = transpileCron('*/5 * * * *', 'systemd');
    assert.equal(stepped.onCalendar, 'OnCalendar=*-*-* *:00/5:00');

    const posixOr = transpileCron('0 0 13 * 5', 'systemd');
    assert.equal(posixOr.warnings.length, 1);
    assert.match(posixOr.warnings[0], /POSIX cron combines Day-of-Month and Day-of-Week with OR/);

    const reboot = transpileCron('@reboot', 'systemd');
    assert.equal(reboot.onCalendar, 'OnBootSec=0');
    assert.match(reboot.syntax, /OnBootSec=0/);
  });

  it('transpiles unix/crontab, kubernetes, github, eventbridge, and quartz targets', () => {
    const unix = transpileCron('*/10 * * * *', 'unix');
    assert.match(unix.syntax, new RegExp(`# CronRhythm Studio v${VERSION}`));
    assert.match(unix.syntax, /\*\/10 \* \* \* \*/);

    const crontab = transpileCron('*/10 * * * *', 'crontab');
    assert.equal(crontab.syntax, unix.syntax);

    const k8s = transpileCron('0 2 * * *', 'kubernetes');
    assert.match(k8s.syntax, /kind: CronJob/);
    assert.match(k8s.syntax, /schedule: "0 2 \* \* \*"/);
    assert.equal(transpileCron('@reboot', 'kubernetes').warnings.length, 1);

    const gh = transpileCron('*/15 * * * *', 'github');
    assert.match(gh.syntax, /cron: '\*\/15 \* \* \* \*'/);
    assert.ok(gh.warnings.some((w) => w.includes('UTC')));
    assert.ok(transpileCron('@reboot', 'github').warnings.some((w) => w.includes('@reboot')));

    assert.equal(transpileCron('0 9 * * 1-5', 'eventbridge').syntax, 'cron(0 9 ? * MON-FRI *)');
    assert.equal(transpileCron('0 9 15 * *', 'eventbridge').syntax, 'cron(0 9 15 * ? *)');
    const ebConflict = transpileCron('0 0 13 * 5', 'eventbridge');
    assert.equal(ebConflict.syntax, 'cron(0 0 13 * ? *)');
    assert.equal(ebConflict.warnings.length, 1);
    const ebReboot = transpileCron('@reboot', 'eventbridge');
    assert.equal(ebReboot.syntax, 'cron(0 0 1 1 ? 2099)');
    assert.equal(ebReboot.warnings.length, 1);

    assert.equal(transpileCron('*/15 0 12 * * *', 'quartz').syntax, '*/15 0 12 * * ? *');
    assert.equal(transpileCron('0 9 * * 1-5', 'quartz').syntax, '0 0 9 ? * MON-FRI *');
    const qConflict = transpileCron('0 0 13 * 5', 'quartz');
    assert.equal(qConflict.syntax, '0 0 0 13 * ? *');
    assert.equal(qConflict.warnings.length, 1);
    const qReboot = transpileCron('@reboot', 'quartz');
    assert.equal(qReboot.syntax, '0 0 0 1 1 ? *');
    assert.equal(qReboot.warnings.length, 1);
  });

  it('returns structured error output for invalid expressions', () => {
    const res = transpileCron('bad expr', 'systemd');
    assert.match(res.syntax, /^# Invalid cron expression/);
    assert.equal(res.warnings.length, 1);
  });
});

describe('buildExportBundle', () => {
  it('generates sanitized systemd timer, service, crontab, and combined bundle', () => {
    const bundle = buildExportBundle('30 4 * * 1-5', {
      name: '  Nightly ETL!!  ',
      command: '/opt/bin/run\n--seal',
      tz: 'America/New_York;rm -rf /',
    });
    assert.equal(bundle.isValid, true);
    assert.equal(bundle.name, 'nightly-etl');
    assert.match(bundle.timer_unit, /Unit=nightly-etl\.service/);
    assert.match(bundle.service_unit, /ExecStart=\/opt\/bin\/run --seal/);
    assert.match(bundle.service_unit, /Environment=TZ=America\/New_Yorkrm-rf\//);
    assert.match(bundle.crontab_entry, /CRON_TZ=America\/New_Yorkrm-rf\//);
    assert.match(bundle.combinedText, /# === nightly-etl\.timer ===/);
    assert.match(bundle.combinedText, /# === nightly-etl\.service ===/);
    assert.match(bundle.combinedText, /# === nightly-etl\.crontab ===/);
  });

  it('applies defaults and rejects invalid cron expressions', () => {
    const defaults = buildExportBundle('@daily');
    assert.equal(defaults.isValid, true);
    assert.equal(defaults.name, 'cron-rhythm-job');
    assert.match(defaults.service_unit, /Environment=TZ=UTC/);

    const invalid = buildExportBundle('not valid');
    assert.equal(invalid.isValid, false);
    assert.ok(invalid.error);
  });
});

describe('auditDst', () => {
  it('detects spring-forward SKIPPED_RUN and fall-back DUPLICATE_RISK in America/New_York (2026)', () => {
    const spring = auditDst('30 2 * * *', 'America/New_York', 2026);
    assert.equal(spring.risk_level, 'HIGH');
    assert.equal(spring.year, 2026);
    assert.equal(spring.anomalies.length, 1);
    assert.equal(spring.anomalies[0].type, 'SKIPPED_RUN');
    assert.equal(spring.anomalies[0].date, '2026-03-08');
    assert.equal(spring.anomalies[0].hour, 2);
    assert.equal(spring.safe_expression, '30 3 * * *');

    const fall = auditDst('30 1 * * *', 'America/New_York', 2026);
    assert.equal(fall.risk_level, 'MEDIUM');
    assert.equal(fall.anomalies.length, 1);
    assert.equal(fall.anomalies[0].type, 'DUPLICATE_RISK');
    assert.equal(fall.anomalies[0].date, '2026-11-01');
    assert.equal(fall.anomalies[0].hour, 1);
    assert.equal(fall.safe_expression, '30 2 * * *');
  });

  it('reports SAFE for non-transition hours, filtered months, and UTC/fixed zones', () => {
    const safeHour = auditDst('0 12 * * *', 'America/New_York', 2026);
    assert.equal(safeHour.risk_level, 'SAFE');
    assert.deepEqual(safeHour.anomalies, []);
    assert.equal(safeHour.safe_expression, '0 12 * * *');

    const summerOnly = auditDst('30 2 * 6 *', 'America/New_York', 2026);
    assert.equal(summerOnly.risk_level, 'SAFE');
    assert.deepEqual(summerOnly.anomalies, []);

    const utc = auditDst('30 2 * * *', 'UTC', 2026);
    assert.equal(utc.risk_level, 'SAFE');
    assert.deepEqual(utc.anomalies, []);
  });

  it('handles unknown timezones, @reboot, and invalid cron expressions', () => {
    assert.equal(auditDst('30 2 * * *', 'Invalid/Timezone', 2026).risk_level, 'UNKNOWN_TZ');
    assert.equal(auditDst('@reboot', 'America/New_York', 2026).risk_level, 'INVALID');
    assert.equal(auditDst('bad cron', 'America/New_York', 2026).risk_level, 'INVALID');
  });
});

describe('auditFleet', () => {
  it('handles empty, null, and non-colliding fleets', () => {
    const empty = auditFleet({});
    assert.deepEqual(empty, {
      job_count: 0,
      peak_concurrency: 0,
      collision_count: 0,
      top_collisions: [],
      rebalanced_jobs: {},
    });

    assert.equal(auditFleet(null).job_count, 0);

    const staggered = auditFleet({
      alpha: '5 * * * *',
      beta: '35 * * * *',
    });
    assert.equal(staggered.job_count, 2);
    assert.equal(staggered.peak_concurrency, 1);
    assert.equal(staggered.collision_count, 0);
    assert.deepEqual(staggered.top_collisions, []);
  });

  it('detects collisions deterministically and rebalances single-minute jobs', () => {
    const report = auditFleet({
      jobA: '0 * * * *',
      jobB: '0 * * * *',
      jobC: '0 * * * *',
      multi: '*/15 * * * *',
      boot: '@reboot',
      broken: 'not valid',
    });

    assert.equal(report.job_count, 6);
    // At minute 0 of every hour across 24h: jobA, jobB, jobC, and multi all fire together (concurrency 4)
    assert.equal(report.peak_concurrency, 4);
    assert.equal(report.collision_count, 24);
    assert.equal(report.top_collisions.length, 6);
    assert.equal(report.top_collisions[0].concurrency, 4);
    assert.deepEqual(report.top_collisions[0].jobs, ['jobA', 'jobB', 'jobC', 'multi']);

    assert.equal(report.rebalanced_jobs.jobA, '0 * * * *');
    assert.equal(report.rebalanced_jobs.jobB, '7 * * * *');
    assert.equal(report.rebalanced_jobs.jobC, '14 * * * *');
    assert.equal(report.rebalanced_jobs.multi, '*/15 * * * *');
    assert.equal(report.rebalanced_jobs.boot, '@reboot');
    assert.equal(report.rebalanced_jobs.broken, 'not valid');
  });
});

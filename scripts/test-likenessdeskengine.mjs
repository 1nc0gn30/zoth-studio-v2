import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as likenessDeskEngine from '../src/utils/likenessDeskEngine.js';
import {
  DEFAULT_MOUTH_ROI,
  MIN_MOUTH_WIDTH,
  MIN_MOUTH_HEIGHT,
  LIKENESS_MCP_TOOLS,
  validateMouthRoi,
  clampMouthRoi,
  formatPipelineTelemetry,
  buildSpeakCliCommand,
  buildMcpToolCall,
} from '../src/utils/likenessDeskEngine.js';

describe('likenessDeskEngine module exports and constants', () => {
  it('exports the expected public API surface', () => {
    const exportedKeys = Object.keys(likenessDeskEngine).sort();
    assert.deepEqual(exportedKeys, [
      'DEFAULT_MOUTH_ROI',
      'LIKENESS_MCP_TOOLS',
      'MIN_MOUTH_HEIGHT',
      'MIN_MOUTH_WIDTH',
      'buildMcpToolCall',
      'buildSpeakCliCommand',
      'clampMouthRoi',
      'formatPipelineTelemetry',
      'validateMouthRoi',
    ]);
  });

  it('freezes DEFAULT_MOUTH_ROI with valid normalized bounds', () => {
    assert.equal(Object.isFrozen(DEFAULT_MOUTH_ROI), true);
    assert.deepEqual(DEFAULT_MOUTH_ROI, {
      x: 0.38,
      y: 0.62,
      w: 0.24,
      h: 0.14,
    });
    assert.throws(() => {
      DEFAULT_MOUTH_ROI.x = 0.5;
    }, TypeError);

    const validation = validateMouthRoi(DEFAULT_MOUTH_ROI);
    assert.equal(validation.valid, true);
    assert.equal(validation.error, null);
    assert.deepEqual(validation.roi, DEFAULT_MOUTH_ROI);
  });

  it('defines minimum mouth ROI dimensions and frozen MCP tool list', () => {
    assert.equal(MIN_MOUTH_WIDTH, 0.04);
    assert.equal(MIN_MOUTH_HEIGHT, 0.03);
    assert.equal(Object.isFrozen(LIKENESS_MCP_TOOLS), true);
    assert.deepEqual(LIKENESS_MCP_TOOLS, [
      'likeness_status',
      'likeness_mouth_roi',
      'likeness_speak',
      'likeness_diagnostics',
    ]);
    assert.throws(() => {
      LIKENESS_MCP_TOOLS.push('extra_tool');
    }, TypeError);
  });
});

describe('validateMouthRoi', () => {
  it('accepts valid normalized ROI boxes and rounds coordinates to 4 decimals', () => {
    const input = { x: 0.12346, y: 0.23454, w: 0.34567, h: 0.12344 };
    const snapshot = { ...input };
    const res = validateMouthRoi(input);

    assert.equal(res.valid, true);
    assert.equal(res.error, null);
    assert.deepEqual(res.roi, {
      x: 0.1235,
      y: 0.2345,
      w: 0.3457,
      h: 0.1234,
    });
    assert.deepEqual(input, snapshot);
  });

  it('accepts exact boundary values including full-frame and minimum-size boxes', () => {
    const fullFrame = validateMouthRoi({ x: 0, y: 0, w: 1, h: 1 });
    assert.equal(fullFrame.valid, true);
    assert.deepEqual(fullFrame.roi, { x: 0, y: 0, w: 1, h: 1 });

    const minCorner = validateMouthRoi({
      x: 1 - MIN_MOUTH_WIDTH,
      y: 1 - MIN_MOUTH_HEIGHT,
      w: MIN_MOUTH_WIDTH,
      h: MIN_MOUTH_HEIGHT,
    });
    assert.equal(minCorner.valid, true);
    assert.deepEqual(minCorner.roi, {
      x: 0.96,
      y: 0.97,
      w: 0.04,
      h: 0.03,
    });
  });

  it('coerces numeric string coordinates when finite and within bounds', () => {
    const res = validateMouthRoi({ x: '0.25', y: '0.5', w: '0.3', h: '0.15' });
    assert.equal(res.valid, true);
    assert.deepEqual(res.roi, { x: 0.25, y: 0.5, w: 0.3, h: 0.15 });
  });

  it('tolerates minor floating-point overshoot up to 1.0001 and clamps w/h to frame edge', () => {
    const res = validateMouthRoi({ x: 0.5, y: 0.6, w: 0.50005, h: 0.40005 });
    assert.equal(res.valid, true);
    assert.equal(res.error, null);
    assert.deepEqual(res.roi, { x: 0.5, y: 0.6, w: 0.5, h: 0.4 });
  });

  it('rejects null, undefined, and non-object inputs', () => {
    for (const bad of [null, undefined, 'roi', 123, true, false]) {
      const res = validateMouthRoi(bad);
      assert.equal(res.valid, false);
      assert.equal(res.error, 'Mouth ROI object is required.');
    }
  });

  it('rejects non-finite coordinate values', () => {
    const invalidInputs = [
      [],
      {},
      { x: NaN, y: 0.2, w: 0.2, h: 0.2 },
      { x: 0.2, y: Infinity, w: 0.2, h: 0.2 },
      { x: 0.2, y: 0.2, w: -Infinity, h: 0.2 },
      { x: 0.2, y: 0.2, w: 0.2, h: 'bad' },
      { x: 0.2, y: 0.2, w: 0.2, h: undefined },
    ];
    for (const input of invalidInputs) {
      const res = validateMouthRoi(input);
      assert.equal(res.valid, false);
      assert.equal(res.error, 'All mouth ROI coordinates must be finite numbers.');
    }
  });

  it('rejects x or y outside [0, 1]', () => {
    const outOfRange = [
      { x: -0.01, y: 0.5, w: 0.2, h: 0.1 },
      { x: 0.5, y: -0.001, w: 0.2, h: 0.1 },
      { x: 1.01, y: 0.5, w: 0.2, h: 0.1 },
      { x: 0.5, y: 1.5, w: 0.2, h: 0.1 },
    ];
    for (const input of outOfRange) {
      const res = validateMouthRoi(input);
      assert.equal(res.valid, false);
      assert.equal(res.error, 'x and y must lie within [0, 1].');
    }
  });

  it('rejects width or height below minimum thresholds', () => {
    const tooSmall = [
      { x: 0.2, y: 0.2, w: 0.0399, h: 0.1 },
      { x: 0.2, y: 0.2, w: 0, h: 0.1 },
      { x: 0.2, y: 0.2, w: -0.1, h: 0.1 },
      { x: 0.2, y: 0.2, w: 0.1, h: 0.0299 },
      { x: 0.2, y: 0.2, w: 0.1, h: 0 },
      { x: 0.2, y: 0.2, w: 0.1, h: -0.05 },
    ];
    for (const input of tooSmall) {
      const res = validateMouthRoi(input);
      assert.equal(res.valid, false);
      assert.equal(
        res.error,
        `Width must be >= ${MIN_MOUTH_WIDTH} and height >= ${MIN_MOUTH_HEIGHT}.`,
      );
    }
  });

  it('rejects boxes exceeding frame bounds beyond tolerance', () => {
    const overflowBoxes = [
      { x: 0.8, y: 0.5, w: 0.25, h: 0.1 },
      { x: 0.5, y: 0.9, w: 0.2, h: 0.15 },
      { x: 0.5, y: 0.5, w: 0.5002, h: 0.2 },
      { x: 1, y: 0.5, w: 0.04, h: 0.1 },
    ];
    for (const input of overflowBoxes) {
      const res = validateMouthRoi(input);
      assert.equal(res.valid, false);
      assert.equal(
        res.error,
        'Box exceeds frame bounds (require x + w <= 1 and y + h <= 1).',
      );
    }
  });
});

describe('clampMouthRoi', () => {
  it('falls back to DEFAULT_MOUTH_ROI for missing or non-object inputs without returning the frozen ref', () => {
    for (const bad of [null, undefined, 'none', 42, false]) {
      const clamped = clampMouthRoi(bad);
      assert.deepEqual(clamped, DEFAULT_MOUTH_ROI);
      assert.notEqual(clamped, DEFAULT_MOUTH_ROI);
    }
  });

  it('falls back per-field to DEFAULT_MOUTH_ROI when individual coordinates are non-finite', () => {
    const clamped = clampMouthRoi({
      x: NaN,
      y: Infinity,
      w: 'not-a-number',
      h: undefined,
    });
    assert.deepEqual(clamped, DEFAULT_MOUTH_ROI);
  });

  it('handles null coordinate coercion as zero while keeping valid bounds', () => {
    const clamped = clampMouthRoi({ x: null, y: null, w: 0.2, h: 0.1 });
    assert.deepEqual(clamped, { x: 0, y: 0, w: 0.2, h: 0.1 });
  });

  it('clamps negative coordinates and undersized dimensions to minimums', () => {
    const input = { x: -0.5, y: -2, w: -0.3, h: 0.001 };
    const snapshot = { ...input };
    const clamped = clampMouthRoi(input);

    assert.deepEqual(clamped, {
      x: 0,
      y: 0,
      w: MIN_MOUTH_WIDTH,
      h: MIN_MOUTH_HEIGHT,
    });
    assert.deepEqual(input, snapshot);
  });

  it('clamps oversized coordinates and overflowing widths/heights into legal frame bounds', () => {
    assert.deepEqual(clampMouthRoi({ x: 5, y: 5, w: 10, h: 10 }), {
      x: 0.96,
      y: 0.97,
      w: 0.04,
      h: 0.03,
    });

    assert.deepEqual(clampMouthRoi({ x: 0.8, y: 0.9, w: 0.5, h: 0.5 }), {
      x: 0.8,
      y: 0.9,
      w: 0.2,
      h: 0.1,
    });
  });

  it('always produces a box accepted by validateMouthRoi across extreme inputs', () => {
    const samples = [
      null,
      {},
      { x: -999, y: 999, w: 0, h: 50 },
      { x: 0.99999, y: 0.99999, w: 0.99999, h: 0.99999 },
      { x: 0.3333333, y: 0.6666666, w: 0.1234567, h: 0.2345678 },
      { x: '0.15', y: '0.75', w: '0.9', h: '0.5' },
    ];

    for (const sample of samples) {
      const clamped = clampMouthRoi(sample);
      const checked = validateMouthRoi(clamped);
      assert.equal(checked.valid, true, `Expected clamped ROI to be valid for ${JSON.stringify(sample)}`);
      assert.ok(clamped.x >= 0 && clamped.x <= 1);
      assert.ok(clamped.y >= 0 && clamped.y <= 1);
      assert.ok(clamped.w >= MIN_MOUTH_WIDTH);
      assert.ok(clamped.h >= MIN_MOUTH_HEIGHT);
      assert.ok(clamped.x + clamped.w <= 1.0001);
      assert.ok(clamped.y + clamped.h <= 1.0001);
    }
  });
});

describe('formatPipelineTelemetry', () => {
  it('returns honest offline telemetry whenever offline or status is missing', () => {
    const expectedOffline = {
      online: false,
      modeLabel: 'OFFLINE',
      gpuLabel: 'Daemon Offline (:9395)',
      voiceLabel: 'Daemon Offline',
      faceLabel: 'Daemon Offline',
      egressLabel: 'Local GPU · Optional xAI Chat',
      mouth: DEFAULT_MOUTH_ROI,
      lazyGpu: true,
      chatEnabled: false,
    };

    assert.deepEqual(
      formatPipelineTelemetry({ faceGpuName: 'Demo GPU', voiceTrained: true, chat: true }, false),
      expectedOffline,
    );
    assert.deepEqual(formatPipelineTelemetry(null, true), expectedOffline);
    assert.deepEqual(formatPipelineTelemetry(undefined, true), expectedOffline);
    assert.deepEqual(formatPipelineTelemetry({}, 0), expectedOffline);
  });

  it('formats active GPU telemetry with trained voice, motion, chat model, and clamped mouth ROI', () => {
    const telemetry = formatPipelineTelemetry(
      {
        lazyGpu: false,
        mode: 'active',
        voiceTrained: true,
        voiceSeconds: 14.26,
        faceGpuName: 'Demo RTX 4090',
        motion: true,
        face: true,
        chat: true,
        chatModel: 'grok-beta-demo',
        mouth: { x: 0.9, y: 0.85, w: 0.5, h: 0.4 },
      },
      true,
    );

    assert.deepEqual(telemetry, {
      online: true,
      modeLabel: 'ACTIVE GPU',
      gpuLabel: 'Demo RTX 4090',
      voiceLabel: 'Chatterbox (14.3s)',
      faceLabel: 'Motion + Portrait (Demo RTX 4090)',
      egressLabel: 'Local GPU · xAI Chat Enabled (grok-beta-demo)',
      mouth: { x: 0.9, y: 0.85, w: 0.1, h: 0.15 },
      lazyGpu: false,
      chatEnabled: true,
    });
  });

  it('detects lazy GPU via either lazyGpu boolean or mode === "lazy_gpu"', () => {
    const byMode = formatPipelineTelemetry(
      {
        mode: 'lazy_gpu',
        voiceTrained: true,
        voiceSeconds: 8,
        face: true,
        chat: false,
      },
      true,
    );

    assert.deepEqual(byMode, {
      online: true,
      modeLabel: 'LAZY GPU PREVIEW',
      gpuLabel: 'Idle (Lazy GPU)',
      voiceLabel: 'Chatterbox (8.0s · lazy)',
      faceLabel: 'Portrait Ready (Idle (Lazy GPU))',
      egressLabel: 'Local GPU · xAI Chat Disabled (Local-Only)',
      mouth: DEFAULT_MOUTH_ROI,
      lazyGpu: true,
      chatEnabled: false,
    });

    const byFlag = formatPipelineTelemetry(
      {
        lazyGpu: true,
        voiceTrained: false,
        voiceModel: 'chatterbox-turbo',
        face: false,
        motion: false,
        chat: true,
      },
      true,
    );

    assert.equal(byFlag.modeLabel, 'LAZY GPU PREVIEW');
    assert.equal(byFlag.gpuLabel, 'Idle (Lazy GPU)');
    assert.equal(byFlag.voiceLabel, 'Model Ready (No Sample)');
    assert.equal(byFlag.faceLabel, 'No Portrait Saved');
    assert.equal(byFlag.egressLabel, 'Local GPU · xAI Chat Enabled (grok-4-latest)');
    assert.equal(byFlag.chatEnabled, true);
  });

  it('handles CPU fallback and minimal empty online status payload', () => {
    const minimal = formatPipelineTelemetry({}, true);

    assert.deepEqual(minimal, {
      online: true,
      modeLabel: 'ACTIVE GPU',
      gpuLabel: 'CPU Fallback',
      voiceLabel: 'Awaiting Voice Sample',
      faceLabel: 'No Portrait Saved',
      egressLabel: 'Local GPU · xAI Chat Disabled (Local-Only)',
      mouth: DEFAULT_MOUTH_ROI,
      lazyGpu: false,
      chatEnabled: false,
    });
  });

  it('defaults missing voiceSeconds to 0.0s when voiceTrained is true', () => {
    const res = formatPipelineTelemetry({ voiceTrained: true }, true);
    assert.equal(res.voiceLabel, 'Chatterbox (0.0s)');
  });
});

describe('buildSpeakCliCommand', () => {
  it('builds a clean single-quoted command without --port on default port 9395', () => {
    assert.equal(
      buildSpeakCliCommand('Hello studio world'),
      "likeness-desk speak 'Hello studio world'",
    );
    assert.equal(
      buildSpeakCliCommand('Hello studio world', 9395),
      "likeness-desk speak 'Hello studio world'",
    );
    assert.equal(
      buildSpeakCliCommand('Hello studio world', '9395'),
      "likeness-desk speak 'Hello studio world'",
    );
  });

  it('appends --port for valid non-default numeric ports and omits it for invalid/zero ports', () => {
    assert.equal(
      buildSpeakCliCommand('Test message', 9401),
      "likeness-desk speak 'Test message' --port 9401",
    );
    assert.equal(
      buildSpeakCliCommand('Test message', '8080'),
      "likeness-desk speak 'Test message' --port 8080",
    );
    for (const ignoredPort of [0, NaN, null, '', 'not-a-port']) {
      assert.equal(
        buildSpeakCliCommand('Test message', ignoredPort),
        "likeness-desk speak 'Test message'",
      );
    }
  });

  it('uses default fallback text when input is empty, whitespace-only, or falsy', () => {
    for (const empty of ['', '   \n\t  ', null, undefined, 0]) {
      assert.equal(
        buildSpeakCliCommand(empty),
        "likeness-desk speak 'Hello from Likeness Desk.'",
      );
    }
  });

  it('normalizes internal whitespace and escapes single quotes safely for POSIX shells', () => {
    assert.equal(
      buildSpeakCliCommand("  It's\n\t  a   'quoted'   line!  "),
      "likeness-desk speak 'It'\\''s a '\\''quoted'\\'' line!'",
    );
  });

  it('keeps shell metacharacters inert inside single quotes', () => {
    const cmd = buildSpeakCliCommand('Check $(uname) && echo $HOME | cat /tmp/demo');
    assert.equal(
      cmd,
      "likeness-desk speak 'Check $(uname) && echo $HOME | cat /tmp/demo'",
    );
  });

  it('truncates normalized text to 360 characters before quote escaping', () => {
    const longText = 'a'.repeat(420);
    const cmd = buildSpeakCliCommand(longText);
    assert.equal(cmd, `likeness-desk speak '${'a'.repeat(360)}'`);

    const quotedLong = `'${'b'.repeat(400)}`;
    const quotedCmd = buildSpeakCliCommand(quotedLong);
    assert.equal(quotedCmd, `likeness-desk speak ''\\''${'b'.repeat(359)}'`);
  });
});

describe('buildMcpToolCall', () => {
  it('builds a valid JSON-RPC 2.0 tools/call payload for every supported MCP tool', () => {
    for (const toolName of LIKENESS_MCP_TOOLS) {
      const payload = buildMcpToolCall(toolName);
      assert.deepEqual(payload, {
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: {
          name: toolName,
          arguments: {},
        },
      });
    }
  });

  it('preserves custom arguments and custom request IDs', () => {
    const syntheticId = ['demo', 'req', '01'].join('_');
    const args = {
      roi: DEFAULT_MOUTH_ROI,
      outputDir: '/tmp/demo/likeness',
    };
    const payload = buildMcpToolCall('likeness_mouth_roi', args, syntheticId);

    assert.deepEqual(payload, {
      jsonrpc: '2.0',
      id: 'demo_req_01',
      method: 'tools/call',
      params: {
        name: 'likeness_mouth_roi',
        arguments: args,
      },
    });

    assert.equal(buildMcpToolCall('likeness_status', {}, 0).id, 0);
  });

  it('throws on unsupported, empty, wrong-case, or prototype-named tools', () => {
    const badNames = [
      'likeness_unknown',
      'LIKENESS_STATUS',
      '',
      null,
      undefined,
      'toString',
      'constructor',
    ];
    for (const bad of badNames) {
      assert.throws(
        () => buildMcpToolCall(bad),
        {
          name: 'Error',
          message: `Unsupported MCP tool: ${bad}`,
        },
      );
    }
  });
});

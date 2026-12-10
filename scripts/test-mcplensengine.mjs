import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  MCP_LENS_VERSION,
  MCP_LENS_LOCAL_BASE,
  PRESET_SCHEMAS,
  INITIAL_FRAMES,
  MCP_TAB_COUNT,
  MCP_FILTERS,
  MCP_QUERY_CAP,
  estimateTokens,
  parseJsonRpcFrame,
  minifyToolSchema,
  minifySchemaDocument,
  buildDeterministicReplayFrame,
  formatLiveBridgeFrame,
  parseMcpDeepLink,
  buildMcpDeepLink,
} from '../src/utils/mcpLensEngine.js';

describe('mcpLensEngine constants and fixtures', () => {
  it('exports valid version, local base URL, tab/filter/query constants', () => {
    assert.equal(MCP_LENS_VERSION, '2.6.1');

    const expectedHost = ['127', '0', '0', '1'].join('.');
    const parsedBase = new URL(MCP_LENS_LOCAL_BASE);
    assert.equal(parsedBase.protocol, 'http:');
    assert.equal(parsedBase.hostname, expectedHost);
    assert.equal(parsedBase.port, '8109');

    assert.equal(MCP_TAB_COUNT, 3);
    assert.deepEqual(MCP_FILTERS, ['ALL', 'tools', 'resources', 'initialize']);
    assert.equal(Object.isFrozen(MCP_FILTERS), true);
    assert.equal(MCP_QUERY_CAP, 200);
  });

  it('exports valid JSON preset schemas with expected tools', () => {
    assert.deepEqual(Object.keys(PRESET_SCHEMAS).sort(), ['ghidra-bridge', 'standard-tools']);

    const standard = JSON.parse(PRESET_SCHEMAS['standard-tools']);
    assert.equal(Array.isArray(standard.tools), true);
    assert.equal(standard.tools.length, 2);
    assert.deepEqual(
      standard.tools.map((t) => t.name),
      ['execute_sandboxed_bash', 'search_memory_nodes'],
    );

    const ghidra = JSON.parse(PRESET_SCHEMAS['ghidra-bridge']);
    assert.equal(Array.isArray(ghidra.tools), true);
    assert.equal(ghidra.tools.length, 1);
    assert.equal(ghidra.tools[0].name, 'decompile_function');
  });

  it('exports well-formed initial frames', () => {
    assert.equal(Array.isArray(INITIAL_FRAMES), true);
    assert.equal(INITIAL_FRAMES.length, 4);
    assert.deepEqual(
      INITIAL_FRAMES.map((f) => f.id),
      ['req-101', 'req-102', 'req-103', 'req-104'],
    );
    assert.deepEqual(
      INITIAL_FRAMES.map((f) => f.method),
      ['initialize', 'tools/list', 'tools/call', 'resources/read'],
    );

    for (const frame of INITIAL_FRAMES) {
      assert.match(frame.timestamp, /^\d{2}:\d{2}:\d{2}$/);
      assert.equal(frame.direction, 'OUT');
      assert.equal(frame.status, '200 OK');
      assert.ok(typeof frame.durationMs === 'number' && frame.durationMs > 0);
      assert.ok(typeof frame.bytes === 'number' && frame.bytes > 0);
      assert.ok(typeof frame.tokens === 'number' && frame.tokens > 0);
      assert.equal(typeof frame.params, 'object');
      assert.equal(typeof frame.result, 'object');
    }
  });
});

describe('estimateTokens', () => {
  it('returns 0 for null, undefined, empty, whitespace-only, and non-serializable values', () => {
    assert.equal(estimateTokens(null), 0);
    assert.equal(estimateTokens(undefined), 0);
    assert.equal(estimateTokens(''), 0);
    assert.equal(estimateTokens('   \n\t\r  '), 0);
    assert.equal(estimateTokens(() => {}), 0);
    assert.equal(estimateTokens(Symbol('demo')), 0);
  });

  it('computes deterministic token weights for strings, numbers, booleans, and objects', () => {
    // '{"a":1}' -> 5 punct ({, ", ", :, }), 2 short words (a, 1) -> floor(5*0.95 + 2*1.05) = 6
    assert.equal(estimateTokens({ a: 1 }), 6);
    assert.equal(estimateTokens('{"a":1}'), 6);
    assert.equal(estimateTokens({}), 1);
    assert.equal(estimateTokens(0), 1);
    assert.equal(estimateTokens(true), 1);

    // Long word scaling: length 10 -> floor((10 + 2) / 4) = 3 -> floor(3 * 1.05) = 3
    assert.equal(estimateTokens('abcdefghij'), 3);
  });

  it('normalizes runs of whitespace and enforces minimum of 1 for non-empty non-ASCII input', () => {
    assert.equal(estimateTokens('alpha   \n\t  beta'), estimateTokens('alpha beta'));
    assert.equal(estimateTokens('   hello   '), estimateTokens('hello'));
    assert.equal(estimateTokens('✓✓✓'), 1);
  });

  it('scales monotonically with larger payloads', () => {
    const small = estimateTokens({ method: 'ping' });
    const medium = estimateTokens(PRESET_SCHEMAS['ghidra-bridge']);
    const large = estimateTokens(PRESET_SCHEMAS['standard-tools']);
    assert.ok(small > 0);
    assert.ok(medium > small);
    assert.ok(large > medium);
  });
});

describe('parseJsonRpcFrame', () => {
  it('rejects non-strings, non-object JSON literals, and malformed JSON', () => {
    for (const bad of [null, undefined, 42, {}, []]) {
      const res = parseJsonRpcFrame(bad);
      assert.equal(res.valid, false);
      assert.equal(res.error, 'Input must be a string');
    }

    for (const nonObj of ['', '   ', '[1,2,3]', '"text"', '123', '{"a":1} trailing']) {
      const res = parseJsonRpcFrame(nonObj);
      assert.equal(res.valid, false);
      assert.equal(res.error, 'Not a JSON object');
    }

    const malformed = parseJsonRpcFrame('{bad: json}');
    assert.equal(malformed.valid, false);
    assert.equal(typeof malformed.error, 'string');
    assert.ok(malformed.error.length > 0);
  });

  it('classifies valid JSON-RPC 2.0 request frames including falsy non-null ids', () => {
    const syntheticRef = ['demo', 'tok', '01'].join('_');
    const raw = `  ${JSON.stringify({
      jsonrpc: '2.0',
      id: 0,
      method: 'tools/call',
      params: { name: 'inspect_dir', arguments: { path: '/tmp/demo', ref: syntheticRef } },
    })}  `;

    const res = parseJsonRpcFrame(raw);
    assert.equal(res.valid, true);
    assert.equal(res.meta.is_valid_rpc, true);
    assert.equal(res.meta.id, 0);
    assert.equal(res.meta.frame_type, 'request');
    assert.equal(res.meta.method, 'tools/call');
    assert.equal(res.meta.primary_topic, 'tools/call');
    assert.equal(res.meta.has_error, false);
    assert.equal(res.meta.error_message, null);
    assert.equal(res.meta.byte_size, new TextEncoder().encode(JSON.stringify(res.data)).length);
    assert.equal(res.meta.estimated_tokens, estimateTokens(JSON.stringify(res.data)));

    const emptyIdRes = parseJsonRpcFrame(JSON.stringify({ jsonrpc: '2.0', id: '', method: 'ping' }));
    assert.equal(emptyIdRes.valid, true);
    assert.equal(emptyIdRes.meta.id, '');
    assert.equal(emptyIdRes.meta.frame_type, 'request');
  });

  it('classifies notifications (missing id or explicit null id)', () => {
    const noId = parseJsonRpcFrame(JSON.stringify({
      jsonrpc: '2.0',
      method: 'notifications/initialized',
    }));
    assert.equal(noId.valid, true);
    assert.equal(noId.meta.id, null);
    assert.equal(noId.meta.frame_type, 'notification');
    assert.equal(noId.meta.primary_topic, 'notifications/initialized');

    const nullId = parseJsonRpcFrame(JSON.stringify({
      jsonrpc: '2.0',
      id: null,
      method: 'notifications/progress',
    }));
    assert.equal(nullId.valid, true);
    assert.equal(nullId.meta.id, null);
    assert.equal(nullId.meta.frame_type, 'notification');
  });

  it('classifies response frames including falsy results', () => {
    const okRes = parseJsonRpcFrame(JSON.stringify({
      jsonrpc: '2.0',
      id: 'req-7',
      result: { ok: true },
    }));
    assert.equal(okRes.valid, true);
    assert.equal(okRes.meta.frame_type, 'response');
    assert.equal(okRes.meta.method, null);
    assert.equal(okRes.meta.primary_topic, 'response');
    assert.equal(okRes.meta.has_error, false);

    const nullResult = parseJsonRpcFrame(JSON.stringify({
      jsonrpc: '2.0',
      id: 8,
      result: null,
    }));
    assert.equal(nullResult.valid, true);
    assert.equal(nullResult.meta.frame_type, 'response');
  });

  it('classifies error frames with and without error messages', () => {
    const errRes = parseJsonRpcFrame(JSON.stringify({
      jsonrpc: '2.0',
      id: 9,
      error: { code: -32601, message: 'Method not found' },
    }));
    assert.equal(errRes.valid, true);
    assert.equal(errRes.meta.frame_type, 'error');
    assert.equal(errRes.meta.primary_topic, 'error');
    assert.equal(errRes.meta.has_error, true);
    assert.equal(errRes.meta.error_message, 'Method not found');

    const errNoMsg = parseJsonRpcFrame(JSON.stringify({
      jsonrpc: '2.0',
      id: 10,
      error: { code: -32000 },
    }));
    assert.equal(errNoMsg.valid, true);
    assert.equal(errNoMsg.meta.frame_type, 'error');
    assert.equal(errNoMsg.meta.has_error, true);
    assert.equal(errNoMsg.meta.error_message, null);

    const errNull = parseJsonRpcFrame(JSON.stringify({
      jsonrpc: '2.0',
      id: 11,
      error: null,
    }));
    assert.equal(errNull.valid, true);
    assert.equal(errNull.meta.frame_type, 'error');
    assert.equal(errNull.meta.has_error, true);
    assert.equal(errNull.meta.error_message, null);
  });

  it('handles unknown frames, non-2.0 jsonrpc, non-string methods, and UTF-8 byte lengths', () => {
    const unknown = parseJsonRpcFrame(JSON.stringify({ jsonrpc: '1.0', id: 5, method: 999 }));
    assert.equal(unknown.valid, true);
    assert.equal(unknown.meta.is_valid_rpc, false);
    assert.equal(unknown.meta.method, null);
    assert.equal(unknown.meta.frame_type, 'unknown');
    assert.equal(unknown.meta.primary_topic, 'response');

    const utf8Payload = JSON.stringify({ jsonrpc: '2.0', id: 12, result: { label: '日本語🚀' } });
    const utf8Res = parseJsonRpcFrame(utf8Payload);
    assert.equal(utf8Res.valid, true);
    assert.ok(utf8Res.meta.byte_size > utf8Payload.length);
    assert.equal(utf8Res.meta.byte_size, new TextEncoder().encode(utf8Payload).length);
  });
});

describe('minifyToolSchema', () => {
  it('throws for non-object tool definitions', () => {
    for (const bad of [null, undefined, 'tool', 123, []]) {
      assert.throws(() => minifyToolSchema(bad), /Tool schema must be a JSON object/);
    }
  });

  it('truncates multi-line/long descriptions, strips noisy schema keys, and does not mutate input', () => {
    const longFirstLine = 'A'.repeat(130);
    const longPropDesc = `${'B'.repeat(90)}. Second sentence ignored.`;
    const rawTool = {
      name: 'run_check',
      description: `${longFirstLine}\nSecond line should be dropped.`,
      inputSchema: {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        title: 'RunCheckInput',
        additionalProperties: false,
        type: 'object',
        required: ['target'],
        properties: {
          target: {
            type: 'string',
            title: 'Target',
            default: '/home/demo',
            examples: ['/home/demo/app'],
            additionalProperties: false,
            $schema: 'ignored',
            description: 'The target',
          },
          mode: {
            type: 'string',
            enum: ['fast', 'deep'],
            description: 'Mode',
          },
          detail: {
            type: 'string',
            description: longPropDesc,
            minLength: 1,
          },
          entries: {
            type: 'array',
            items: {
              type: 'object',
              title: 'Entry',
              additionalProperties: false,
              required: ['id'],
              properties: {
                id: {
                  type: 'string',
                  examples: ['e-1'],
                  default: 'e-0',
                  description: 'Unique record key. Must be lowercase.',
                },
              },
            },
          },
          tupleItems: {
            type: 'array',
            items: [{ type: 'string' }],
          },
          rawFlag: null,
        },
      },
    };
    const snapshot = JSON.stringify(rawTool);

    const out = minifyToolSchema(rawTool);

    // Original object untouched
    assert.equal(JSON.stringify(rawTool), snapshot);

    // Top-level description trimmed to 120 chars (117 + '...')
    assert.equal(out.minified.description.length, 120);
    assert.equal(out.minified.description, `${'A'.repeat(117)}...`);

    // Root schema keys restricted to allowed set
    assert.deepEqual(Object.keys(out.minified.inputSchema).sort(), ['properties', 'required', 'type']);
    assert.deepEqual(out.minified.inputSchema.required, ['target']);

    // Tautological descriptions ('The target', 'Mode') and noisy fields stripped
    assert.deepEqual(out.minified.inputSchema.properties.target, { type: 'string' });
    assert.deepEqual(out.minified.inputSchema.properties.mode, {
      type: 'string',
      enum: ['fast', 'deep'],
    });

    // Long property description takes first sentence and caps at 80 chars (77 + '...')
    assert.equal(out.minified.inputSchema.properties.detail.description, `${'B'.repeat(77)}...`);
    assert.equal(out.minified.inputSchema.properties.detail.minLength, 1);

    // Nested items cleaned recursively
    assert.deepEqual(out.minified.inputSchema.properties.entries, {
      type: 'array',
      items: {
        type: 'object',
        required: ['id'],
        properties: {
          id: {
            type: 'string',
            description: 'Unique record key',
          },
        },
      },
    });

    // Array items and non-object property values handled safely
    assert.deepEqual(out.minified.inputSchema.properties.tupleItems.items, [{ type: 'string' }]);
    assert.equal(out.minified.inputSchema.properties.rawFlag, null);

    // Token accounting invariants
    assert.equal(out.originalTokens, estimateTokens(snapshot));
    assert.equal(out.minifiedTokens, estimateTokens(JSON.stringify(out.minified)));
    assert.equal(out.tokensSaved, Math.max(0, out.originalTokens - out.minifiedTokens));
    assert.ok(out.tokensSaved > 0);
    assert.equal(
      out.savingsPercent,
      Number(((out.tokensSaved / out.originalTokens) * 100).toFixed(1)),
    );
  });

  it('supports OpenAI-style parameters key and tools with no schema or whitespace description', () => {
    const paramTool = {
      name: 'lookup_item',
      description: '   ',
      parameters: {
        type: 'object',
        title: 'DropMe',
        properties: {
          key: {
            type: 'string',
            default: 'abc',
            description: 'Lookup identifier. Used for exact match.',
          },
        },
        required: ['key'],
      },
    };

    const res = minifyToolSchema(paramTool);
    assert.equal(res.minified.description, '   ');
    assert.equal('title' in res.minified.parameters, false);
    assert.deepEqual(res.minified.parameters.properties.key, {
      type: 'string',
      description: 'Lookup identifier',
    });

    const bareTool = { name: 'noop' };
    const bareRes = minifyToolSchema(bareTool);
    assert.deepEqual(bareRes.minified, { name: 'noop' });
    assert.equal(bareRes.tokensSaved, 0);
    assert.equal(bareRes.savingsPercent, 0);
  });
});

describe('minifySchemaDocument', () => {
  it('minifies { tools: [...] } bundles including preset schemas and preserves sibling metadata', () => {
    for (const key of Object.keys(PRESET_SCHEMAS)) {
      const res = minifySchemaDocument(PRESET_SCHEMAS[key]);
      assert.equal(Array.isArray(res.minifiedObj.tools), true);
      assert.equal(res.minifiedText, JSON.stringify(res.minifiedObj));
      assert.equal(res.rawTokens, estimateTokens(PRESET_SCHEMAS[key]));
      assert.equal(res.minTokens, estimateTokens(res.minifiedText));
      assert.equal(res.tokensSaved, Math.max(0, res.rawTokens - res.minTokens));
      assert.ok(res.tokensSaved > 0, `expected savings for preset ${key}`);
      assert.ok(res.savedPercent > 0 && res.savedPercent <= 100);
    }

    const withMeta = JSON.stringify({
      version: '1.0',
      tools: [
        {
          name: 'ping',
          description: 'Ping server.\nSecond line.',
          inputSchema: { type: 'object', properties: {} },
        },
      ],
    });
    const metaRes = minifySchemaDocument(withMeta);
    assert.equal(metaRes.minifiedObj.version, '1.0');
    assert.equal(metaRes.minifiedObj.tools[0].description, 'Ping server.');
  });

  it('minifies top-level arrays, single tool objects, and empty tool lists', () => {
    const arrInput = JSON.stringify([
      {
        name: 't1',
        description: 'First line\nSecond line',
        inputSchema: { type: 'object', properties: { a: { type: 'string', examples: ['x'] } } },
      },
    ]);
    const arrRes = minifySchemaDocument(arrInput);
    assert.equal(Array.isArray(arrRes.minifiedObj), true);
    assert.equal(arrRes.minifiedObj[0].description, 'First line');
    assert.equal('examples' in arrRes.minifiedObj[0].inputSchema.properties.a, false);

    const singleInput = JSON.stringify({
      name: 'single_tool',
      description: 'Solo tool\nExtra line',
      inputSchema: { type: 'object', title: 'Drop', properties: {} },
    });
    const singleRes = minifySchemaDocument(singleInput);
    assert.equal(singleRes.minifiedObj.name, 'single_tool');
    assert.equal(singleRes.minifiedObj.description, 'Solo tool');
    assert.equal('title' in singleRes.minifiedObj.inputSchema, false);

    const emptyBundle = minifySchemaDocument(JSON.stringify({ tools: [] }));
    assert.deepEqual(emptyBundle.minifiedObj, { tools: [] });

    const emptyArr = minifySchemaDocument('[]');
    assert.deepEqual(emptyArr.minifiedObj, []);
  });

  it('throws on invalid JSON or non-object top-level primitives', () => {
    assert.throws(() => minifySchemaDocument('{invalid'), SyntaxError);
    assert.throws(() => minifySchemaDocument('42'), /Tool schema must be a JSON object/);
    assert.throws(() => minifySchemaDocument('null'), /Tool schema must be a JSON object/);
  });
});

describe('buildDeterministicReplayFrame', () => {
  it('builds a deterministic frame with default enclave result and accurate byte/token counts', () => {
    const params = { name: 'check_path', arguments: { path: '/tmp/demo/file.txt' } };
    const frame = buildDeterministicReplayFrame({
      sequenceNumber: 5,
      method: 'tools/call',
      params,
    });

    assert.equal(frame.id, 'req-105');
    assert.match(frame.timestamp, /^\d{2}:\d{2}:\d{2}$/);
    assert.equal(frame.direction, 'OUT');
    assert.equal(frame.method, 'tools/call');
    assert.equal(frame.status, '200 OK');
    assert.equal(frame.durationMs, 1.0);
    assert.deepEqual(frame.params, params);

    const expectedPayload = JSON.stringify({
      jsonrpc: '2.0',
      id: 'req-105',
      method: 'tools/call',
      params,
    });
    assert.equal(frame.bytes, new TextEncoder().encode(expectedPayload).length);
    assert.equal(frame.tokens, estimateTokens(expectedPayload));

    assert.deepEqual(frame.result, {
      status: 'success',
      executionEnclave: 'in-browser-deterministic',
      returnedAt: frame.timestamp,
      requestTokens: frame.tokens,
      output: `Validated JSON-RPC 2.0 tools/call frame (${frame.tokens} tk).`,
    });
  });

  it('defaults sequenceNumber to 1 when omitted or zero, and supports custom source/response', () => {
    const fallbackFrame = buildDeterministicReplayFrame({
      sequenceNumber: 0,
      method: 'tools/list',
      params: {},
      source: 'local-sandbox',
    });
    assert.equal(fallbackFrame.id, 'req-101');
    assert.equal(fallbackFrame.result.executionEnclave, 'local-sandbox');

    const customResp = { ok: true, execution_ms: 14.5 };
    const withResp = buildDeterministicReplayFrame({
      sequenceNumber: 2,
      method: 'initialize',
      params: {},
      response: customResp,
    });
    assert.equal(withResp.id, 'req-102');
    assert.equal(withResp.durationMs, 14.5);
    assert.deepEqual(withResp.result, customResp);

    const zeroMsResp = buildDeterministicReplayFrame({
      sequenceNumber: 3,
      method: 'ping',
      params: {},
      response: { ok: true, execution_ms: 0 },
    });
    assert.equal(zeroMsResp.durationMs, 0);

    const noMsResp = buildDeterministicReplayFrame({
      sequenceNumber: 4,
      method: 'ping',
      params: {},
      response: { ok: true },
    });
    assert.equal(noMsResp.durationMs, 1.0);
  });
});

describe('formatLiveBridgeFrame', () => {
  it('handles missing or empty input gracefully with safe defaults', () => {
    for (const input of [undefined, null, {}]) {
      const row = formatLiveBridgeFrame(input);
      assert.equal(row.id, 'live');
      assert.match(row.timestamp, /^\d{2}:\d{2}:\d{2}$/);
      assert.equal(row.direction, 'OUT');
      assert.equal(row.method, 'response');
      assert.equal(row.status, '200 OK');
      assert.equal(row.durationMs, 0.8);
      assert.equal(row.bytes, 0);
      assert.equal(row.tokens, 0);
      assert.deepEqual(row.params, { frame_id: undefined });
      assert.deepEqual(row.result, { raw: '' });
    }
  });

  it('formats inbound success frames and outbound error frames accurately', () => {
    const epochSec = 1700000000;
    const expectedDate = new Date(epochSec * 1000);
    const expectedTime = `${String(expectedDate.getHours()).padStart(2, '0')}:${String(
      expectedDate.getMinutes(),
    ).padStart(2, '0')}:${String(expectedDate.getSeconds()).padStart(2, '0')}`;

    const inbound = formatLiveBridgeFrame({
      frame_id: 'f-42',
      timestamp: epochSec,
      direction: 'inbound',
      json_data: {
        method: 'tools/call',
        params: { name: 'demo_tool' },
        result: { content: [] },
      },
      meta: {
        id: 'rpc-42',
        method: 'tools/call',
        has_error: false,
        byte_size: 256,
        estimated_tokens: 64,
      },
    });

    assert.equal(inbound.id, 'f-42');
    assert.equal(inbound.timestamp, expectedTime);
    assert.equal(inbound.direction, 'IN');
    assert.equal(inbound.method, 'tools/call');
    assert.equal(inbound.status, '200 OK');
    assert.equal(inbound.durationMs, 0.8);
    assert.equal(inbound.bytes, 256);
    assert.equal(inbound.tokens, 64);
    assert.deepEqual(inbound.params, { name: 'demo_tool' });
    assert.deepEqual(inbound.result, { content: [] });

    const errorRow = formatLiveBridgeFrame({
      direction: 'outbound',
      json_data: {
        error: { code: -32602, message: 'Invalid params' },
      },
      meta: {
        id: 'rpc-99',
        primary_topic: 'error',
        has_error: true,
        byte_size: 88,
        estimated_tokens: 22,
      },
    });

    assert.equal(errorRow.id, 'rpc-99');
    assert.equal(errorRow.direction, 'OUT');
    assert.equal(errorRow.method, 'error');
    assert.equal(errorRow.status, 'ERR');
    assert.deepEqual(errorRow.result, { code: -32602, message: 'Invalid params' });
  });

  it('handles method without params and raw_payload fallback', () => {
    const row = formatLiveBridgeFrame({
      frame_id: 'f-7',
      json_data: { method: 'tools/list' },
      raw_payload: '{"jsonrpc":"2.0","method":"tools/list"}',
      meta: { method: 'tools/list' },
    });

    assert.deepEqual(row.params, {});
    assert.deepEqual(row.result, { raw: '{"jsonrpc":"2.0","method":"tools/list"}' });
  });
});

describe('parseMcpDeepLink and buildMcpDeepLink', () => {
  it('returns defaults for empty, null, undefined, or invalid query strings', () => {
    for (const input of ['', null, undefined, '?tab=-1&filter=invalid', '?tab=3&filter=TOOLS']) {
      assert.deepEqual(parseMcpDeepLink(input), { tab: 0, filter: 'ALL', q: '' });
    }
  });

  it('parses valid tab, filter, and capped query values', () => {
    assert.deepEqual(parseMcpDeepLink('?tab=0&filter=initialize&q=hello+world'), {
      tab: 0,
      filter: 'initialize',
      q: 'hello world',
    });
    assert.deepEqual(parseMcpDeepLink('tab=2&filter=resources&q=schema'), {
      tab: 2,
      filter: 'resources',
      q: 'schema',
    });

    const overlong = 'x'.repeat(MCP_QUERY_CAP + 50);
    const parsed = parseMcpDeepLink(`?tab=1&filter=tools&q=${overlong}`);
    assert.equal(parsed.tab, 1);
    assert.equal(parsed.filter, 'tools');
    assert.equal(parsed.q.length, MCP_QUERY_CAP);
    assert.equal(parsed.q, 'x'.repeat(MCP_QUERY_CAP));
  });

  it('builds canonical minimal deep links and round-trips cleanly', () => {
    assert.equal(
      buildMcpDeepLink('https://example.test', '/tools/mcp-lens'),
      'https://example.test/tools/mcp-lens',
    );
    assert.equal(
      buildMcpDeepLink('https://example.test', '/tools/mcp-lens', {
        tab: 0,
        filter: 'ALL',
        q: '',
      }),
      'https://example.test/tools/mcp-lens',
    );
    assert.equal(
      buildMcpDeepLink('https://example.test', '/tools/mcp-lens', {
        tab: 99,
        filter: 'bogus',
        q: '',
      }),
      'https://example.test/tools/mcp-lens',
    );

    const built = buildMcpDeepLink('https://example.test', '/tools/mcp-lens', {
      tab: 2,
      filter: 'tools',
      q: 'audit schema',
    });
    const url = new URL(built);
    assert.equal(url.origin, 'https://example.test');
    assert.equal(url.pathname, '/tools/mcp-lens');
    assert.deepEqual(parseMcpDeepLink(url.search), {
      tab: 2,
      filter: 'tools',
      q: 'audit schema',
    });

    // Caps query length when building
    const cappedUrl = new URL(
      buildMcpDeepLink('https://example.test', '/mcp', {
        tab: 1,
        filter: 'resources',
        q: 'q'.repeat(MCP_QUERY_CAP + 40),
      }),
    );
    assert.equal(cappedUrl.searchParams.get('q').length, MCP_QUERY_CAP);
    assert.deepEqual(parseMcpDeepLink(cappedUrl.search), {
      tab: 1,
      filter: 'resources',
      q: 'q'.repeat(MCP_QUERY_CAP),
    });

    // Handles null/undefined origin and pathname
    assert.equal(buildMcpDeepLink(null, undefined, { tab: 1 }), '?tab=1');
  });
});

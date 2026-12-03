import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AMT_ENGINE_VERSION,
  USD_PER_1K_TOKENS,
  providerBaseUrl,
  estimateTokens,
  usdForTokens,
  templateToRegExp,
  resolveMatch,
  parseResponseBody,
  validateCustomRoute,
  generateMswCode,
  generatePytestCode,
  toTemplatePath,
  samplePath,
} from '../server/mock-twin-engine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const PREVIEW_ROUTES = [
  { path: '/v1/chat/completions', method: 'POST', provider: 'openai', response_body: '{\n  "model": "gpt-4o",\n  "purpose": "general"\n}', response_status: 200 },
  { path: '/v1/messages', method: 'POST', provider: 'anthropic', response_body: '{"type":"message"}', response_status: 200 },
  { path: '/api/generate', method: 'POST', provider: 'ollama', response_body: '{"model":"qwen3"}', response_status: 200 },
  { path: '/checkout', method: 'POST', provider: 'custom', response_body: '{"ok":true,"id":"42"}', response_status: 201 },
];

test('engine mirror byte-identical to browser src/utils/mockTwinEngine.js', () => {
  const browser = fs.readFileSync(path.join(rootDir, 'src', 'utils', 'mockTwinEngine.js'));
  const server = fs.readFileSync(path.join(rootDir, 'server', 'mock-twin-engine.mjs'));
  assert.equal(Buffer.compare(browser, server), 0);
  assert.equal(AMT_ENGINE_VERSION, '2.9.0');
  assert.ok(USD_PER_1K_TOKENS > 0);
});

test('provider base-URL resolution is path- and provider-aware', () => {
  assert.equal(providerBaseUrl({ path: '/v1/chat/completions', provider: 'openai' }), 'https://api.openai.com');
  assert.equal(providerBaseUrl({ path: '/v1/messages', provider: 'anthropic' }), 'https://api.anthropic.com');
  assert.equal(providerBaseUrl({ path: '/api/generate', provider: 'ollama' }), 'http://127.0.0.1:11434');
  assert.equal(providerBaseUrl({ path: '/anything', provider: 'custom' }), 'http://127.0.0.1:8097');
  // Provider fallback via path even if provider missing
  assert.equal(providerBaseUrl({ path: '/v1/embeddings' }), 'https://api.openai.com');
  assert.equal(providerBaseUrl({}), 'http://127.0.0.1:8097');
});

test('token and USD accounting is monotonic and formula-exact', () => {
  assert.equal(estimateTokens(''), 1);
  assert.equal(estimateTokens('{"a":1}'), 2); // 8 chars / 4
  const body = '{"model":"gpt-4o","messages":[{"role":"user","content":"hello world, this is a longer test payload"}]}';
  const est = estimateTokens(body);
  assert.ok(est >= Math.ceil(body.length / 4));
  const usd = usdForTokens(1000);
  assert.equal(usd, (1000 / 1000) * USD_PER_1K_TOKENS);
  assert.equal(usdForTokens(0), 0);
  assert.ok(usdForTokens(10000) > USD_PER_1K_TOKENS * 10 * 0.99); // rounds up, never zero
});

test('template path conversion and regex matching are strict and fail-closed', () => {
  assert.equal(toTemplatePath('/v1/chat/:id'), '/v1/chat/{id}');
  assert.equal(toTemplatePath('/orders/:orderId/items/:itemId?x=1'), '/orders/{orderId}/items/{itemId}');
  assert.equal(samplePath('/orders/{id}/items'), '/orders/42/items');

  const re = templateToRegExp('/orders/{id}/items');
  assert.ok(re instanceof RegExp);
  assert.equal(re.test('/orders/123/items'), true);
  assert.equal(re.test('/orders/123/other'), false); // strict — extra segment rejected
  assert.equal(re.test('/orders//items'), false);     // empty param rejected
  // Non-template path yields null (no regex to match against)
  assert.equal(templateToRegExp('/v1/ping'), null);
  // Regex metacharacters in path are escaped (fail-safe against ReDoS/pattern injection)
  const heavy = templateToRegExp('/a.*[b]/{x}');
  assert.equal(heavy.test('/a.*[b]/42'), true);
});

test('resolveMatch resolves EXACT / TEMPLATE / FALLBACK precedence and NONE', () => {
  const routes = [
    { path: '/v1/ping', method: 'GET' },
    { path: '/orders/{id}', method: 'GET' },
    { path: '/checkout', method: 'POST' },
  ];
  // EXACT
  assert.deepEqual(resolveMatch('GET', '/v1/ping', routes), { tier: 'EXACT', route: routes[0] });
  // TEMPLATE
  const tpl = resolveMatch('GET', '/orders/789', routes);
  assert.equal(tpl.tier, 'TEMPLATE');
  assert.equal(tpl.route, routes[1]);
  // FALLBACK: path matches literal but method differs
  const fb = resolveMatch('POST', '/v1/ping', routes);
  assert.equal(fb.tier, 'FALLBACK');
  assert.equal(fb.route, routes[0]);
  // Template path + wrong method also falls back to that route
  const fb2 = resolveMatch('POST', '/orders/9', routes);
  assert.equal(fb2.tier, 'FALLBACK');
  // NONE: method matches but no path, and no path fallback either
  const none = resolveMatch('DELETE', '/no/such/route', routes);
  assert.equal(none.tier, 'NONE');
  assert.equal(none.route, undefined);
  // Method wildcard '*'
  const wild = [{ path: '/hook', method: '*' }];
  assert.equal(resolveMatch('PATCH', '/hook', wild).tier, 'EXACT');
  // method normalized uppercase
  assert.equal(resolveMatch('get', '/v1/ping', routes).tier, 'EXACT');
  // path with query string is normalized
  assert.equal(resolveMatch('GET', '/v1/ping?verbose=1', routes).tier, 'EXACT');
});

test('parseResponseBody returns parsed value or safe marker fallback', () => {
  assert.deepEqual(parseResponseBody({ response_body: '{"ok":true}' }), { ok: true });
  // Empty object body parses to a valid empty JSON object
  assert.deepEqual(parseResponseBody({}), {});
  const bad = parseResponseBody({ response_body: 'not-json-at-all' });
  assert.equal(bad.mock, true);
  assert.equal(bad.raw, 'not-json-at-all');
});

test('validateCustomRoute accepts well-formed routes and rejects malformed ones', () => {
  const ok = validateCustomRoute({ method: 'POST', path: '/v1/messages', status: 200, response_body: '{"x":1}', provider: 'anthropic' });
  assert.equal(ok.ok, true);
  assert.equal(ok.route.method, 'POST');
  assert.equal(ok.route.path, '/v1/messages');
  assert.equal(ok.route.response_status, 200);
  assert.ok(ok.route.token_estimate >= 1);

  // Invalid method
  const badMethod = validateCustomRoute({ method: 'RACE', path: '/x', status: 200, response_body: '{}' });
  assert.equal(badMethod.ok, false);
  assert.ok(badMethod.errors.some((e) => e.includes('RACE')));

  // Non-leading-slash path
  const badPath = validateCustomRoute({ method: 'GET', path: 'nope', status: 200, response_body: '{}' });
  assert.equal(badPath.ok, false);

  // Out-of-range status
  const badStatus = validateCustomRoute({ method: 'GET', path: '/x', status: 999, response_body: '{}' });
  assert.equal(badStatus.ok, false);
  const teaser = validateCustomRoute({ method: 'GET', path: '/x', status: '200', response_body: '{}' }); // 200 makes it ok (any-resolved)
  assert.equal(teaser.ok, true);

  // Invalid JSON body
  const badJson = validateCustomRoute({ method: 'GET', path: '/x', status: 200, response_body: '{oops' });
  assert.equal(badJson.ok, false);
});

test('generated MSW and pytest code reference the exact spec routes (no drift)', () => {
  const msw = generateMswCode(PREVIEW_ROUTES, '2.9.0');
  assert.ok(msw.includes('mock-twin-engine') === false); // no accidental self-reference in payload
  assert.match(msw, /Agent Mock Twin v2\.9\.0/);
  assert.ok(msw.includes('api.openai.com/v1/chat/completions'));
  assert.ok(msw.includes('api.anthropic.com/v1/messages'));
  assert.ok(msw.includes("http.post('https://api.openai.com/v1/chat/completions'")); // http.post literal
  assert.ok(msw.includes('status: 201'));
  // MSW template syntax preserves {param} as :param
  const custom = validateCustomRoute({ method: 'GET', path: '/orders/{orderId}', status: 200, response_body: '{"id":"42"}' });
  const mswCustom = generateMswCode([custom.route]);
  assert.ok(mswCustom.includes('/orders/:orderId'));

  const pytest = generatePytestCode(PREVIEW_ROUTES, '2.9.0');
  assert.match(pytest, /Agent Mock Twin v2\.9\.0/);
  assert.ok(pytest.includes('responses.POST'));
  assert.ok(pytest.includes('http://127.0.0.1:11434/api/generate'));
  assert.ok(pytest.includes('status=201'));
});

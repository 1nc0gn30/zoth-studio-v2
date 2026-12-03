/**
 * Pure Agent Mock Twin Vault Engine (v2.9.0)
 * Shared byte-identically between browser (src/utils/mockTwinEngine.js)
 * and Node server/tests (server/mock-twin-engine.mjs).
 *
 * Zero external dependencies. Pure functions for route matching, token/cost
 * accounting, MSW + pytest code generation, provider base-URL resolution,
 * and in-browser custom-route authoring validation.
 */

export const AMT_ENGINE_VERSION = '2.9.0';

export const USD_PER_1K_TOKENS = 0.005; // $5 / 1M tokens — unified with backend matcher.py

export const CHAOS_CODES = {
  '429_rate_limit': 429,
  '500_internal_error': 500,
  '503_service_unavailable': 503,
  'timeout_hang': 504,
};

export const PROVIDER_BASES = {
  openai: 'https://api.openai.com',
  anthropic: 'https://api.anthropic.com',
  ollama: 'http://127.0.0.1:11434',
  custom: 'http://127.0.0.1:8097',
};

/**
 * Resolve the service base URL for a provider string and/or request path.
 */
export function providerBaseUrl(route) {
  const path = String((route && route.path) || '');
  const prov = String((route && route.provider) || 'custom').toLowerCase();
  if (prov === 'anthropic' || path.startsWith('/v1/messages')) return PROVIDER_BASES.anthropic;
  if (prov === 'ollama' || path.startsWith('/api/generate')) return PROVIDER_BASES.ollama;
  if (prov === 'openai' || path.startsWith('/v1/chat') || path.startsWith('/v1/embeddings') || path.startsWith('/v1/models')) {
    return PROVIDER_BASES.openai;
  }
  return PROVIDER_BASES.custom;
}

/**
 * Rough token estimate for an arbitrary JSON/string payload (OpenAI ~4 chars/token).
 */
export function estimateTokens(text) {
  if (text == null) return 0;
  const s = typeof text === 'string' ? text : JSON.stringify(text);
  return Math.max(1, Math.ceil(s.length / 4));
}

export function usdForTokens(tokens) {
  return Number(((tokens / 1000) * USD_PER_1K_TOKENS).toFixed(5));
}

/**
 * Convert a route's `{param}` path template into a concrete sample path (param filled with '42').
 */
export function samplePath(templatePath) {
  return String(templatePath || '/').replace(/\{[^}]+\}/g, '42');
}

/**
 * Convert an MSW-style `:param` path or literal path into its `{param}` template form.
 */
export function toTemplatePath(mswOrLiteralPath) {
  const noQuery = String(mswOrLiteralPath || '/').split('?')[0];
  return noQuery.replace(/:[A-Za-z_][A-Za-z0-9_]*/g, (m) => `{${m.slice(1)}}`);
}

/**
 * Build a RegExp that matches a concrete path against a route `{param}` template.
 * Returns null when the path has no template params.
 */
export function templateToRegExp(templatePath) {
  const templ = String(templatePath || '/').split('?')[0];
  if (!/\{[^}]+\}/.test(templ)) return null;
  const pattern = templ
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\\\{[^}]+\\\}/g, '([^/]+)');
  return new RegExp(`^${pattern}$`);
}

/**
 * Resolve which mock route matches a requested method + path.
 * Matching precedence:
 *   1) EXACT   — literal path equality AND method match
 *   2) TEMPLATE — `{param}` template expansion matches path AND method match
 *   3) FALLBACK — path matches (either form) but method differs
 *   4) none    — no route matches → caller decides fallback handling
 * Returns { tier, route } where route may be undefined.
 */
export function resolveMatch(method, path, routes) {
  const m = String(method || 'GET').toUpperCase();
  const p = String(path || '/').split('?')[0];
  const list = Array.isArray(routes) ? routes : [];
  let fallback = undefined;

  for (const r of list) {
    const rPath = String((r && r.path) || '/').split('?')[0];
    const rMethod = String((r && r.method) || 'GET').toUpperCase();
    const methodMatch = rMethod === '*' || rMethod === m;
    let pathMatch = false;
    if (rPath === p) pathMatch = true;
    else {
      const re = templateToRegExp(rPath);
      if (re && re.test(p)) pathMatch = true;
    }
    if (methodMatch && pathMatch) return { tier: rPath.includes('{') ? 'TEMPLATE' : 'EXACT', route: r };
    if (!fallback && pathMatch) fallback = r;
  }
  if (fallback) return { tier: 'FALLBACK', route: fallback };
  return { tier: 'NONE', route: undefined };
}

/**
 * Parse a route's stored response body (string JSON) to a JS value. Safe-fallback to a marker payload.
 */
export function parseResponseBody(route) {
  const raw = String((route && route.response_body) || '{}');
  try { return JSON.parse(raw); } catch (_) { return { mock: true, raw }; }
}

/**
 * Route authoring validator for the in-browser builder. Normalizes/validates a new route.
 * Returns { ok, errors[], route? }.
 */
export function validateCustomRoute(input) {
  const errors = [];
  const method = String((input && input.method) || '').trim().toUpperCase();
  const path = String((input && input.path) || '').trim();
  const statusRaw = input && input.status != null ? input.status : 200;
  const status = Number(statusRaw);
  const responseBody = String((input && input.response_body) || '{}').trim();
  const provider = String((input && input.provider) || 'custom').trim().toLowerCase();
  const description = String((input && input.description) || '').trim();

  if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].includes(method)) {
    errors.push(`Unsupported method "${method || '(empty)'}" — use GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS.`);
  }
  if (!path.startsWith('/')) errors.push('Path must start with "/".');
  if (!Number.isInteger(status) || status < 100 || status > 599) errors.push(`Invalid status "${statusRaw}" — must be integer 100..599.`);
  try { JSON.parse(responseBody); } catch (_) { errors.push('Response body must be valid JSON.'); }

  if (errors.length) return { ok: false, errors };
  const tokenEstimate = estimateTokens(responseBody);
  return {
    ok: true,
    errors: [],
    route: {
      id: `route-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      method,
      path,
      provider,
      raw_body: responseBody,
      response_status: status,
      response_body: responseBody,
      token_estimate: tokenEstimate,
      description: description || `${method} ${path}`,
    },
  };
}

/**
 * Generate Mock Service Worker (MSW) handlers — provider-aware base URLs.
 */
export function generateMswCode(routes, version) {
  const list = Array.isArray(routes) ? routes : [];
  const ver = version || '2.9.0';
  const header = `// Mock Service Worker (MSW) Handlers — Agent Mock Twin v${ver}\nimport { http, HttpResponse } from 'msw';\n\nexport const handlers = [`;
  const body = list
    .map((r) => {
      const base = providerBaseUrl(r);
      const m = String((r && r.method) || 'POST').toLowerCase();
      const mswPath = String((r && r.path) || '/').replace(/\{([^}]+)\}/g, ':$1');
      const b = String((r && r.response_body) || '{}').replace(/\n/g, '\n    ');
      return `  http.${m}('${base}${mswPath}', async () => {\n    return HttpResponse.json(${b}, { status: ${(r && r.response_status) || 200} });\n  }),`;
    })
    .join('\n\n');
  return `${header}\n${body}\n];`;
}

/**
 * Generate Python pytest / responses fixtures.
 */
export function generatePytestCode(routes, version) {
  const list = Array.isArray(routes) ? routes : [];
  const ver = version || '2.9.0';
  const header = `# pytest / responses fixtures — Agent Mock Twin v${ver}\nimport pytest\nimport responses\n\n@pytest.fixture\ndef mock_agent_twin():\n    with responses.RequestsMock() as rsps:`;
  const body = list
    .map((r) => {
      const base = providerBaseUrl(r);
      const m = String((r && r.method) || 'POST').toUpperCase();
      const sp = samplePath((r && r.path) || '/');
      return `        rsps.add(\n            responses.${m},\n            '${base}${sp}',\n            body='''${(r && r.response_body) || '{}'}''',\n            status=${(r && r.response_status) || 200},\n            content_type='application/json',\n        )`;
    })
    .join('\n');
  return `${header}\n${body}\n        yield rsps`;
}

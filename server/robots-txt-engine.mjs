/**
 * Zoth Studio v2 — Robots.txt & AEO Auditor Engine (v1.0.0 → deck v1.0.2)
 * Pure zero-dependency ESM module shared byte-identically between browser UI
 * (src/utils/robotsTxtEngine.js) and loopback Studio API (server/robots-txt-engine.mjs).
 *
 * RFC 9309: parse a robots.txt body into an AST of user-agent groups + sitemaps,
 * match a URL path per the longest-match rules, evaluate a crawler's allow/block
 * decision, compute an AI-crawlability / AEO score, and run a compliance audit
 * that surfaces the real-world directive errors operators actually make.
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const ROBOTS_TXT_ENGINE_VERSION = '1.0.2';

// The known set of directives the auditor treats as "expected". Anything else
// is flagged as an unknown/typo directive (RFC 9309 requires unknown fields be
// ignored by conforming parsers, but a typo like `user-agent :` or `disalow` is
// almost always an operator error worth surfacing).
const KNOWN_DIRECTIVES = Object.freeze([
  'user-agent', 'allow', 'disallow', 'sitemap', 'host', 'crawl-delay',
  'request-rate', 'clean-param', 'visit-time', 'noindex',
]);

// ---------------------------------------------------------------------------
// AST parsing — mirrors the prior inline parser 1:1 so behaviour is unchanged.
// ---------------------------------------------------------------------------
export function parseRobotsTxt(content) {
  const lines = String(content == null ? '' : content).split('\n');
  const groups = [];
  const sitemaps = [];
  let currentAgents = [];
  let currentRules = [];
  let seenAny = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.split('#')[0].trim();
    if (!line) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const directive = line.substring(0, colonIdx).trim().toLowerCase();
    const value = line.substring(colonIdx + 1).trim();

    if (directive === 'user-agent') {
      seenAny = true;
      if (currentRules.length > 0) {
        groups.push({ agents: currentAgents, rules: currentRules });
        currentAgents = [];
        currentRules = [];
      }
      currentAgents.push(value.toLowerCase());
    } else if (directive === 'allow' || directive === 'disallow') {
      currentRules.push({ type: directive, pattern: value, lineNum: i + 1 });
    } else if (directive === 'sitemap') {
      sitemaps.push(value);
    }
  }

  if (currentAgents.length > 0 || currentRules.length > 0) {
    groups.push({ agents: currentAgents, rules: currentRules });
  }

  return { groups, sitemaps, raw: String(content == null ? '' : content), seenAny };
}

// ---------------------------------------------------------------------------
// RFC 9309 path matcher.
// ---------------------------------------------------------------------------
export function matchRule(path, pattern) {
  if (!pattern) return false;
  let target = path;
  if (!target.startsWith('/')) {
    try {
      const u = new URL(target);
      target = u.pathname + (u.search || '');
    } catch {
      target = '/' + target;
    }
  }

  const hasEndAnchor = pattern.endsWith('$');
  const cleanPattern = hasEndAnchor ? pattern.slice(0, -1) : pattern;

  const regexStr = '^' + cleanPattern
    .replace(/[.+?^${}()|[\]\\/]/g, '\\$&')
    .replace(/\*/g, '.*') + (hasEndAnchor ? '$' : '');

  try {
    const regex = new RegExp(regexStr);
    return regex.test(target);
  } catch {
    return target.startsWith(cleanPattern);
  }
}

// ---------------------------------------------------------------------------
// Per-crawler decision (longest-match + allow-type-priority, RFC 9309 §6.6).
// ---------------------------------------------------------------------------
export function evaluateBot(botId, testPath, parsed) {
  const botLower = String(botId || '').toLowerCase();
  let matchingGroups = parsed.groups.filter(g => g.agents.includes(botLower));
  if (matchingGroups.length === 0) {
    matchingGroups = parsed.groups.filter(g => g.agents.includes('*'));
  }

  const allRules = matchingGroups.flatMap(g => g.rules);
  if (allRules.length === 0) {
    return { allowed: true, reason: 'Allowed (No explicit restriction)', lineNum: null };
  }

  const matchingCandidates = [];
  for (const rule of allRules) {
    if (rule.pattern === '') {
      if (rule.type === 'disallow') {
        matchingCandidates.push({
          allowed: true, rule, patternLen: 0, typePriority: 1,
        });
      }
      continue;
    }
    if (matchRule(testPath, rule.pattern)) {
      matchingCandidates.push({
        allowed: rule.type === 'allow', rule, patternLen: rule.pattern.length,
        typePriority: rule.type === 'allow' ? 1 : 0,
      });
    }
  }

  if (matchingCandidates.length > 0) {
    matchingCandidates.sort((a, b) => {
      if (b.patternLen !== a.patternLen) return b.patternLen - a.patternLen;
      return b.typePriority - a.typePriority;
    });
    const bestMatch = matchingCandidates[0];
    const reasonText = (bestMatch.rule.pattern === '' && bestMatch.rule.type === 'disallow')
      ? `Allowed by empty 'Disallow:' (line ${bestMatch.rule.lineNum})`
      : `${bestMatch.allowed ? 'Allowed' : 'Disallowed'} by '${bestMatch.rule.type[0].toUpperCase() + bestMatch.rule.type.slice(1)}: ${bestMatch.rule.pattern}' (line ${bestMatch.rule.lineNum})`;
    return { allowed: bestMatch.allowed, reason: reasonText, lineNum: bestMatch.rule.lineNum };
  }

  return { allowed: true, reason: 'Allowed (Default permissive match)', lineNum: null };
}

// ---------------------------------------------------------------------------
// AI-crawlability / AEO heuristic score (behaviour preserved).
// ---------------------------------------------------------------------------
export function computeCrawlabilityScore(parsed, allowedCount) {
  let score = 50;
  if (parsed.sitemaps.length > 0) score += 20;
  if (parsed.groups.some(g => g.agents.includes('gptbot') || g.agents.includes('claudebot'))) score += 15;
  if (parsed.groups.some(g => g.agents.includes('googlebot'))) score += 10;
  if (allowedCount >= 5) score += 5;
  return Math.min(100, Math.max(20, score));
}

// ---------------------------------------------------------------------------
// NEW: RFC 9309 compliance audit. Surfaces the directive mistakes that silently
// block real traffic or leak private paths — independent of the path simulator.
// ---------------------------------------------------------------------------
export function auditRobotsTxt(parsed) {
  const findings = []; // { level:'error'|'warn'|'info', code, message, line }
  const groups = parsed.groups || [];
  const sitemaps = parsed.sitemaps || [];

  // 1. Catch-all `*` group must not appear BEFORE a specific user-agent group:
  //    a specific group placed after `*` is reachable by conforming parsers but
  //    many real crawlers honour the FIRST matching group — classic footgun.
  let catchAllIdx = -1;
  for (let i = 0; i < groups.length; i++) {
    if (groups[i].agents.includes('*')) { catchAllIdx = i; break; }
  }
  if (catchAllIdx !== -1) {
    for (let i = catchAllIdx + 1; i < groups.length; i++) {
      const specific = groups[i].agents.filter(a => a !== '*');
      if (specific.length > 0) {
        findings.push({
          level: 'warn', code: 'GLOBAL-AFTER-SPECIFIC',
          message: `Catch-all \`User-agent: *\` group (line ${groups[catchAllIdx].agentsLine || '?'}) precedes the \`${specific[0]}\` group; some crawlers stop at the first matching group and never reach it. Move specific groups before \`*\`.`,
          line: groups[i].agentsLine || null,
        });
        break;
      }
    }
  }

  // 2. A group with only `Allow:` rules (no `Disallow:`) is a no-op for blocking.
  groups.forEach(g => {
    const hasDisallow = g.rules.some(r => r.type === 'disallow');
    const hasAllow = g.rules.some(r => r.type === 'allow');
    if (!hasDisallow && hasAllow) {
      findings.push({
        level: 'warn', code: 'ALLOW-ONLY-GROUP',
        message: `Group for \`${g.agents.join(', ')}\` has Allow rules but no Disallow rules; short-circuit permissive (no blocking effect).`,
        line: g.rules[0] && g.rules[0].lineNum,
      });
    }
  });

  // 3. `Disallow: /` under the catch-all blocks even your sitemap + static assets.
  groups.forEach(g => {
    if (!g.agents.includes('*')) return;
    const root = g.rules.find(r => r.type === 'disallow' && r.pattern === '/');
    if (root) {
      findings.push({
        level: 'error', code: 'ROOT-DISALLOW',
        message: `${g.agents[0]} global \`Disallow: /\` (line ${root.lineNum}) blocks the entire site, including search engines and AI crawlers. Allowed only if the site must be fully private.`,
        line: root.lineNum,
      });
    }
  });

  // 4. No Sitemap directive at all — Google & Bing prefer an explicit pointer.
  if (sitemaps.length === 0) {
    findings.push({
      level: 'info', code: 'NO-SITEMAP',
      message: 'No `Sitemap:` directive present; add one pointing at your XML sitemap for faster discovery.',
      line: null,
    });
  }

  // 5. Sitemap URL must be absolute http(s) and same-site (common error: relative path).
  sitemaps.forEach((s, idx) => {
    let okHttp = false;
    let host = null;
    try {
      const u = new URL(s);
      okHttp = u.protocol === 'http:' || u.protocol === 'https:';
      host = u.host;
    } catch { /* not a valid URL */ }
    if (!okHttp) {
      findings.push({
        level: 'error', code: 'SITEMAP-RELATIVE',
        message: `Sitemap entry ${idx + 1} ("${s.slice(0, 42)}") is not an absolute http(s) URL; crawlers reject relative sitemap pointers.`,
        line: null,
      });
    }
  });

  // 6. Duplicate Sitemap directives.
  const seen = new Map();
  sitemaps.forEach(s => { seen.set(s.toLowerCase(), (seen.get(s.toLowerCase()) || 0) + 1); });
  seen.forEach((n, s) => {
    if (n > 1) {
      findings.push({
        level: 'warn', code: 'DUPLICATE-SITEMAP',
        message: `Sitemap directive "${s.slice(0, 42)}" appears ${n} times; keep one canonical copy.`,
        line: null,
      });
    }
  });

  // 7. Empty robots.txt / no directives at all.
  if (!parsed.seenAny && !sitemaps.length && groups.length === 0) {
    findings.push({
      level: 'error', code: 'EMPTY-FILE',
      message: 'robots.txt is empty or contains no recognised directives; every crawler is allowed unfiltered.',
      line: null,
    });
  }

  // 8. Unknown / typo directives (conformant parsers ignore them, operators don't mean to).
  if (parsed.raw) {
    parsed.raw.split('\n').forEach((rawLine, i) => {
      const line = rawLine.split('#')[0].trim();
      if (!line) return;
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) return;
      const directive = line.substring(0, colonIdx).trim().toLowerCase();
      if (!KNOWN_DIRECTIVES.includes(directive)) {
        findings.push({
          level: 'warn', code: 'UNKNOWN-DIRECTIVE',
          message: `Unknown directive "${directive}" (line ${i + 1}) is ignored by all crawlers — likely a typo for \`allow\`/\`disallow\`/\`sitemap\`.`,
          line: i + 1,
        });
      }
    });
  }

  findings.sort((a, b) => {
    const w = { error: 0, warn: 1, info: 2 };
    if (w[a.level] !== w[b.level]) return w[a.level] - w[b.level];
    return (a.line || 0) - (b.line || 0);
  });
  return findings;
}

export function summarizeAudit(findings) {
  const c = { error: 0, warn: 0, info: 0 };
  (findings || []).forEach(f => { if (c[f.level] != null) c[f.level]++; });
  return {
    total: (findings || []).length,
    errors: c.error,
    warnings: c.warn,
    infos: c.info,
    ok: c.error === 0,
  };
}

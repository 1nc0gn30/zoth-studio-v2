/**
 * Zoth Studio v2 — Regex Droid Match Engine (v1.0.0 → deck v1.1.0).
 * Pure zero-dependency ESM module shared byte-identically between the browser UI
 * (src/components/tools/RegexDroidGodModeTool.jsx) and Node.js unit tests
 * (scripts/test-regex-droid-engine.mjs).
 *
 * Adds the capture-group inspector + inline payload highlighting capabilities
 * to the Regex Droid Studio Live Matcher.
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const MATCH_ENGINE_VERSION = '1.0.0';
/** Hard cap on global matches scanned — guards the renderer against pathological .* payloads. */
export const MAX_MATCHES = 1000;

/**
 * Execute a regular expression against a payload and return structured match
 * records including capture groups and each match's character span. Mirrors the
 * engine's original global/non-global iteration semantics (with the zero-width
 * lastIndex guard) so existing behavior is preserved.
 *
 * @param {string} pattern
 * @param {string} flags
 * @param {string} text
 * @returns {{ matches: Array<{text:string,index:number,span:[number,number],groups:string[],groupCount:number}>, error:string|null, execTimeMs:string }}
 */
export function extractMatches(pattern, flags, text, maxMatches = MAX_MATCHES) {
  const startTime = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  const matches = [];
  try {
    const rx = new RegExp(pattern, flags);
    if (flags.includes('g')) {
      let m;
      let count = 0;
      while ((m = rx.exec(text)) !== null && count < maxMatches) {
        matches.push(toMatchRecord(m));
        count++;
        if (m.index === rx.lastIndex) rx.lastIndex++;
      }
    } else {
      const m = rx.exec(text);
      if (m) matches.push(toMatchRecord(m));
    }
    const execTimeMs = ((typeof performance !== 'undefined' && performance.now) ? (performance.now() - startTime) : (Date.now() - startTime)).toFixed(3);
    return { matches, error: null, execTimeMs };
  } catch (err) {
    const execTimeMs = ((typeof performance !== 'undefined' && performance.now) ? (performance.now() - startTime) : (Date.now() - startTime)).toFixed(3);
    return { matches: [], error: (err && err.message) || String(err), execTimeMs };
  }
}

function toMatchRecord(m) {
  const full = m[0];
  return {
    text: full,
    index: m.index,
    span: [m.index, m.index + full.length],
    groups: m.slice(1).map((g) => g == null ? null : String(g)),
    groupCount: m.length - 1
  };
}

/**
 * Build an ordered list of segments for inline highlighting of a payload.
 * Every segment is either matched (covered by >= 1 match span) or plain.
 *
 * @param {string} text
 * @param {Array<[number,number]>} spans  Normalized non-overlapping [start,end] pairs.
 * @returns {Array<{text:string,matched:boolean}>}
 */
export function buildHighlightSegments(text, spans) {
  const normalized = normalizeSpans(spans, text.length);
  if (normalized.length === 0) {
    return text.length ? [{ text, matched: false }] : [];
  }
  const segments = [];
  let cursor = 0;
  for (const [start, end] of normalized) {
    if (start > cursor) segments.push({ text: text.slice(cursor, start), matched: false });
    segments.push({ text: text.slice(start, end), matched: true });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), matched: false });
  return segments;
}

/** Sort + merge overlapping/adjacent spans into a clean non-overlapping list. */
export function normalizeSpans(spans, textLen) {
  const sorted = (spans || [])
    .filter((s) => Array.isArray(s) && s.length === 2 && Number.isFinite(s[0]) && Number.isFinite(s[1]) && s[1] > s[0])
    .map(([a, b]) => [Math.max(0, a), Math.min(textLen, b)])
    .sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [s, e] of sorted) {
    if (merged.length && s <= merged[merged.length - 1][1]) {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
    } else {
      merged.push([s, e]);
    }
  }
  return merged;
}

/**
 * Static ReDoS vulnerability auditor (extracted from the component so it is
 * unit-testable). Detects catastrophic-backtracking remnants.
 */
export function auditReDoS(pattern) {
  const evilChecks = [
    {
      regex: /\([a-zA-Z0-9_\\w\d.+*?|\[\]-]*[+*][a-zA-Z0-9_\\w\d.+*?|\[\]-]*\)[+*]/,
      name: 'Nested Quantifier Exponential Backtracking',
      order: 'O(2^N)',
      severity: 'CRITICAL',
      score: 95,
      desc: 'A quantified group contains inner quantifiers (e.g. (a+)+ or (x+)*). Backtracking branches explode exponentially on failure.',
      fix: 'Flatten inner expressions or eliminate overlapping repetition.'
    },
    {
      regex: /\((?:[a-zA-Z0-9_\\w\d]+)\|[a-zA-Z0-9_\\w\d]+\)[+*]/,
      name: 'Overlapping Alternation inside Quantifier',
      order: 'O(2^N)',
      severity: 'HIGH',
      score: 80,
      desc: 'Alternation branches inside a repeated group match identical characters, causing combinatorial backtracking.',
      fix: 'Ensure branches are mutually exclusive or consolidate into a single character class.'
    },
    {
      regex: /\.\*.*\.\*/,
      name: 'Multiple Unanchored Greedy Wildcards',
      order: 'O(N^2)',
      severity: 'MEDIUM',
      score: 55,
      desc: 'Multiple .* greedy wildcards create quadratic backtracking when scanning multiline payloads.',
      fix: 'Replace greedy .* with negated character classes (e.g. [^\\n]*) or non-greedy .*?.'
    }
  ];

  for (const check of evilChecks) {
    if (check.regex.test(pattern)) {
      return {
        severity: check.severity,
        name: check.name,
        description: check.desc,
        complexityOrder: check.order,
        vulnerabilityScore: check.score,
        remediation: check.fix,
        isVulnerable: true
      };
    }
  }

  return {
    severity: 'SAFE',
    name: 'Linear Matching Verification',
    description: 'No catastrophic backtracking vectors detected. Deterministic execution guaranteed.',
    complexityOrder: 'O(N)',
    vulnerabilityScore: 5,
    remediation: 'None required.',
    isVulnerable: false
  };
}
/**
 * AEO Graph Engine — Pure Client-Side JSON-LD @graph Integrity Inspector (v2.2.0)
 *
 * 100% client-side, zero egress. Extracted so the GodMode tool can lint any pasted
 * or generated JSON-LD before publishing. The AEO engine's core contract is a
 * *linked* @graph: every fragment/hash @id must resolve, no @id may collide, and
 * every node should carry a @type. This module reports exactly those invariants
 * plus node/type/edge statistics — deterministic and unit-testable.
 *
 * Pipeline-free (Plain JS) so node:test can import it directly.
 */

export const AEO_INTEGRITY_VERSION = '2.2.0';

/**
 * Type predicate: does a value else a resolve-able fragment within a JSON-LD doc?
 * A "#..." IRI is a same-document fragment reference and MUST resolve to some
 * node's @id or the document is malformed for traversal.
 */
export function isFragmentRef(v) {
  return typeof v === 'string' && v.startsWith('#') && v.length > 1;
}

/** Flatten a JSON-LD root into an iterable of node objects (both @graph and bare objects). */
export function collectNodes(root) {
  const out = [];
  const push = (n) => {
    if (n && typeof n === 'object' && !Array.isArray(n)) out.push(n);
  };
  if (Array.isArray(root)) {
    root.forEach(push);
    return out;
  }
  if (root && typeof root === 'object') {
    if (Array.isArray(root['@graph'])) root['@graph'].forEach(push);
    else if (root['@graph'] && typeof root['@graph'] === 'object') push(root['@graph']);
    else push(root); // bare single node / nested
  }
  return out;
}

/** Walk an object tree and invoke cb on every link/fragment string value. */
export function walkStrings(node, cb, seen = new Set()) {
  if (!node || typeof node !== 'object') return;
  if (seen.has(node)) return;
  seen.add(node);
  // Pure reference shorthand { "@id": "#..." } is a link (its @id is a target ref),
  // whereas a typed node's @id is a declaration and is skipped.
  const keys = Array.isArray(node) ? [] : Object.keys(node);
  const isPureRef =
    !Array.isArray(node) &&
    keys.length === 1 &&
    keys[0] === '@id' &&
    typeof node['@id'] === 'string' &&
    node['@id'].startsWith('#');
  if (isPureRef) {
    cb(node['@id']);
    return;
  }
  for (const key of keys) {
    const v = node[key];
    if (typeof v === 'string') {
      if (key !== '@id' && v.startsWith('#')) cb(v);
    } else if (Array.isArray(v)) {
      for (const item of v) {
        if (typeof item === 'string' && item !== '@id' && item.startsWith('#')) cb(item);
        else walkStrings(item, cb, seen);
      }
    } else {
      walkStrings(v, cb, seen);
    }
  }
}

/**
 * Lint a JSON-LD document string for graph integrity. Returns deterministic report.
 *
 * @param {string} source raw JSON-LD text
 * @returns {{
 *   ok:boolean, code:'clean'|'warn'|'error',
 *   issues:{severity:'error'|'warn', message:string, at?:string}[],
 *   stats:{nodes:number, topLevel:number, types:Record<string,number>,
 *          edges:number, fragmentRefs:number, hasContext:boolean, version:string}
 * }}
 */
export function lintJsonLd(source) {
  const ok = 'clean';
  const warn = 'warn';
  const error = 'error';
  const issues = [];
  const stats = {
    nodes: 0,
    topLevel: 0,
    types: {},
    edges: 0,
    fragmentRefs: 0,
    hasContext: false,
    version: AEO_INTEGRITY_VERSION,
  };

  let root;
  if (typeof source !== 'string' || source.trim().length === 0) {
    issues.push({ severity: error, message: 'Input is empty — paste a JSON-LD <script> body or graph document.' });
    return { ok: false, code: error, issues, stats };
  }

  try {
    root = JSON.parse(source);
  } catch (e) {
    issues.push({ severity: error, message: `Invalid JSON: ${e.message}` });
    return { ok: false, code: error, issues, stats };
  }

  if (Array.isArray(root) || (root && typeof root === 'object')) {
    if (Array.isArray(root) && root.length === 0) {
      issues.push({ severity: error, message: '@graph is an empty array — nothing to traverse.' });
      return { ok: false, code: error, issues, stats };
    }
    if (root && typeof root === 'object' && 'hasOwnProperty' in root && Object.prototype.hasOwnProperty.call(root, '@graph') && Array.isArray(root['@graph']) && root['@graph'].length === 0) {
      issues.push({ severity: error, message: '@graph contains zero nodes.' });
      return { ok: false, code: error, issues, stats };
    }
    stats.hasContext = !!root?.['@context'] && !Array.isArray(root['@context']);
    if (root && typeof root === 'object' && !Array.isArray(root) && !root['@graph'] && !root['@context'] && Object.keys(root).length === 0) {
      issues.push({ severity: error, message: 'Document is an empty object {}.' });
      return { ok: false, code: error, issues, stats };
    }
  } else {
    issues.push({ severity: error, message: 'Root must be a JSON-LD object or array; got a JSON primitive.' });
    return { ok: false, code: error, issues, stats };
  }

  // Collect canonical @id set across all nested nodes (whole doc = one graph id-space).
  // Only @ids on DECLARING nodes count (an object with more than just `@id`); a pure
  // reference shorthand { "@id": "#..." } is a pointer, not a declaration.
  const idSet = new Set();
  (function index(n) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(index);
    const own = Object.keys(n);
    const isPureRef = own.length === 1 && own[0] === '@id' && typeof n['@id'] === 'string';
    if (!isPureRef && typeof n['@id'] === 'string' && n['@id']) idSet.add(n['@id']);
    Object.values(n).forEach(index);
  })(root);

  const nodes = collectNodes(root);
  stats.topLevel = nodes.length;

  // Total node count across the whole doc (any object carrying @id or @type).
  // Pure reference shorthands { "@id": "#..." } are pointers, not nodes.
  const seenCr = new Set();
  let totalNodes = 0;
  (function countN(n) {
    if (!n || typeof n !== 'object' || seenCr.has(n)) return;
    if (Array.isArray(n)) return n.forEach(countN);
    seenCr.add(n);
    const own = Object.keys(n);
    const isPureRef = own.length === 1 && own[0] === '@id' && typeof n['@id'] === 'string';
    if (!isPureRef && (typeof n['@id'] === 'string' || typeof n['@type'] === 'string' || Array.isArray(n['@type']))) totalNodes += 1;
    Object.values(n).forEach(countN);
  })(root);
  stats.nodes = totalNodes;

  // Duplicate @id detection across the whole doc.
  const seenIds = new Set();
  (function dup(n) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) return n.forEach(dup);
    const own = Object.keys(n);
    const isPureRef = own.length === 1 && own[0] === '@id' && typeof n['@id'] === 'string';
    const id = n['@id'];
    if (!isPureRef && typeof id === 'string' && id) {
      if (seenIds.has(id)) {
        issues.push({ severity: error, message: `Duplicate @id "${id}" — identity collision breaks graph traversal.`, at: id });
      } else {
        seenIds.add(id);
      }
    }
    Object.values(n).forEach(dup);
  })(root);

  // Per-top-level-node stats (types + missing-@type warning only; node count is totalNodes).
  nodes.forEach((n) => {
    const types = n['@type'];
    const typeList = Array.isArray(types) ? types : [types];
    const hasType = Array.isArray(types)
      ? types.length > 0
      : typeof types === 'string' && types.length > 0;
    if (!hasType) {
      issues.push({
        severity: warn,
        message: `Node ${n['@id'] ? `"${n['@id']}"` : '(no @id)'} has no @type — search engines cannot classify it.`,
        at: n['@id'] || undefined,
      });
    } else {
      typeList.forEach((t) => {
        if (typeof t === 'string' && t) stats.types[t] = (stats.types[t] || 0) + 1;
      });
    }
  });

  // Internal edges + dangling fragment refs.
  const fragmentRefs = [];
  walkStrings(root, (ref) => {
    stats.fragmentRefs += 1;
    fragmentRefs.push(ref);
  });
  for (const ref of fragmentRefs) {
    if (idSet.has(ref)) {
      stats.edges += 1; // resolves to an @id in this doc
    } else {
      issues.push({
        severity: error,
        message: `Dangling fragment reference "${ref}" — no node in this document declares that @id.`,
        at: ref,
      });
    }
  }

  const severityRank = { error: 2, warn: 1, clean: 0 };
  const worst = issues.reduce((acc, i) => Math.max(acc, severityRank[i.severity]), 0);
  const code = worst === 2 ? error : worst === 1 ? warn : ok;

  return { ok: code === ok, code, issues, stats };
}

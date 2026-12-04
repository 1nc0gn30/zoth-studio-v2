import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AEO_INTEGRITY_VERSION,
  buildGraphModel,
  collectNodes,
  isFragmentRef,
  lintJsonLd,
  walkStrings,
} from '../src/utils/aeoGraphIntegrity.js';

const GOOD = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': '#org', name: 'Acme' },
    { '@type': 'WebSite', '@id': '#site', url: 'https://acme.test/', publisher: { '@id': '#org' } },
  ],
});

test('lintJsonLd: valid linked graph is clean with correct stats', () => {
  const r = lintJsonLd(GOOD);
  assert.equal(r.ok, true);
  assert.equal(r.code, 'clean');
  assert.equal(r.issues.length, 0);
  assert.equal(r.stats.nodes, 2);
  assert.equal(r.stats.topLevel, 2);
  assert.equal(r.stats.edges, 1); // #org referenced by publisher -> resolves
  assert.equal(r.stats.fragmentRefs, 1);
  assert.equal(r.stats.hasContext, true);
  assert.deepEqual(r.stats.types, { Organization: 1, WebSite: 1 });
  assert.equal(r.stats.version, AEO_INTEGRITY_VERSION);
});

test('lintJsonLd: empty input returns error without throwing', () => {
  const r = lintJsonLd('');
  assert.equal(r.ok, false);
  assert.equal(r.code, 'error');
  assert.ok(r.issues.some((i) => i.severity === 'error'));
});

test('lintJsonLd: malformed JSON reports the parse error', () => {
  const r = lintJsonLd('{ "unterminated": ');
  assert.equal(r.code, 'error');
  assert.ok(r.issues[0].severity === 'error');
  assert.match(r.issues[0].message, /Invalid JSON/);
});

test('lintJsonLd: primitive root is rejected', () => {
  assert.equal(lintJsonLd('42').code, 'error');
  assert.equal(lintJsonLd('"hello"').code, 'error');
});

test('lintJsonLd: duplicate @id collides regardless of nesting depth', () => {
  const src = JSON.stringify({
    '@graph': [
      { '@type': 'Person', '@id': '#a', name: 'x' },
      { '@type': 'Person', '@id': '#a', name: 'y' },
    ],
  });
  const r = lintJsonLd(src);
  assert.equal(r.code, 'error');
  assert.ok(r.issues.some((i) => /Duplicate @id "#a"/.test(i.message)));
});

test('lintJsonLd: dangling fragment reference is an error', () => {
  const src = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [{ '@type': 'Article', '@id': '#art', mentions: { '@id': '#missing' } }],
  });
  const r = lintJsonLd(src);
  assert.equal(r.code, 'error');
  assert.ok(r.issues.some((i) => /Dangling fragment reference "#missing"/.test(i.message)));
  assert.equal(r.stats.fragmentRefs, 1);
  assert.equal(r.stats.edges, 0);
});

test('lintJsonLd: resolving fragment counts as an edge, not an error', () => {
  const src = JSON.stringify({
    '@graph': [
      { '@type': 'WebSite', '@id': '#site' },
      { '@type': 'WebPage', '@id': '#page', isPartOf: { '@id': '#site' } },
    ],
  });
  const r = lintJsonLd(src);
  assert.equal(r.code, 'clean');
  assert.equal(r.stats.edges, 1);
  assert.equal(r.stats.fragmentRefs, 1);
});

test('lintJsonLd: missing @type is a warning, document still passes as clean-ish', () => {
  const src = JSON.stringify({ '@graph': [{ '@id': '#anon', name: 'no type' }] });
  const r = lintJsonLd(src);
  assert.equal(r.code, 'warn');
  assert.ok(r.issues.some((i) => i.severity === 'warn' && /no @type/.test(i.message)));
  assert.equal(r.ok, false);
});

test('lintJsonLd: nested (non-top-level) nodes are counted too', () => {
  const src = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': '#org',
        founder: { '@type': 'Person', '@id': '#p', name: 'Ada' },
      },
    ],
  });
  const r = lintJsonLd(src);
  assert.equal(r.stats.nodes, 2);
  assert.equal(r.code, 'clean'); // both nested nodes typed
});

test('lintJsonLd: empty @graph is an error', () => {
  assert.equal(lintJsonLd('{"@graph":[]}').code, 'error');
  assert.equal(lintJsonLd('[]').code, 'error');
});

test('collectNodes: expands @graph array, ignores root wrapper', () => {
  const nodes = collectNodes(JSON.parse(GOOD));
  assert.equal(nodes.length, 2);
  assert.equal(nodes[0]['@type'], 'Organization');
});

test('collectNodes: bare (non-graph) object is a single node', () => {
  const nodes = collectNodes({ '@type': 'Thing', '@id': '#t' });
  assert.equal(nodes.length, 1);
  assert.equal(nodes[0]['@id'], '#t');
});

test('isFragmentRef: only non-empty #-prefixed strings', () => {
  assert.equal(isFragmentRef('#org'), true);
  assert.equal(isFragmentRef('#'), false);
  assert.equal(isFragmentRef('org'), false);
  assert.equal(isFragmentRef(42), false);
  assert.equal(isFragmentRef(null), false);
});

test('walkStrings: yields fragment refs but skips @id keys themselves', () => {
  const refs = [];
  walkStrings(
    { '@id': '#skip', '@type': 'X', link: '#use', nested: { other: '#deep' } },
    (r) => refs.push(r)
  );
  assert.deepEqual(refs.sort(), ['#deep', '#use']);
});

test('buildGraphModel: extracts nodes with labels, types and resolved edges', () => {
  const m = buildGraphModel(GOOD);
  assert.equal(m.ok, true);
  assert.equal(m.meta.nodeCount, 2);
  assert.equal(m.meta.edgeCount, 1);
  assert.equal(m.meta.typeCount, 2);
  assert.equal(m.meta.version, AEO_INTEGRITY_VERSION);
  assert.deepEqual(
    m.nodes.map((n) => n.id),
    ['#org', '#site']
  );
  assert.deepEqual(m.edges[0].prop, '1->0->ref'); // #site.publisher -> { "@id": "#org" } shorthand
  assert.deepEqual(m.dangling, []);
});

test('buildGraphModel: is fully deterministic for identical input', () => {
  const a = buildGraphModel(GOOD);
  const b = buildGraphModel(GOOD);
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

test('buildGraphModel: labels fall back to @id when no name/headline/title/url', () => {
  const src = JSON.stringify({
    '@graph': [{ '@type': 'WebPage', '@id': '#p', isPartOf: { '@id': '#site' } }],
  });
  const m = buildGraphModel(src);
  assert.equal(m.nodes.length, 1);
  assert.equal(m.nodes[0].label, '#p');
});

test('buildGraphModel: pure reference shorthand becomes an edge, never a node', () => {
  const src = JSON.stringify({
    '@graph': [
      { '@type': 'WebSite', '@id': '#site' },
      { '@type': 'WebPage', '@id': '#page', isPartOf: { '@id': '#site' } },
    ],
  });
  const m = buildGraphModel(src);
  assert.equal(m.meta.nodeCount, 2); // #site + #page, NOT the bare { "@id": "#site" } shorthand
  assert.equal(m.meta.edgeCount, 1);
  assert.deepEqual(m.dangling, []);
  assert.equal(m.nodes[0].id, '#site');
  assert.equal(m.nodes[1].id, '#page');
});

test('buildGraphModel: dangling refs are reported with owner index, ok=false', () => {
  const src = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [{ '@type': 'Article', '@id': '#art', mentions: { '@id': '#missing' } }],
  });
  const m = buildGraphModel(src);
  assert.equal(m.ok, false);
  assert.equal(m.dangling.length, 1);
  assert.equal(m.dangling[0].ref, '#missing');
  assert.equal(m.dangling[0].owner, 0);
  assert.match(m.message, /dangling fragment reference/);
});

test('buildGraphModel: empty and malformed input return ok=false without throwing', () => {
  assert.equal(buildGraphModel('').ok, false);
  assert.equal(buildGraphModel('{ "unterminated": ').ok, false);
  assert.equal(buildGraphModel('42').ok, false);
  assert.match(buildGraphModel('{ "unterminated": ').message, /Invalid JSON|valid JSON/);
});

test('buildGraphModel: valid JSON with no declaring nodes yields zero node/edge counts', () => {
  const m = buildGraphModel('{ "x": 1 }');
  assert.equal(m.ok, true); // parses fine; nothing to graph
  assert.equal(m.meta.nodeCount, 0);
  assert.equal(m.meta.edgeCount, 0);
});

test('buildGraphModel: shared node type is counted once in typeCount', () => {
  const src = JSON.stringify({
    '@graph': [
      { '@type': 'Person', '@id': '#a' },
      { '@type': 'Person', '@id': '#b', knows: { '@id': '#a' } },
    ],
  });
  const m = buildGraphModel(src);
  assert.equal(m.meta.nodeCount, 2);
  assert.equal(m.meta.edgeCount, 1);
  assert.equal(m.meta.typeCount, 1); // one distinct type across both nodes
  assert.deepEqual(m.nodes[1].types, ['Person']);
});
test('buildGraphModel: a self-referencing node terminates without hanging and is deterministic', () => {
  const input = JSON.stringify({ '@graph': [
    { '@id': '#A', '@type': 'Agent', name: 'Azoth', knows: { '@id': '#A' } }
  ] });
  const r1 = buildGraphModel(input);
  const r2 = buildGraphModel(input);
  assert.equal(typeof r1.ok, 'boolean', 'must return a boolean ok');
  assert.ok(Number.isFinite(r1.meta.nodeCount), 'nodeCount must be finite');
  assert.ok(Number.isFinite(r1.meta.edgeCount), 'edgeCount must be finite');
  assert.equal(r1.meta.nodeCount, 1, 'self-reference must not duplicate the node');
  assert.equal(r1.meta.edgeCount, 1, 'knows -> self resolves as exactly one edge');
  assert.equal(JSON.stringify(r1.edges), JSON.stringify(r2.edges),
    'same input -> byte-identical edges across runs (deterministic)');
  assert.equal(JSON.stringify(r1.nodes), JSON.stringify(r2.nodes),
    'same input -> byte-identical nodes across runs (deterministic)');
});

test('buildGraphModel: parallel identical edges are deduplicated by prop, stable and deterministic', () => {
  const input = JSON.stringify({ '@graph': [
    { '@id': '#A', name: 'Azoth', linksTo: '#B', alsoLinks: '#B', ref: '#B' },
    { '@id': '#B', name: 'Bast', role: 'Warden' }
  ] });
  const r1 = buildGraphModel(input);
  const r2 = buildGraphModel(input);
  assert.equal(r1.ok, true, 'all refs resolve -> ok must be true');
  assert.ok(Number.isFinite(r1.meta.nodeCount) && r1.meta.nodeCount >= 2, 'two declared nodes');
  assert.ok(Array.isArray(r1.edges), 'edges must be an array');
  assert.equal(r1.meta.edgeCount, 3, 'A -> B via 3 distinct props = 3 resolved edges (keyed by prop, not collapsed)');
  assert.deepEqual(JSON.parse(JSON.stringify(r1.edges)), JSON.parse(JSON.stringify(r2.edges)),
    'parallel-edge micro-input is deterministic run-to-run');
});

test('buildGraphModel: a cyclic ref pair terminates and surfaces a resolved cycle, never thrown', () => {
  const input = JSON.stringify({ '@graph': [
    { '@id': '#X', dependsOn: { '@id': '#YS' } },
    { '@id': '#YS', dependsOn: { '@id': '#X' } }
  ] });
  const r = buildGraphModel(input);
  assert.equal(typeof r.ok, 'boolean', 'must not throw on a cyclic pair');
  assert.equal(r.ok, true, 'all refs resolve in the cycle -> ok must be true');
  assert.ok(Number.isFinite(r.meta.nodeCount), 'nodeCount finite on cycle input');
  assert.equal(r.meta.edgeCount, 2, 'X->YS and YS->X both become resolved edges');
});

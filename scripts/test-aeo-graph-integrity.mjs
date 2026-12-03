import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AEO_INTEGRITY_VERSION,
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

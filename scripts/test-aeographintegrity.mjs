import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  AEO_INTEGRITY_VERSION,
  isFragmentRef,
  collectNodes,
  walkStrings,
  lintJsonLd,
  buildGraphModel,
} from '../src/utils/aeoGraphIntegrity.js';

describe('AEO_INTEGRITY_VERSION', () => {
  it('exports a semver version string', () => {
    assert.equal(typeof AEO_INTEGRITY_VERSION, 'string');
    assert.match(AEO_INTEGRITY_VERSION, /^\d+\.\d+\.\d+$/);
    assert.equal(AEO_INTEGRITY_VERSION, '2.3.0');
  });
});

describe('isFragmentRef', () => {
  it('returns true for non-empty same-document fragment IRIs', () => {
    assert.equal(isFragmentRef('#org'), true);
    assert.equal(isFragmentRef('#a'), true);
    assert.equal(isFragmentRef('#section/sub-1'), true);
  });

  it('returns false for bare hash, empty string, absolute URLs, and non-strings', () => {
    assert.equal(isFragmentRef('#'), false);
    assert.equal(isFragmentRef(''), false);
    assert.equal(isFragmentRef('org'), false);
    assert.equal(isFragmentRef('https://example.com/#org'), false);
    assert.equal(isFragmentRef(' #org'), false);
    assert.equal(isFragmentRef(null), false);
    assert.equal(isFragmentRef(undefined), false);
    assert.equal(isFragmentRef(42), false);
    assert.equal(isFragmentRef({ '@id': '#org' }), false);
    assert.equal(isFragmentRef(['#org']), false);
  });
});

describe('collectNodes', () => {
  it('collects plain object nodes from @graph array while skipping non-objects', () => {
    const a = { '@id': '#a', '@type': 'Organization' };
    const b = { '@id': '#b', '@type': 'WebSite' };
    const root = {
      '@context': 'https://schema.org',
      '@graph': [a, null, 'str', 123, ['nested'], b],
    };
    const nodes = collectNodes(root);
    assert.deepEqual(nodes, [a, b]);
  });

  it('collects a single object when @graph is an object', () => {
    const solo = { '@id': '#solo', '@type': 'Person' };
    const nodes = collectNodes({ '@context': 'https://schema.org', '@graph': solo });
    assert.deepEqual(nodes, [solo]);
  });

  it('collects a bare root object when @graph is absent', () => {
    const bare = { '@context': 'https://schema.org', '@id': '#app', '@type': 'WebApplication' };
    assert.deepEqual(collectNodes(bare), [bare]);
  });

  it('collects plain objects from a top-level array', () => {
    const n1 = { '@id': '#1', '@type': 'Thing' };
    const n2 = { '@id': '#2', '@type': 'Thing' };
    assert.deepEqual(collectNodes([n1, null, 7, ['arr'], n2]), [n1, n2]);
  });

  it('returns empty array for null, undefined, and primitives', () => {
    assert.deepEqual(collectNodes(null), []);
    assert.deepEqual(collectNodes(undefined), []);
    assert.deepEqual(collectNodes('hello'), []);
    assert.deepEqual(collectNodes(99), []);
    assert.deepEqual(collectNodes(false), []);
  });
});

describe('walkStrings', () => {
  it('visits pure @id ref shorthands, direct fragment strings, and array fragment strings while skipping declaring @ids', () => {
    const doc = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@id': '#org',
          '@type': 'Organization',
          name: 'NullAI',
          url: 'https://nullai.tech',
        },
        {
          '@id': '#site',
          '@type': 'WebSite',
          publisher: { '@id': '#org' },
          mainEntity: '#app',
          mentions: ['#org', 'https://example.com', { '@id': '#faq' }],
          externalRef: { '@id': 'https://schema.org/Thing' },
        },
      ],
    };

    const collected = [];
    walkStrings(doc, (ref) => collected.push(ref));
    assert.deepEqual(collected, ['#org', '#app', '#org', '#faq']);
  });

  it('handles null, primitives, and cyclic object graphs safely without infinite recursion', () => {
    const hits = [];
    walkStrings(null, (r) => hits.push(r));
    walkStrings(undefined, (r) => hits.push(r));
    walkStrings('#str', (r) => hits.push(r));
    assert.deepEqual(hits, []);

    const cyclic = { '@id': '#root', '@type': 'Thing', link: '#target' };
    cyclic.self = cyclic;
    walkStrings(cyclic, (r) => hits.push(r));
    assert.deepEqual(hits, ['#target']);
  });
});

describe('lintJsonLd', () => {
  it('rejects empty, whitespace-only, non-string, and malformed JSON inputs', () => {
    for (const bad of ['', '   \n\t  ', null, undefined, 123, {}]) {
      const res = lintJsonLd(bad);
      assert.equal(res.ok, false);
      assert.equal(res.code, 'error');
      assert.equal(res.issues.length, 1);
      assert.equal(res.issues[0].severity, 'error');
      assert.match(res.issues[0].message, /empty/i);
      assert.equal(res.stats.version, AEO_INTEGRITY_VERSION);
    }

    const malformed = lintJsonLd('{ "@context": "https://schema.org", ');
    assert.equal(malformed.ok, false);
    assert.equal(malformed.code, 'error');
    assert.match(malformed.issues[0].message, /^Invalid JSON:/);
  });

  it('rejects JSON primitives, empty arrays, empty @graph, and empty objects', () => {
    for (const primitive of ['42', '"text"', 'true', 'null']) {
      const res = lintJsonLd(primitive);
      assert.equal(res.ok, false);
      assert.equal(res.code, 'error');
      assert.match(res.issues[0].message, /JSON primitive/);
    }

    const emptyArr = lintJsonLd('[]');
    assert.equal(emptyArr.ok, false);
    assert.equal(emptyArr.code, 'error');
    assert.match(emptyArr.issues[0].message, /empty array/);

    const emptyGraph = lintJsonLd(JSON.stringify({ '@context': 'https://schema.org', '@graph': [] }));
    assert.equal(emptyGraph.ok, false);
    assert.equal(emptyGraph.code, 'error');
    assert.match(emptyGraph.issues[0].message, /zero nodes/);

    const emptyObj = lintJsonLd('{}');
    assert.equal(emptyObj.ok, false);
    assert.equal(emptyObj.code, 'error');
    assert.match(emptyObj.issues[0].message, /empty object/);
  });

  it('validates a clean linked @graph with nested declaring nodes and multi-type nodes', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@id': '#org',
          '@type': ['Organization', 'ResearchProject'],
          name: 'Neal Frazier Tech',
          founder: {
            '@id': '#founder',
            '@type': 'Person',
            name: 'Neal Frazier',
          },
        },
        {
          '@id': '#app',
          '@type': 'WebApplication',
          name: 'AEO Graph Engine',
          publisher: { '@id': '#org' },
          author: '#founder',
          mentions: [{ '@id': '#org' }, '#founder'],
        },
      ],
    });

    const res = lintJsonLd(doc);
    assert.equal(res.ok, true);
    assert.equal(res.code, 'clean');
    assert.deepEqual(res.issues, []);
    assert.equal(res.stats.topLevel, 2);
    assert.equal(res.stats.nodes, 3); // #org, #founder (nested), #app; pure refs excluded
    assert.deepEqual(res.stats.types, {
      Organization: 1,
      ResearchProject: 1,
      WebApplication: 1,
    });
    assert.equal(res.stats.fragmentRefs, 4);
    assert.equal(res.stats.edges, 4);
    assert.equal(res.stats.hasContext, true);
    assert.equal(res.stats.version, AEO_INTEGRITY_VERSION);
  });

  it('tracks hasContext accurately for string, object, array, and missing @context', () => {
    const objCtx = lintJsonLd(JSON.stringify({
      '@context': { '@vocab': 'https://schema.org/' },
      '@id': '#n1',
      '@type': 'Thing',
    }));
    assert.equal(objCtx.ok, true);
    assert.equal(objCtx.stats.hasContext, true);

    const arrCtx = lintJsonLd(JSON.stringify({
      '@context': ['https://schema.org'],
      '@id': '#n1',
      '@type': 'Thing',
    }));
    assert.equal(arrCtx.ok, true);
    assert.equal(arrCtx.stats.hasContext, false);

    const noCtx = lintJsonLd(JSON.stringify({
      '@id': '#n1',
      '@type': 'Thing',
    }));
    assert.equal(noCtx.ok, true);
    assert.equal(noCtx.stats.hasContext, false);
  });

  it('supports bare single node, object-valued @graph, and top-level array roots', () => {
    const bare = lintJsonLd(JSON.stringify({
      '@context': 'https://schema.org',
      '@id': '#solo',
      '@type': 'SoftwareApplication',
      name: 'Solo',
    }));
    assert.equal(bare.ok, true);
    assert.equal(bare.stats.topLevel, 1);
    assert.equal(bare.stats.nodes, 1);

    const objGraph = lintJsonLd(JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': { '@id': '#only', '@type': 'Organization' },
    }));
    assert.equal(objGraph.ok, true);
    assert.equal(objGraph.stats.topLevel, 1);
    assert.equal(objGraph.stats.nodes, 1);

    const arrRoot = lintJsonLd(JSON.stringify([
      { '@id': '#a', '@type': 'Organization' },
      { '@id': '#b', '@type': 'WebSite' },
    ]));
    assert.equal(arrRoot.ok, true);
    assert.equal(arrRoot.stats.topLevel, 2);
    assert.equal(arrRoot.stats.nodes, 2);
    assert.equal(arrRoot.stats.hasContext, false);
  });

  it('warns when top-level nodes lack @type or have empty @type', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@id': '#untyped', name: 'No Type' },
        { name: 'No Id Or Type' },
        { '@id': '#empty-arr', '@type': [] },
        { '@id': '#empty-str', '@type': '' },
      ],
    });

    const res = lintJsonLd(doc);
    assert.equal(res.ok, false);
    assert.equal(res.code, 'warn');
    assert.equal(res.issues.length, 4);
    assert.ok(res.issues.every((i) => i.severity === 'warn'));
    assert.equal(res.issues[0].at, '#untyped');
    assert.equal(res.issues[1].at, undefined);
    assert.match(res.issues[1].message, /\(no @id\)/);
    assert.equal(res.issues[2].at, '#empty-arr');
    assert.equal(res.issues[3].at, '#empty-str');
  });

  it('detects duplicate declaring @ids while ignoring repeated pure reference shorthands', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@id': '#org', '@type': 'Organization', name: 'First' },
        { '@id': '#org', '@type': 'Organization', name: 'Collision' },
        {
          '@id': '#site',
          '@type': 'WebSite',
          publisher: { '@id': '#org' },
          creator: { '@id': '#org' },
        },
      ],
    });

    const res = lintJsonLd(doc);
    assert.equal(res.ok, false);
    assert.equal(res.code, 'error');
    const dupIssues = res.issues.filter((i) => i.message.includes('Duplicate @id'));
    assert.equal(dupIssues.length, 1);
    assert.equal(dupIssues[0].severity, 'error');
    assert.equal(dupIssues[0].at, '#org');
    assert.equal(res.stats.edges, 2);
  });

  it('detects dangling fragment references and escalates severity above warnings', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@id': '#site',
          // missing @type -> warn
          publisher: { '@id': '#ghost-org' },
          mentions: ['#ghost-person'],
        },
      ],
    });

    const res = lintJsonLd(doc);
    assert.equal(res.ok, false);
    assert.equal(res.code, 'error');
    assert.equal(res.stats.fragmentRefs, 2);
    assert.equal(res.stats.edges, 0);

    const warns = res.issues.filter((i) => i.severity === 'warn');
    const errors = res.issues.filter((i) => i.severity === 'error');
    assert.equal(warns.length, 1);
    assert.equal(errors.length, 2);
    assert.deepEqual(
      errors.map((e) => e.at),
      ['#ghost-org', '#ghost-person'],
    );
  });

  it('is strictly deterministic across repeated invocations', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@id': '#a', '@type': 'Organization' },
        { '@id': '#b', '@type': 'WebSite', publisher: { '@id': '#a' }, broken: '#missing' },
      ],
    });

    const first = lintJsonLd(doc);
    const second = lintJsonLd(doc);
    assert.deepEqual(first, second);
  });
});

describe('buildGraphModel', () => {
  it('returns empty error model for invalid, empty, primitive, or array root inputs', () => {
    for (const empty of ['', '   ', null, undefined, 0]) {
      const res = buildGraphModel(empty);
      assert.equal(res.ok, false);
      assert.equal(res.message, 'Input is empty or not valid JSON.');
      assert.deepEqual(res.nodes, []);
      assert.deepEqual(res.edges, []);
      assert.deepEqual(res.dangling, []);
      assert.deepEqual(res.meta, {
        nodeCount: 0,
        edgeCount: 0,
        typeCount: 0,
        version: AEO_INTEGRITY_VERSION,
      });
    }

    const badJson = buildGraphModel('{not json');
    assert.equal(badJson.ok, false);
    assert.match(badJson.message, /^Invalid JSON:/);

    for (const nonObj of ['[]', '[{"@id":"#a","@type":"Thing"}]', '123', '"str"', 'null']) {
      const res = buildGraphModel(nonObj);
      assert.equal(res.ok, false);
      assert.equal(res.message, 'Root must be a JSON-LD object.');
    }
  });

  it('extracts nodes in document order with label fallback priority, 80-char truncation, and first-wins dedupe', () => {
    const longName = 'A'.repeat(105);
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@id': '#n0', '@type': 'Article', name: longName, headline: 'Ignored Headline' },
        { '@id': '#n1', '@type': ['Article', 42, 'NewsArticle'], headline: 'Headline Label', title: 'Ignored' },
        { '@id': '#n2', '@type': 'WebPage', title: 'Title Label', url: 'https://example.com' },
        { '@id': '#n3', '@type': 'WebPage', url: 'https://nullai.tech' },
        { '@id': '#n4', '@type': 'Thing' }, // falls back to @id
        { '@id': '#n0', '@type': 'Duplicate', name: 'Should Be Ignored' },
      ],
    });

    const model = buildGraphModel(doc);
    assert.equal(model.ok, true);
    assert.equal(model.nodes.length, 5);
    assert.deepEqual(model.nodes[0], {
      index: 0,
      id: '#n0',
      label: 'A'.repeat(80),
      types: ['Article'],
    });
    assert.deepEqual(model.nodes[1], {
      index: 1,
      id: '#n1',
      label: 'Headline Label',
      types: ['Article', 'NewsArticle'],
    });
    assert.deepEqual(model.nodes[2], {
      index: 2,
      id: '#n2',
      label: 'Title Label',
      types: ['WebPage'],
    });
    assert.deepEqual(model.nodes[3], {
      index: 3,
      id: '#n3',
      label: 'https://nullai.tech',
      types: ['WebPage'],
    });
    assert.deepEqual(model.nodes[4], {
      index: 4,
      id: '#n4',
      label: '#n4',
      types: ['Thing'],
    });
    // Distinct types: Article, NewsArticle, WebPage, Thing = 4
    assert.equal(model.meta.nodeCount, 5);
    assert.equal(model.meta.edgeCount, 0);
    assert.equal(model.meta.typeCount, 4);
    assert.equal(model.meta.version, AEO_INTEGRITY_VERSION);
    assert.equal(model.message, 'Extracted 5 nodes and 0 resolved edges.');
  });

  it('extracts and deduplicates edges from pure refs, string props, array props, and nested nodes', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@id': '#org',
          '@type': 'Organization',
          name: 'Org',
          founder: {
            '@id': '#person',
            '@type': 'Person',
            name: 'Founder',
            worksFor: '#org',
          },
        },
        {
          '@id': '#site',
          '@type': 'WebSite',
          name: 'Site',
          publisher: { '@id': '#org' },
          creator: { '@id': '#org' }, // duplicate pure-ref edge from #site -> #org (deduped)
          author: '#person',
          mentions: ['#person', '#person', '#', { '@id': 'https://example.com' }], // duplicate in same prop deduped; bare '#' and external URL ignored
        },
      ],
    });

    const model = buildGraphModel(doc);
    assert.equal(model.ok, true);
    assert.deepEqual(model.dangling, []);
    // Nodes: 0=#org, 1=#person, 2=#site
    assert.deepEqual(
      model.nodes.map((n) => [n.index, n.id]),
      [
        [0, '#org'],
        [1, '#person'],
        [2, '#site'],
      ],
    );
    assert.deepEqual(model.edges, [
      { index: 0, from: 1, to: 0, prop: '1->0->worksFor' },
      { index: 1, from: 2, to: 0, prop: '2->0->ref' },
      { index: 2, from: 2, to: 1, prop: '2->1->author' },
      { index: 3, from: 2, to: 1, prop: '2->1->mentions' },
    ]);
    assert.equal(model.meta.nodeCount, 3);
    assert.equal(model.meta.edgeCount, 4);
    assert.equal(model.message, 'Extracted 3 nodes and 4 resolved edges.');
  });

  it('formats singular message for 1 node and 1 resolved edge', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@id': '#self',
      '@type': 'Thing',
      sameAs: '#self',
    });

    const model = buildGraphModel(doc);
    assert.equal(model.ok, true);
    assert.equal(model.meta.nodeCount, 1);
    assert.equal(model.meta.edgeCount, 1);
    assert.equal(model.message, 'Extracted 1 node and 1 resolved edge.');
  });

  it('records dangling references with owner indices and sets ok=false', () => {
    const singleDangling = buildGraphModel(JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@id': '#a', '@type': 'WebSite', publisher: { '@id': '#missing-org' } },
      ],
    }));
    assert.equal(singleDangling.ok, false);
    assert.deepEqual(singleDangling.dangling, [
      { index: 0, ref: '#missing-org', owner: 0 },
    ]);
    assert.equal(
      singleDangling.message,
      '1 dangling fragment reference — graph has unresolved links.',
    );

    const multiDangling = buildGraphModel(JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@id': '#a', '@type': 'Organization', parent: '#ghost1' },
        { '@id': '#b', '@type': 'WebSite', refs: ['#ghost2', { '@id': '#ghost3' }] },
      ],
    }));
    assert.equal(multiDangling.ok, false);
    // In mixed arrays, object pure-refs recurse during iteration before buffered string refs are flushed.
    assert.deepEqual(multiDangling.dangling, [
      { index: 0, ref: '#ghost1', owner: 0 },
      { index: 1, ref: '#ghost3', owner: 1 },
      { index: 2, ref: '#ghost2', owner: 1 },
    ]);
    assert.equal(
      multiDangling.message,
      '3 dangling fragment references — graph has unresolved links.',
    );
  });

  it('handles an empty JSON object cleanly with zero nodes and zero edges', () => {
    const model = buildGraphModel('{}');
    assert.equal(model.ok, true);
    assert.deepEqual(model.nodes, []);
    assert.deepEqual(model.edges, []);
    assert.deepEqual(model.dangling, []);
    assert.equal(model.message, 'Extracted 0 nodes and 0 resolved edges.');
  });

  it('is strictly deterministic across repeated invocations', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@id': '#org', '@type': 'Organization', name: 'NullAI' },
        { '@id': '#app', '@type': 'WebApplication', name: 'Zoth', publisher: { '@id': '#org' } },
      ],
    });
    assert.deepEqual(buildGraphModel(doc), buildGraphModel(doc));
  });
});

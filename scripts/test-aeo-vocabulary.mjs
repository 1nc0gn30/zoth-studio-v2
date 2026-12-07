import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AEO_VOCAB_VERSION,
  SCHEMA_TYPES,
  SCHEMA_PROPERTIES,
  damerauLevenshtein,
  suggestCloseMatch,
  validateVocabulary,
} from '../src/utils/aeoVocabulary.js';

const GOOD = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', '@id': '#org', name: 'Acme', url: 'https://acme.test/' },
    { '@type': 'WebSite', '@id': '#site', url: 'https://acme.test/', publisher: { '@id': '#org' } },
    {
      '@type': 'FAQPage',
      mainEntity: [
        { '@type': 'Question', name: 'Q?', acceptedAnswer: { '@type': 'Answer', text: 'A.' } },
      ],
    },
  ],
});

test('validateVocabulary: clean document passes with correct stats', () => {
  const r = validateVocabulary(GOOD);
  assert.equal(r.ok, true);
  assert.equal(r.code, 'clean');
  assert.equal(r.issues.length, 0);
  assert.equal(r.stats.typesUsed, 5); // Organization, WebSite, FAQPage, Question, Answer
  assert.equal(r.stats.propsUsed, 6); // name, url, publisher, mainEntity, acceptedAnswer, text
  assert.equal(r.stats.unknownTypes.length, 0);
  assert.equal(r.stats.unknownProps.length, 0);
  assert.equal(r.stats.version, AEO_VOCAB_VERSION);
});

test('validateVocabulary: unknown @type is an error with a typo suggestion', () => {
  const src = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [{ '@type': 'Organisation', name: 'Acme' }],
  });
  const r = validateVocabulary(src);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'error');
  assert.ok(r.issues.some((i) => i.severity === 'error' && /Organisation/.test(i.message)));
  assert.ok(r.issues.some((i) => /Organization/.test(i.message))); // suggestion present
  assert.deepEqual(r.stats.unknownTypes, ['Organisation']);
  assert.equal(r.stats.suggestions['Organisation'], 'Organization');
});

test('validateVocabulary: unknown property is a warn with a typo suggestion', () => {
  const src = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [{ '@type': 'Organization', name: 'Acme', descripton: 'typo' }],
  });
  const r = validateVocabulary(src);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'warn');
  assert.ok(r.issues.some((i) => i.severity === 'warn' && /descripton/.test(i.message)));
  assert.ok(r.issues.some((i) => /description/.test(i.message)));
  assert.deepEqual(r.stats.unknownProps, ['descripton']);
  assert.equal(r.stats.suggestions['descripton'], 'description');
});

test('validateVocabulary: empty input returns error without throwing', () => {
  const r = validateVocabulary('');
  assert.equal(r.ok, false);
  assert.equal(r.code, 'error');
  assert.ok(r.issues.some((i) => i.severity === 'error'));
});

test('validateVocabulary: malformed JSON reports the parse error', () => {
  const r = validateVocabulary('{ "unterminated": ');
  assert.equal(r.code, 'error');
  assert.ok(r.issues[0].severity === 'error');
  assert.match(r.issues[0].message, /Invalid JSON/);
});

test('validateVocabulary: primitive root is rejected', () => {
  assert.equal(validateVocabulary('42').code, 'error');
  assert.equal(validateVocabulary('"hello"').code, 'error');
});

test('validateVocabulary: @-keywords are vocabulary-neutral and never flagged', () => {
  const src = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': '#p',
        name: 'Ada',
        knows: { '@id': '#q' },
        workLocation: { '@type': 'Place', '@id': '#loc', name: 'Lab' },
      },
    ],
  });
  const r = validateVocabulary(src);
  // knows / workLocation are not in the curated set -> warn, but @id/@context/@graph never flagged
  assert.equal(r.code, 'warn');
  assert.ok(!r.issues.some((i) => /@id|@context|@graph/.test(i.message)));
});

test('validateVocabulary: nested arrays and deep objects are walked', () => {
  const src = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: 'S',
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: 'https://x.test/?q={search_term_string}' },
          queryInput: 'required name=search_term_string',
        },
      },
    ],
  });
  const r = validateVocabulary(src);
  assert.equal(r.code, 'clean');
  assert.equal(r.stats.typesUsed, 3); // WebSite, SearchAction, EntryPoint
});

test('damerauLevenshtein: transposition counts as one edit', () => {
  assert.equal(damerauLevenshtein('descripton', 'description'), 1);
  assert.equal(damerauLevenshtein('Organisation', 'Organization'), 1);
  assert.equal(damerauLevenshtein('', 'abc'), 3);
  assert.equal(damerauLevenshtein('abc', ''), 3);
  assert.equal(damerauLevenshtein('same', 'same'), 0);
});

test('suggestCloseMatch: returns best candidate within maxDist, null beyond it', () => {
  assert.equal(suggestCloseMatch('Organisation', SCHEMA_TYPES), 'Organization');
  assert.equal(suggestCloseMatch('descripton', SCHEMA_PROPERTIES), 'description');
  assert.equal(suggestCloseMatch('zzzzzzzzzz', SCHEMA_TYPES), null);
  assert.equal(suggestCloseMatch('', SCHEMA_TYPES), null);
  assert.equal(suggestCloseMatch(null, SCHEMA_TYPES), null);
});

test('dictionary sanity: curated sets are non-empty and contain engine core types', () => {
  assert.ok(SCHEMA_TYPES.size > 40);
  assert.ok(SCHEMA_PROPERTIES.size > 100);
  for (const t of ['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage', 'Question', 'Answer']) {
    assert.ok(SCHEMA_TYPES.has(t), `missing type ${t}`);
  }
  for (const p of ['name', 'url', 'description', 'publisher', 'author', 'offers', 'aggregateRating']) {
    assert.ok(SCHEMA_PROPERTIES.has(p), `missing property ${p}`);
  }
});

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  AEO_VOCAB_VERSION,
  SCHEMA_TYPES,
  SCHEMA_PROPERTIES,
  damerauLevenshtein,
  suggestCloseMatch,
  validateVocabulary,
} from '../src/utils/aeoVocabulary.js';

describe('aeoVocabulary exports and curated dictionaries', () => {
  it('exports semver version string and populated Sets', () => {
    assert.equal(typeof AEO_VOCAB_VERSION, 'string');
    assert.match(AEO_VOCAB_VERSION, /^\d+\.\d+\.\d+$/);
    assert.ok(SCHEMA_TYPES instanceof Set);
    assert.ok(SCHEMA_PROPERTIES instanceof Set);
    assert.ok(SCHEMA_TYPES.size >= 50);
    assert.ok(SCHEMA_PROPERTIES.size >= 150);
  });

  it('includes core AEO Schema.org types and properties', () => {
    const coreTypes = [
      'Organization',
      'Person',
      'WebSite',
      'WebPage',
      'FAQPage',
      'Question',
      'Answer',
      'SoftwareApplication',
      'WebApplication',
      'BreadcrumbList',
      'ListItem',
      'SearchAction',
      'EntryPoint',
      'SpeakableSpecification',
      'Thing',
    ];
    for (const type of coreTypes) {
      assert.ok(SCHEMA_TYPES.has(type), `Expected SCHEMA_TYPES to contain ${type}`);
    }

    const coreProps = [
      '@id',
      '@type',
      '@context',
      '@graph',
      'name',
      'url',
      'description',
      'publisher',
      'author',
      'offers',
      'price',
      'priceCurrency',
      'mainEntity',
      'acceptedAnswer',
      'potentialAction',
      'urlTemplate',
    ];
    for (const prop of coreProps) {
      assert.ok(SCHEMA_PROPERTIES.has(prop), `Expected SCHEMA_PROPERTIES to contain ${prop}`);
    }
  });
});

describe('damerauLevenshtein', () => {
  it('handles empty and identical strings', () => {
    assert.equal(damerauLevenshtein('', ''), 0);
    assert.equal(damerauLevenshtein('', 'schema'), 6);
    assert.equal(damerauLevenshtein('schema', ''), 6);
    assert.equal(damerauLevenshtein('Organization', 'Organization'), 0);
  });

  it('computes single substitution, insertion, deletion, and adjacent transposition as 1', () => {
    assert.equal(damerauLevenshtein('Organisation', 'Organization'), 1); // substitution
    assert.equal(damerauLevenshtein('descripton', 'description'), 1); // insertion
    assert.equal(damerauLevenshtein('descriptions', 'description'), 1); // deletion
    assert.equal(damerauLevenshtein('ab', 'ba'), 1); // transposition
    assert.equal(damerauLevenshtein('Perosn', 'Person'), 1); // transposition
    assert.equal(damerauLevenshtein('nmae', 'name'), 1); // transposition
  });

  it('is symmetric and case-sensitive', () => {
    assert.equal(damerauLevenshtein('WebSite', 'WebSiet'), damerauLevenshtein('WebSiet', 'WebSite'));
    assert.equal(damerauLevenshtein('kitten', 'sitting'), damerauLevenshtein('sitting', 'kitten'));
    assert.equal(damerauLevenshtein('kitten', 'sitting'), 3);
    assert.equal(damerauLevenshtein('Person', 'person'), 1);
  });
});

describe('suggestCloseMatch', () => {
  it('returns null for empty, non-string, or empty-dictionary inputs', () => {
    assert.equal(suggestCloseMatch('', SCHEMA_TYPES), null);
    assert.equal(suggestCloseMatch(null, SCHEMA_TYPES), null);
    assert.equal(suggestCloseMatch(undefined, SCHEMA_TYPES), null);
    assert.equal(suggestCloseMatch(42, SCHEMA_TYPES), null);
    assert.equal(suggestCloseMatch('Person', new Set()), null);
    assert.equal(suggestCloseMatch('Person', []), null);
  });

  it('matches case-insensitively and suggests typos within maxDist', () => {
    assert.equal(suggestCloseMatch('person', SCHEMA_TYPES), 'Person');
    assert.equal(suggestCloseMatch('ORGANIZATION', SCHEMA_TYPES), 'Organization');
    assert.equal(suggestCloseMatch('Organisation', SCHEMA_TYPES), 'Organization');
    assert.equal(suggestCloseMatch('Perosn', SCHEMA_TYPES), 'Person');
    assert.equal(suggestCloseMatch('Organisaton', SCHEMA_TYPES), 'Organization'); // 2 edits
    assert.equal(suggestCloseMatch('descripton', SCHEMA_PROPERTIES), 'description');
    assert.equal(suggestCloseMatch('urlTmeplate', SCHEMA_PROPERTIES), 'urlTemplate');
  });

  it('respects custom maxDist thresholds and accepts array iterables', () => {
    assert.equal(suggestCloseMatch('Organisation', SCHEMA_TYPES, 0), null);
    assert.equal(suggestCloseMatch('organization', SCHEMA_TYPES, 0), 'Organization');
    assert.equal(suggestCloseMatch('Orgnisaton', SCHEMA_TYPES, 2), null); // 3 edits
    assert.equal(suggestCloseMatch('Orgnisaton', SCHEMA_TYPES, 3), 'Organization');
    assert.equal(suggestCloseMatch('zzzzzzzzzz', SCHEMA_TYPES), null);
    assert.equal(suggestCloseMatch('artcle', ['Article', 'Product'], 1), 'Article');
  });
});

describe('validateVocabulary — invalid and edge inputs', () => {
  it('returns error report for empty, whitespace, or non-string input', () => {
    for (const bad of ['', '   \n\t ', null, undefined, 123, {}]) {
      const report = validateVocabulary(bad);
      assert.equal(report.ok, false);
      assert.equal(report.code, 'error');
      assert.equal(report.issues.length, 1);
      assert.equal(report.issues[0].severity, 'error');
      assert.match(report.issues[0].message, /empty/i);
      assert.deepEqual(report.stats, {
        typesUsed: 0,
        propsUsed: 0,
        unknownTypes: [],
        unknownProps: [],
        suggestions: {},
        version: AEO_VOCAB_VERSION,
      });
    }
  });

  it('returns parse error for malformed JSON without throwing', () => {
    const report = validateVocabulary('{ "@type": "Organization", ');
    assert.equal(report.ok, false);
    assert.equal(report.code, 'error');
    assert.equal(report.issues.length, 1);
    assert.equal(report.issues[0].severity, 'error');
    assert.match(report.issues[0].message, /^Invalid JSON:/);
  });

  it('rejects JSON primitives, null, and top-level arrays', () => {
    for (const src of ['null', '42', 'true', '"Organization"', '[]', '[{"@type":"Person"}]']) {
      const report = validateVocabulary(src);
      assert.equal(report.ok, false);
      assert.equal(report.code, 'error');
      assert.equal(report.issues.length, 1);
      assert.equal(report.issues[0].severity, 'error');
      assert.match(report.issues[0].message, /Root must be/);
    }
  });

  it('accepts an empty JSON object as clean with zero counts', () => {
    const report = validateVocabulary('{}');
    assert.equal(report.ok, true);
    assert.equal(report.code, 'clean');
    assert.deepEqual(report.issues, []);
    assert.equal(report.stats.typesUsed, 0);
    assert.equal(report.stats.propsUsed, 0);
    assert.equal(report.stats.version, AEO_VOCAB_VERSION);
  });
});

describe('validateVocabulary — valid graphs and @type / @-keyword handling', () => {
  it('validates a multi-node @graph cleanly and reports unique counts', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Organization', '@id': '#org', name: 'NullAI Tech', url: 'https://nullai.tech' },
        { '@type': 'Organization', '@id': '#org2', name: 'Duplicate Type Org' },
        {
          '@type': 'WebSite',
          '@id': '#site',
          name: 'NullAI',
          url: 'https://nullai.tech',
          publisher: { '@id': '#org' },
          potentialAction: {
            '@type': 'SearchAction',
            target: { '@type': 'EntryPoint', urlTemplate: 'https://nullai.tech/?q={search_term_string}' },
            queryInput: 'required name=search_term_string',
          },
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Is it local?',
              acceptedAnswer: { '@type': 'Answer', text: 'Yes, 100% client-side.' },
            },
          ],
        },
      ],
    });

    const report = validateVocabulary(doc);
    assert.equal(report.ok, true);
    assert.equal(report.code, 'clean');
    assert.deepEqual(report.issues, []);
    // Unique types: Organization, WebSite, SearchAction, EntryPoint, FAQPage, Question, Answer
    assert.equal(report.stats.typesUsed, 7);
    // Unique props: name, url, publisher, potentialAction, target, urlTemplate, queryInput, mainEntity, acceptedAnswer, text
    assert.equal(report.stats.propsUsed, 10);
    assert.deepEqual(report.stats.unknownTypes, []);
    assert.deepEqual(report.stats.unknownProps, []);
    assert.deepEqual(report.stats.suggestions, {});
  });

  it('normalizes array @type, full schema.org URIs, hash fragments, and whitespace', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': ['SoftwareApplication', 'https://schema.org/WebApplication', 'https://schema.org#CreativeWork', '  Thing  '],
          name: 'AEO Engine',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Web',
        },
      ],
    });

    const report = validateVocabulary(doc);
    assert.equal(report.ok, true);
    assert.equal(report.code, 'clean');
    assert.equal(report.stats.typesUsed, 4);
    assert.equal(report.stats.propsUsed, 3);
  });

  it('ignores blank or non-string @type entries and @-prefixed keywords', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@id': '#doc',
      '@type': ['', '   ', null, 123],
      description: { '@value': 'Localized text', '@language': 'en' },
      '@reverse': { isPartOf: { '@id': '#parent' } },
    });

    const report = validateVocabulary(doc);
    assert.equal(report.ok, true);
    assert.equal(report.code, 'clean');
    assert.equal(report.stats.typesUsed, 0);
    assert.equal(report.stats.propsUsed, 2); // description, isPartOf
  });
});

describe('validateVocabulary — errors, warnings, suggestions, and determinism', () => {
  it('flags unknown @type as error with suggestion when close and fallback message when far', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Organisation', name: 'Typo Org' },
        { '@type': 'Organisation', name: 'Repeated Typo Org' },
        { '@type': 'QuantumHyperWidget', name: 'Invented Type' },
      ],
    });

    const report = validateVocabulary(doc);
    assert.equal(report.ok, false);
    assert.equal(report.code, 'error');
    assert.deepEqual(report.stats.unknownTypes, ['Organisation', 'QuantumHyperWidget']);
    assert.deepEqual(report.stats.suggestions, { Organisation: 'Organization' });
    assert.equal(report.issues.length, 2);

    const typoIssue = report.issues.find((i) => i.at === 'Organisation');
    assert.equal(typoIssue.severity, 'error');
    assert.match(typoIssue.message, /did you mean "Organization"\?/);

    const farIssue = report.issues.find((i) => i.at === 'QuantumHyperWidget');
    assert.equal(farIssue.severity, 'error');
    assert.match(farIssue.message, /not in the curated schema\.org dictionary\./);
  });

  it('flags unknown properties as warn with suggestion when close and fallback message when far', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Tool',
      descripton: 'Typo property',
      totallyInventedPropXYZ: 'Custom property',
    });

    const report = validateVocabulary(doc);
    assert.equal(report.ok, false);
    assert.equal(report.code, 'warn');
    assert.deepEqual(report.stats.unknownTypes, []);
    assert.deepEqual(report.stats.unknownProps, ['descripton', 'totallyInventedPropXYZ']);
    assert.deepEqual(report.stats.suggestions, { descripton: 'description' });
    assert.equal(report.issues.length, 2);

    const typoIssue = report.issues.find((i) => i.at === 'descripton');
    assert.equal(typoIssue.severity, 'warn');
    assert.match(typoIssue.message, /did you mean "description"\?/);

    const farIssue = report.issues.find((i) => i.at === 'totallyInventedPropXYZ');
    assert.equal(farIssue.severity, 'warn');
    assert.match(farIssue.message, /verify it exists in schema\.org\./);
  });

  it('sets overall code to error when both unknown @type and unknown property exist', () => {
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Perosn',
      name: 'Ada',
      headlien: 'Typo headline',
    });

    const report = validateVocabulary(doc);
    assert.equal(report.ok, false);
    assert.equal(report.code, 'error');
    assert.deepEqual(report.stats.unknownTypes, ['Perosn']);
    assert.deepEqual(report.stats.unknownProps, ['headlien']);
    assert.deepEqual(report.stats.suggestions, { Perosn: 'Person', headlien: 'headline' });
    assert.ok(report.issues.some((i) => i.severity === 'error' && i.at === 'Perosn'));
    assert.ok(report.issues.some((i) => i.severity === 'warn' && i.at === 'headlien'));
  });

  it('is deterministic across repeated invocations and does not mutate dictionaries', () => {
    const initialTypeCount = SCHEMA_TYPES.size;
    const initialPropCount = SCHEMA_PROPERTIES.size;
    const doc = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Organisation',
      name: 'Acme',
      descripton: 'Deterministic check',
    });

    const first = validateVocabulary(doc);
    const second = validateVocabulary(doc);
    assert.deepEqual(first, second);
    assert.equal(SCHEMA_TYPES.size, initialTypeCount);
    assert.equal(SCHEMA_PROPERTIES.size, initialPropCount);
  });
});

/**
 * AEO Graph Engine — Pure Client-Side Schema.org Vocabulary Conformance Checker (v2.4.0)
 *
 * 100% client-side, zero egress. Complements the Graph Integrity Inspector:
 * the integrity linter verifies *structure* (fragment refs resolve, no @id
 * collisions, nodes are typed); this module verifies *vocabulary* — that every
 * @type and property key actually exists in Schema.org. AEO crawlers (Google AI
 * Overviews, PerplexityBot, GPTBot) silently drop entities whose @type or
 * property names are misspelled or invented, so conformance is a hard
 * publishing gate, not a nicety.
 *
 * The dictionary is a curated, deterministic subset of schema.org covering the
 * types/properties the AEO engine emits plus the most common publishing
 * vocabulary. Unknown @type -> error; unknown property -> warn (properties are
 * open-ended in schema.org, but a typo is still a typo). Near-miss suggestions
 * use a bounded Damerau-Levenshtein distance so "Organisation" resolves to
 * "Organization" instead of a dead end.
 *
 * Pipeline-free (Plain JS) so node:test can import it directly.
 */

export const AEO_VOCAB_VERSION = '2.4.0';

/** Curated schema.org types the engine emits plus common publishing types. */
export const SCHEMA_TYPES = new Set([
  'Organization',
  'Corporation',
  'NGO',
  'EducationalOrganization',
  'GovernmentOrganization',
  'LocalBusiness',
  'Person',
  'WebSite',
  'WebPage',
  'AboutPage',
  'ContactPage',
  'FAQPage',
  'QAPage',
  'Article',
  'NewsArticle',
  'BlogPosting',
  'TechArticle',
  'SoftwareApplication',
  'WebApplication',
  'MobileApplication',
  'WebAPI',
  'Product',
  'Service',
  'Offer',
  'AggregateOffer',
  'AggregateRating',
  'Review',
  'Rating',
  'BreadcrumbList',
  'ListItem',
  'Question',
  'Answer',
  'CreativeWork',
  'Dataset',
  'VideoObject',
  'ImageObject',
  'AudioObject',
  'Event',
  'Place',
  'PostalAddress',
  'ContactPoint',
  'SearchAction',
  'EntryPoint',
  'Action',
  'HowTo',
  'HowToStep',
  'JobPosting',
  'MedicalOrganization',
  'Physician',
  'Course',
  'LearningResource',
  'EducationalOccupationalCredential',
  'DefinedTerm',
  'DefinedTermSet',
  'SpeakableSpecification',
  'Thing',
]);

/** Curated schema.org properties (engine-emitted + common publishing props). */
export const SCHEMA_PROPERTIES = new Set([
  '@id',
  '@type',
  '@context',
  '@graph',
  'name',
  'url',
  'description',
  'identifier',
  'image',
  'logo',
  'sameAs',
  'alternateName',
  'slogan',
  'disambiguatingDescription',
  'additionalType',
  'keywords',
  'subjectOf',
  'mainEntityOfPage',
  'isPartOf',
  'hasPart',
  'about',
  'mentions',
  'citation',
  'inLanguage',
  'datePublished',
  'dateModified',
  'dateCreated',
  'author',
  'publisher',
  'creator',
  'editor',
  'contributor',
  'copyrightHolder',
  'copyrightYear',
  'license',
  'version',
  'softwareVersion',
  'proficiencyLevel',
  'documentation',
  'termsOfService',
  'releaseNotes',
  'applicationCategory',
  'applicationSubCategory',
  'operatingSystem',
  'requirements',
  'installUrl',
  'downloadUrl',
  'featureList',
  'screenshot',
  'fileSize',
  'memoryRequirements',
  'storageRequirements',
  'processorRequirements',
  'offers',
  'price',
  'priceCurrency',
  'lowPrice',
  'highPrice',
  'priceRange',
  'availability',
  'itemCondition',
  'seller',
  'validFrom',
  'validThrough',
  'aggregateRating',
  'ratingValue',
  'ratingCount',
  'reviewCount',
  'bestRating',
  'worstRating',
  'review',
  'reviewBody',
  'reviewRating',
  'itemReviewed',
  'headline',
  'articleBody',
  'wordCount',
  'timeRequired',
  'encoding',
  'encodingFormat',
  'contentUrl',
  'thumbnailUrl',
  'uploadDate',
  'transcript',
  'duration',
  'embedUrl',
  'interactionStatistic',
  'interactionType',
  'userInteractionCount',
  'address',
  'streetAddress',
  'addressLocality',
  'addressRegion',
  'postalCode',
  'addressCountry',
  'geo',
  'latitude',
  'longitude',
  'telephone',
  'email',
  'faxNumber',
  'contactPoint',
  'contactType',
  'areaServed',
  'availableLanguage',
  'openingHours',
  'foundingDate',
  'foundingLocation',
  'numberOfEmployees',
  'parentOrganization',
  'subOrganization',
  'department',
  'brand',
  'employee',
  'founder',
  'member',
  'memberOf',
  'alumni',
  'award',
  'awards',
  'hasOfferCatalog',
  'potentialAction',
  'target',
  'queryInput',
  'query',
  'urlTemplate',
  'actionStatus',
  'startTime',
  'endTime',
  'location',
  'eventStatus',
  'performer',
  'organizer',
  'startDate',
  'endDate',
  'isAccessibleForFree',
  'audience',
  'audienceType',
  'educationalLevel',
  'learningResourceType',
  'teaches',
  'assesses',
  'provider',
  'courseMode',
  'hasCourseInstance',
  'coursePrerequisites',
  'totalJobOpenings',
  'baseSalary',
  'employmentType',
  'workHours',
  'hiringOrganization',
  'jobLocation',
  'qualifications',
  'responsibilities',
  'skills',
  'itemListElement',
  'position',
  'item',
  'nextItem',
  'previousItem',
  'acceptedAnswer',
  'suggestedAnswer',
  'answerCount',
  'upvoteCount',
  'downvoteCount',
  'text',
  'mainEntity',
  'speakable',
  'cssSelector',
  'xpath',
  'significantLink',
  'relatedLink',
  'primaryImageOfPage',
  'breadcrumb',
  'hasCredential',
  'credentialCategory',
  'competencyRequired',
  'termDuration',
  'termCode',
  'inDefinedTermSet',
]);

/**
 * Bounded Damerau-Levenshtein distance (transpositions count as one edit).
 * Used to suggest the closest real schema.org term for a misspelled one.
 */
export function damerauLevenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(
        d[i - 1][j] + 1, // deletion
        d[i][j - 1] + 1, // insertion
        d[i - 1][j - 1] + cost, // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + cost); // transposition
      }
    }
  }
  return d[m][n];
}

/**
 * Find the closest dictionary term within `maxDist` edits. Returns the best
 * match or null. Case-insensitive; prefers exact-case matches on ties.
 */
export function suggestCloseMatch(term, dictionary, maxDist = 2) {
  if (!term || typeof term !== 'string') return null;
  const lower = term.toLowerCase();
  let best = null;
  let bestDist = Infinity;
  for (const candidate of dictionary) {
    const dist = damerauLevenshtein(lower, candidate.toLowerCase());
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return bestDist <= maxDist ? best : null;
}

/**
 * Recursively walk a JSON-LD value and collect every @type token and every
 * property key (excluding @-keywords) into the given sets, with counts.
 */
function collectVocabulary(node, types, props, seen = new Set()) {
  if (!node || typeof node !== 'object') return;
  if (seen.has(node)) return;
  seen.add(node);
  if (Array.isArray(node)) {
    for (const item of node) collectVocabulary(item, types, props, seen);
    return;
  }
  for (const key of Object.keys(node)) {
    if (key === '@type') {
      const t = node[key];
      const tokens = Array.isArray(t) ? t : [t];
      for (const tok of tokens) {
        if (typeof tok === 'string' && tok.trim()) {
          const clean = tok.trim().split('/').pop().split('#').pop();
          types.set(clean, (types.get(clean) || 0) + 1);
        }
      }
    } else if (key.startsWith('@')) {
      // @id, @context, @graph, @value, @language — vocabulary-neutral keywords.
    } else {
      props.set(key, (props.get(key) || 0) + 1);
    }
    collectVocabulary(node[key], types, props, seen);
  }
}

/**
 * Validate a JSON-LD document string against the curated Schema.org
 * vocabulary. Returns a deterministic report.
 *
 * @param {string} source raw JSON-LD text
 * @returns {{
 *   ok:boolean, code:'clean'|'warn'|'error',
 *   issues:{severity:'error'|'warn', message:string, at?:string}[],
 *   stats:{typesUsed:number, propsUsed:number, unknownTypes:string[],
 *          unknownProps:string[], suggestions:Record<string,string>,
 *          version:string}
 * }}
 */
export function validateVocabulary(source) {
  const error = 'error';
  const warn = 'warn';
  const issues = [];
  const stats = {
    typesUsed: 0,
    propsUsed: 0,
    unknownTypes: [],
    unknownProps: [],
    suggestions: {},
    version: AEO_VOCAB_VERSION,
  };

  if (typeof source !== 'string' || source.trim().length === 0) {
    issues.push({ severity: error, message: 'Input is empty — nothing to validate.' });
    return { ok: false, code: error, issues, stats };
  }

  let root;
  try {
    root = JSON.parse(source);
  } catch (e) {
    issues.push({ severity: error, message: `Invalid JSON: ${e.message}` });
    return { ok: false, code: error, issues, stats };
  }

  if (!root || typeof root !== 'object' || Array.isArray(root)) {
    issues.push({ severity: error, message: 'Root must be a JSON-LD object or array; got a JSON primitive.' });
    return { ok: false, code: error, issues, stats };
  }

  const types = new Map();
  const props = new Map();
  collectVocabulary(root, types, props);

  stats.typesUsed = types.size;
  stats.propsUsed = props.size;

  for (const [type, count] of types) {
    if (!SCHEMA_TYPES.has(type)) {
      stats.unknownTypes.push(type);
      const suggestion = suggestCloseMatch(type, SCHEMA_TYPES);
      if (suggestion) stats.suggestions[type] = suggestion;
      issues.push({
        severity: error,
        message: `Unknown @type "${type}"${suggestion ? ` — did you mean "${suggestion}"?` : ' — not in the curated schema.org dictionary.'}`,
        at: type,
      });
    }
  }

  for (const [prop, count] of props) {
    if (!SCHEMA_PROPERTIES.has(prop)) {
      stats.unknownProps.push(prop);
      const suggestion = suggestCloseMatch(prop, SCHEMA_PROPERTIES);
      if (suggestion) stats.suggestions[prop] = suggestion;
      issues.push({
        severity: warn,
        message: `Unrecognized property "${prop}"${suggestion ? ` — did you mean "${suggestion}"?` : ' — verify it exists in schema.org.'}`,
        at: prop,
      });
    }
  }

  const code = issues.some((i) => i.severity === error) ? error : issues.length ? warn : 'clean';
  return { ok: code === 'clean', code, issues, stats };
}

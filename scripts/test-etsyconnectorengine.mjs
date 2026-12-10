import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import {
  ETSY_CONNECTOR_VERSION,
  ETSY_QPS_LIMIT,
  ETSY_QPD_LIMIT,
  ETSY_OAUTH_SCOPES,
  REST_ENDPOINTS,
  TAXONOMY_CATALOG,
  PRINTIFY_BLUEPRINTS,
  GELATO_PRODUCTS,
  MCP_TOOLS,
  sha256BytesSync,
  bytesToBase64Url,
  derivePkceChallenge,
  generateVerifierString,
  generateStateNonce,
  auditTitle,
  auditTags,
  auditListing,
  calculateProfit,
  generatePodPayload,
  buildMcpBundle,
  analyzeQuota,
} from '../src/utils/etsyConnectorEngine.js';

const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

const OPTIMAL_TITLE =
  'Botanical Wildflower Heavy Blend Crewneck Sweatshirt, Cottagecore Floral Gift, Garment Dyed Pullover';

const OPTIMAL_TAGS = [
  'wildflower crewneck',
  'botanical sweatshirt',
  'cottagecore gift',
  'floral pullover',
  'garden lover gift',
  'nature crewneck',
  'cozy floral shirt',
  'spring botanical',
  'pressed flower art',
  'embroidered look',
  'comfort colors 1717',
  'gift for gardener',
  'aesthetic sweater',
];

const OPTIMAL_DESCRIPTION =
  'Heavyweight unisex crewneck sweatshirt printed with archival botanical wildflower artwork. Includes sizing guide and cold-wash care instructions.';

test('exported constants and catalogs have expected structure and invariants', () => {
  assert.equal(ETSY_CONNECTOR_VERSION, '2.6.0');
  assert.equal(ETSY_QPS_LIMIT, 10);
  assert.equal(ETSY_QPD_LIMIT, 10000);

  assert.equal(ETSY_OAUTH_SCOPES.length, 5);
  assert.deepEqual(
    ETSY_OAUTH_SCOPES.map((s) => s.id),
    ['listings_r', 'listings_w', 'shops_r', 'shops_w', 'transactions_r'],
  );

  assert.equal(REST_ENDPOINTS.length, 4);
  assert.equal(REST_ENDPOINTS.filter((e) => e.requiresOAuth).length, 1);
  assert.equal(REST_ENDPOINTS.find((e) => e.id === 'create-draft')?.method, 'POST');

  assert.equal(TAXONOMY_CATALOG.length, 8);
  const taxIds = new Set(TAXONOMY_CATALOG.map((t) => t.taxonomyId));
  assert.equal(taxIds.size, 8);
  for (const entry of TAXONOMY_CATALOG) {
    assert.ok(entry.id.startsWith('tax-'));
    assert.ok(entry.keywords.length > 0);
  }

  assert.equal(Object.keys(PRINTIFY_BLUEPRINTS).length, 5);
  assert.equal(Object.keys(GELATO_PRODUCTS).length, 6);
  for (const bp of Object.values(PRINTIFY_BLUEPRINTS)) {
    assert.equal(bp.canvas_size.dpi, 300);
    assert.ok(bp.recommended_retail_usd > bp.base_cost_usd);
  }
  for (const gp of Object.values(GELATO_PRODUCTS)) {
    assert.equal(gp.canvas_size.dpi, 300);
    assert.ok(gp.fulfillment_regions.length > 0);
  }

  assert.equal(MCP_TOOLS.length, 8);
  assert.equal(new Set(MCP_TOOLS.map((t) => t.id)).size, 8);
});

test('sha256BytesSync matches NIST vectors and node:crypto across empty, single-block, multi-block, and UTF-8 inputs', () => {
  const vectors = [
    ['', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
    ['abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
    [
      'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    ],
    ['a'.repeat(55), createHash('sha256').update('a'.repeat(55)).digest('hex')],
    ['a'.repeat(56), createHash('sha256').update('a'.repeat(56)).digest('hex')],
    ['a'.repeat(64), createHash('sha256').update('a'.repeat(64)).digest('hex')],
    ['a'.repeat(128), createHash('sha256').update('a'.repeat(128)).digest('hex')],
    ['Etsy™ 🌸 café — 100%', createHash('sha256').update('Etsy™ 🌸 café — 100%', 'utf8').digest('hex')],
  ];

  for (const [input, expectedHex] of vectors) {
    const out = sha256BytesSync(input);
    assert.ok(out instanceof Uint8Array);
    assert.equal(out.length, 32);
    assert.equal(toHex(out), expectedHex);
  }

  // Null/undefined coerce cleanly to empty string
  assert.equal(toHex(sha256BytesSync(null)), toHex(sha256BytesSync('')));
  assert.equal(toHex(sha256BytesSync(undefined)), toHex(sha256BytesSync('')));
});

test('bytesToBase64Url encodes URL-safe base64 without padding', () => {
  assert.equal(bytesToBase64Url(new Uint8Array(0)), '');
  // 0xfb, 0xff, 0xfe -> standard base64 "+//+" -> base64url "-__-"
  assert.equal(bytesToBase64Url(new Uint8Array([0xfb, 0xff, 0xfe])), '-__-');
  // 0xfb -> standard base64 "+w==" -> base64url "-w"
  assert.equal(bytesToBase64Url(new Uint8Array([0xfb])), '-w');
  // 0xfb, 0xff -> standard base64 "+/8=" -> base64url "-_8"
  assert.equal(bytesToBase64Url(new Uint8Array([0xfb, 0xff])), '-_8');
});

test('derivePkceChallenge matches RFC 7636 Appendix B test vector and handles empty input', () => {
  const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
  const expected = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';
  assert.equal(derivePkceChallenge(verifier), expected);
  assert.equal(derivePkceChallenge(verifier), expected);

  const emptyChallenge = derivePkceChallenge('');
  assert.equal(emptyChallenge, '47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU');
  assert.equal(emptyChallenge.length, 43);
  assert.doesNotMatch(emptyChallenge, /[+/=]/);
});

test('generateVerifierString and generateStateNonce obey RFC 7636 character and length rules', () => {
  const defaultVerifier = generateVerifierString();
  assert.equal(defaultVerifier.length, 64);
  assert.match(defaultVerifier, /^[A-Za-z0-9\-._~]{64}$/);

  const v43 = generateVerifierString(43);
  assert.equal(v43.length, 43);
  assert.match(v43, /^[A-Za-z0-9\-._~]{43}$/);

  const v128 = generateVerifierString(128);
  assert.equal(v128.length, 128);
  assert.equal(generateVerifierString(0), '');
  assert.notEqual(generateVerifierString(64), generateVerifierString(64));

  const nonce1 = generateStateNonce();
  const nonce2 = generateStateNonce();
  assert.equal(nonce1.length, 16);
  assert.match(nonce1, /^[A-Za-z0-9\-_]{16}$/);
  assert.notEqual(nonce1, nonce2);
});

test('auditTitle scores empty, optimal, boundary, and penalized titles deterministically', () => {
  for (const empty of ['', '   ', null, undefined]) {
    const res = auditTitle(empty);
    assert.equal(res.valid, false);
    assert.equal(res.char_length, 0);
    assert.equal(res.word_count, 0);
    assert.equal(res.first_40_chars, '');
    assert.equal(res.score, 0);
    assert.deepEqual(res.issues, ['Title cannot be empty']);
    assert.equal(res.recommendations.length, 1);
  }

  const optimal = auditTitle(OPTIMAL_TITLE);
  assert.equal(optimal.valid, true);
  assert.equal(optimal.score, 100);
  assert.equal(optimal.char_length, OPTIMAL_TITLE.length);
  assert.equal(optimal.issues.length, 0);
  assert.equal(optimal.recommendations.length, 0);

  // Exact 40-char boundary with >=3 words: no short penalty
  const exact40 = 'Wildflower Botanical Crewneck Sweatshirt';
  assert.equal(exact40.length, 40);
  assert.equal(auditTitle(exact40).score, 100);
  assert.equal(auditTitle(exact40).valid, true);

  // Exact 140-char boundary: valid, no length penalty
  const exact140 = `${OPTIMAL_TITLE} ${'x'.repeat(140 - OPTIMAL_TITLE.length - 1)}`;
  assert.equal(exact140.length, 140);
  assert.equal(auditTitle(exact140).valid, true);
  assert.equal(auditTitle(exact140).score, 100);

  // 141 chars -> invalid, -40 penalty
  const over140 = auditTitle(`${exact140}z`);
  assert.equal(over140.valid, false);
  assert.equal(over140.score, 60);
  assert.ok(over140.issues.some((i) => i.includes('140-character')));

  // Short (<40 chars) with >=3 words -> -25 only
  const short3Words = auditTitle('Cozy Floral Sweatshirt');
  assert.equal(short3Words.valid, true);
  assert.equal(short3Words.score, 75);

  // Short (<40 chars) with <3 words -> -25 and -10 = 65
  const short2Words = auditTitle('Floral Sweatshirt');
  assert.equal(short2Words.valid, true);
  assert.equal(short2Words.score, 65);

  // Separator boundary: 6 allowed, 7 penalized (-15)
  const sixSeps = auditTitle('Botanical Wildflower Shirt, Floral | Gift - Cozy / Tee • Print, Art');
  assert.equal(sixSeps.score, 100);
  const sevenSeps = auditTitle('Botanical Wildflower Shirt, Floral | Gift - Cozy / Tee • Print, Art, More');
  assert.equal(sevenSeps.score, 85);
  assert.ok(sevenSeps.issues.some((i) => i.includes('Excessive separators')));

  // ALL CAPS >15 chars -> -20; ALL CAPS <=15 chars does not trigger ALL CAPS penalty
  const allCapsLong = auditTitle(OPTIMAL_TITLE.toUpperCase());
  assert.equal(allCapsLong.score, 80);
  assert.ok(allCapsLong.issues.some((i) => i.includes('ALL CAPS')));

  const allCapsShort = auditTitle('COZY MUG GIFT');
  assert.equal(allCapsShort.char_length, 13);
  assert.equal(allCapsShort.score, 75);
  assert.ok(!allCapsShort.issues.some((i) => i.includes('ALL CAPS')));

  // Non-alphabetic string >15 chars does not trigger ALL CAPS
  const numericOnly = auditTitle('1234 5678 9012 3456 7890 1234 5678 9012 3456');
  assert.equal(numericOnly.score, 100);
});

test('auditTags validates counts, lengths, duplicates, single-word ratios, and normalization', () => {
  const optimal = auditTags(OPTIMAL_TAGS);
  assert.equal(optimal.valid, true);
  assert.equal(optimal.tag_count, 13);
  assert.equal(optimal.invalid_tags.length, 0);
  assert.equal(optimal.single_word_count, 0);
  assert.equal(optimal.score, 100);
  assert.equal(optimal.issues.length, 0);

  // Non-array / empty inputs
  for (const bad of [null, undefined, 'not-an-array', [], ['', '   ']]) {
    const res = auditTags(bad);
    assert.equal(res.valid, false);
    assert.equal(res.tag_count, 0);
    assert.equal(res.score, 48); // 100 - 13 * 4
  }

  // Fewer than 13 tags: 10 valid multi-word tags -> 100 - 3*4 = 88
  const tenTags = auditTags(OPTIMAL_TAGS.slice(0, 10));
  assert.equal(tenTags.valid, true);
  assert.equal(tenTags.score, 88);

  // More than 13 tags -> invalid, -30
  const fourteenTags = auditTags([...OPTIMAL_TAGS, 'extra floral tag']);
  assert.equal(fourteenTags.valid, false);
  assert.equal(fourteenTags.tag_count, 14);
  assert.equal(fourteenTags.score, 70);

  // 20-char tag is valid; 21-char tag is invalid (-15)
  const boundaryTags = [...OPTIMAL_TAGS.slice(0, 12), 'exact twenty char tg'];
  assert.equal(boundaryTags[12].length, 20);
  assert.equal(auditTags(boundaryTags).valid, true);
  assert.equal(auditTags(boundaryTags).score, 100);

  const over20 = auditTags([...OPTIMAL_TAGS.slice(0, 12), 'twenty one characters']);
  assert.equal(over20.valid, false);
  assert.equal(over20.score, 85);
  assert.equal(over20.invalid_tags.length, 1);
  assert.equal(over20.invalid_tags[0].length, 21);

  // Case-insensitive and trimmed duplicate detection (-10 per duplicate)
  const dupTags = auditTags([...OPTIMAL_TAGS.slice(0, 12), '  WILDFLOWER CREWNECK  ']);
  assert.equal(dupTags.valid, true);
  assert.equal(dupTags.score, 90);
  assert.ok(dupTags.issues.some((i) => i.includes("Duplicate tag 'wildflower crewneck'")));

  // Single-word boundary: 3 allowed (100), 4 penalized (-10 -> 90)
  const threeSingle = auditTags([...OPTIMAL_TAGS.slice(0, 10), 'floral', 'botanical', 'sweater']);
  assert.equal(threeSingle.single_word_count, 3);
  assert.equal(threeSingle.score, 100);

  const fourSingle = auditTags([...OPTIMAL_TAGS.slice(0, 9), 'floral', 'botanical', 'sweater', 'crewneck']);
  assert.equal(fourSingle.single_word_count, 4);
  assert.equal(fourSingle.score, 90);

  // Score clamps at 0 under stacked penalties
  const terrible = auditTags(Array.from({ length: 14 }, () => 'this tag is way over twenty chars'));
  assert.equal(terrible.score, 0);
  assert.equal(terrible.valid, false);
});

test('auditListing computes weighted scores, grade tiers, readiness gating, and shared keywords', () => {
  const best = auditListing(OPTIMAL_TITLE, OPTIMAL_TAGS, OPTIMAL_DESCRIPTION);
  assert.equal(best.overall_score, 100);
  assert.equal(best.grade, 'A+');
  assert.equal(best.is_ready_to_publish, true);
  assert.equal(best.description_score, 100);
  assert.equal(best.description_issues.length, 0);
  assert.ok(best.shared_keywords_count >= 5);
  assert.ok(best.shared_keywords.length <= 8);
  assert.deepEqual([...best.shared_keywords], [...best.shared_keywords].sort());

  // Short description (<100 chars) deducts 30 from description_score (3 points overall)
  const shortDesc = auditListing(OPTIMAL_TITLE, OPTIMAL_TAGS, 'Too short');
  assert.equal(shortDesc.description_score, 70);
  assert.equal(shortDesc.overall_score, 97);
  assert.equal(shortDesc.grade, 'A+');
  assert.ok(shortDesc.description_issues[0].includes('<100'));

  // Very long description (>4000 chars) logs issue without lowering description_score
  const longDesc = auditListing(OPTIMAL_TITLE, OPTIMAL_TAGS, 'a'.repeat(4001));
  assert.equal(longDesc.description_score, 100);
  assert.ok(longDesc.description_issues[0].includes('>4000'));

  // Grade A (88-94): title 100, tags 88 (10 tags), desc 70 -> round(45 + 39.6 + 7) = 92
  const gradeA = auditListing(OPTIMAL_TITLE, OPTIMAL_TAGS.slice(0, 10), '');
  assert.equal(gradeA.overall_score, 92);
  assert.equal(gradeA.grade, 'A');
  assert.equal(gradeA.is_ready_to_publish, true);

  // Grade B (75-87) but NOT ready to publish when tags are invalid (>13 tags)
  const invalidButHighScore = auditListing(OPTIMAL_TITLE, [...OPTIMAL_TAGS, 'extra floral tag'], OPTIMAL_DESCRIPTION);
  assert.equal(invalidButHighScore.overall_score, 87); // round(45 + 31.5 + 10)
  assert.equal(invalidButHighScore.grade, 'B');
  assert.equal(invalidButHighScore.is_ready_to_publish, false);

  // Grade C (60-74): title 75 (short 3 words), tags 68 (5 tags -> 100 - 32), desc 70 -> round(33.75 + 30.6 + 7) = 71
  const gradeC = auditListing('Cozy Floral Sweatshirt', OPTIMAL_TAGS.slice(0, 5), 'Short');
  assert.equal(gradeC.overall_score, 71);
  assert.equal(gradeC.grade, 'C');
  assert.equal(gradeC.is_ready_to_publish, false);

  // Grade F (<60): empty title & tags
  const gradeF = auditListing('', [], '');
  assert.equal(gradeF.overall_score, 29); // round(0 + 21.6 + 7)
  assert.equal(gradeF.grade, 'F');
  assert.equal(gradeF.is_ready_to_publish, false);

  // Shared keywords cap at 8 in returned slice while count reports full total
  const manySharedTitle =
    'alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november';
  const manySharedTags = [
    'alpha bravo',
    'charlie delta',
    'echo foxtrot',
    'golf hotel',
    'india juliet',
    'kilo lima',
    'mike november',
    'oscar papa',
    'quebec romeo',
    'sierra tango',
    'uniform victor',
    'whiskey xray',
    'yankee zulu',
  ];
  const sharedRes = auditListing(manySharedTitle, manySharedTags, OPTIMAL_DESCRIPTION);
  assert.equal(sharedRes.shared_keywords_count, 14);
  assert.equal(sharedRes.shared_keywords.length, 8);
  assert.deepEqual(sharedRes.shared_keywords, [
    'alpha',
    'bravo',
    'charlie',
    'delta',
    'echo',
    'foxtrot',
    'golf',
    'hotel',
  ]);
});

test('calculateProfit computes exact Etsy fees, offsite ads tiers, break-even, and edge cases', () => {
  const def = calculateProfit({});
  assert.equal(def.retail_price, 38.99);
  assert.equal(def.shipping_charged, 0);
  assert.equal(def.gross_revenue, 38.99);
  assert.equal(def.total_production_cost, 15.5);
  assert.equal(def.offsite_ads_rate, 0);
  assert.equal(def.offsite_ads_tier, '0% (Organic)');
  assert.deepEqual(def.etsy_fees, {
    listing_fee: 0.2,
    transaction_fee: 2.53,
    payment_processing_fee: 1.42,
    offsite_ads_fee: 0,
    total_etsy_fees: 4.15,
  });
  assert.equal(def.total_costs, 19.65);
  assert.equal(def.net_profit, 19.34);
  assert.equal(def.net_margin_pct, 49.6);
  assert.equal(def.roi_pct, 124.8);
  assert.equal(def.break_even_price, 17.62);
  assert.equal(def.profitable, true);

  // Offsite ads accepts decimal (0.12 / 0.15) and integer percent (12 / 15); unknown values -> 0
  const ads12Dec = calculateProfit({ retailPrice: 40, podBaseCost: 15, shippingCharged: 5, offsiteAdsRate: 0.12 });
  const ads12Int = calculateProfit({ retailPrice: 40, podBaseCost: 15, shippingCharged: 5, offsiteAdsRate: 12 });
  assert.deepEqual(ads12Dec, ads12Int);
  assert.equal(ads12Dec.offsite_ads_rate, 0.12);
  assert.equal(ads12Dec.offsite_ads_tier, '12% (>=$10k/yr)');
  assert.equal(ads12Dec.gross_revenue, 45);
  assert.equal(ads12Dec.etsy_fees.offsite_ads_fee, 5.4);

  const ads15Dec = calculateProfit({ retailPrice: 50, podBaseCost: 20, offsiteAdsRate: 0.15 });
  const ads15Int = calculateProfit({ retailPrice: 50, podBaseCost: 20, offsiteAdsRate: 15 });
  assert.deepEqual(ads15Dec, ads15Int);
  assert.equal(ads15Dec.offsite_ads_rate, 0.15);
  assert.equal(ads15Dec.offsite_ads_tier, '15% (<$10k/yr)');
  assert.equal(ads15Dec.etsy_fees.offsite_ads_fee, 7.5);

  const unknownAds = calculateProfit({ retailPrice: 30, podBaseCost: 10, offsiteAdsRate: 0.25 });
  assert.equal(unknownAds.offsite_ads_rate, 0);
  assert.equal(unknownAds.offsite_ads_tier, '0% (Organic)');

  // Digital product (0 production cost) avoids Infinity ROI
  const digital = calculateProfit({ retailPrice: 9.99, podBaseCost: 0, shippingCost: 0 });
  assert.equal(digital.total_production_cost, 0);
  assert.equal(digital.roi_pct, 0);
  assert.equal(digital.profitable, true);

  // Zero revenue & negative inputs clamped to 0
  const zeroRev = calculateProfit({
    retailPrice: -10,
    podBaseCost: -5,
    shippingCharged: Number.NaN,
    shippingCost: -2,
  });
  assert.equal(zeroRev.gross_revenue, 0);
  assert.equal(zeroRev.total_production_cost, 0);
  assert.equal(zeroRev.net_margin_pct, 0);
  assert.equal(zeroRev.roi_pct, 0);
  assert.equal(zeroRev.net_profit, -0.45);
  assert.equal(zeroRev.profitable, false);
});

test('generatePodPayload generates valid Printify and Gelato payloads with fallbacks and tag capping', () => {
  // Printify defaults
  const defPrintify = generatePodPayload({});
  assert.equal(defPrintify.provider, 'printify');
  assert.equal(defPrintify.blueprint_key, 'comfort_colors_1717');
  assert.equal(defPrintify.blueprint_id, 638);
  assert.equal(defPrintify.print_provider_id, 29);
  assert.equal(defPrintify.variants[0].price, 3299);
  assert.equal(defPrintify.print_areas[0].position, 'front');
  assert.equal(defPrintify.metadata.provider_name, 'Monster Digital');

  // Printify custom blueprint, custom price (including 0), and >13 tags capped to 13
  const customPrintify = generatePodPayload({
    provider: 'unknown-provider',
    blueprintKey: 'gildan_18000',
    title: 'Crewneck',
    description: 'Desc',
    tags: Array.from({ length: 16 }, (_, i) => `tag ${i}`),
    designImageUrl: 'https://example.com/art.png',
    retailPriceUsd: 42.5,
  });
  assert.equal(customPrintify.provider, 'printify');
  assert.equal(customPrintify.blueprint_key, 'gildan_18000');
  assert.equal(customPrintify.blueprint_id, 49);
  assert.equal(customPrintify.tags.length, 13);
  assert.equal(customPrintify.variants[0].price, 4250);
  assert.equal(customPrintify.print_areas[0].images[0].src, 'https://example.com/art.png');

  // Gelato case-insensitive provider + fine_art_poster_18x24
  const gelato = generatePodPayload({
    provider: 'GELATO',
    blueprintKey: 'fine_art_poster_18x24',
    title: 'Poster',
    description: 'Archival',
    tags: ['botanical poster'],
    retailPriceUsd: 0,
  });
  assert.equal(gelato.provider, 'gelato');
  assert.equal(gelato.apiVersion, 'v4');
  assert.equal(gelato.blueprint_key, 'fine_art_poster_18x24');
  assert.deepEqual(gelato.salesChannels, ['etsy']);
  assert.equal(gelato.variants[0].productUid, GELATO_PRODUCTS.fine_art_poster_18x24.product_uid);
  assert.deepEqual(gelato.variants[0].retailPrice, { amount: 0, currency: 'USD' });
  assert.deepEqual(gelato.metadata.fulfillment_regions, GELATO_PRODUCTS.fine_art_poster_18x24.fulfillment_regions);

  // Unknown blueprint falls back to comfort_colors_1717; non-array tags -> []
  const fallbackPrintify = generatePodPayload({ provider: 'printify', blueprintKey: 'nonexistent', tags: 'bad' });
  assert.equal(fallbackPrintify.blueprint_key, 'comfort_colors_1717');
  assert.deepEqual(fallbackPrintify.tags, []);

  const fallbackGelato = generatePodPayload({ provider: 'gelato', blueprintKey: 'nonexistent', tags: null });
  assert.equal(fallbackGelato.blueprint_key, 'comfort_colors_1717');
  assert.deepEqual(fallbackGelato.tags, []);
});

test('buildMcpBundle constructs JSON-RPC envelopes, config defaults, error handling, and shell escaping', () => {
  const valid = buildMcpBundle({
    toolId: 'etsy_search_listings',
    argsText: JSON.stringify({ keywords: "mother's day mug", limit: 5 }),
    clientId: '  abc123key  ',
    shopId: '  98765  ',
  });

  assert.equal(valid.parseError, '');
  assert.deepEqual(valid.parsedArgs, { keywords: "mother's day mug", limit: 5 });

  const rpc = JSON.parse(valid.jsonRpcText);
  assert.deepEqual(rpc, {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'etsy_search_listings',
      arguments: { keywords: "mother's day mug", limit: 5 },
    },
  });

  const cfg = JSON.parse(valid.mcpConfigText);
  assert.deepEqual(cfg, valid.mcpConfigObj);
  assert.equal(cfg.mcpServers['etsy-connector'].env.ETSY_API_KEY, 'abc123key');
  assert.equal(cfg.mcpServers['etsy-connector'].env.ETSY_SHOP_ID, '98765');
  assert.ok(valid.stdioPipeCmd.includes("mother'\\''s day mug"));

  // Invalid JSON and empty clientId/shopId fallbacks
  const invalid = buildMcpBundle({
    toolId: 'etsy_get_shop_details',
    argsText: '{bad json',
    clientId: '   ',
    shopId: '  ',
  });
  assert.equal(invalid.parsedArgs, null);
  assert.ok(invalid.parseError.length > 0);
  assert.deepEqual(JSON.parse(invalid.jsonRpcText).params.arguments, {});
  assert.equal(invalid.mcpConfigObj.mcpServers['etsy-connector'].env.ETSY_API_KEY, '${ETSY_API_KEY}');
  assert.equal(invalid.mcpConfigObj.mcpServers['etsy-connector'].env.ETSY_SHOP_ID, 'me');
});

test('analyzeQuota computes QPD/QPS utilization, clamping, delay, and health tiers accurately', () => {
  const def = analyzeQuota({});
  assert.deepEqual(def, {
    pollsPerDay: 48,
    listSweepCallsPerPoll: 2,
    detailCallsPerPoll: 140,
    draftCallsPerDay: 125,
    totalDailyCalls: 6941,
    qpdUtilizationPct: 69.4,
    remainingQpd: 3059,
    unthrottledPeakQps: 8.8,
    safeDelayMs: 460,
    qpsSafe: true,
    qpdSafe: true,
    healthScore: 80,
  });

  // Low load -> 100 health, detailCallsPerPoll = 0 when cpl = 1
  const low = analyzeQuota({
    activeListingCount: 10,
    pollIntervalMin: 60,
    callsPerListing: 1,
    parallelWorkers: 1,
    dailyDrafts: 0,
  });
  assert.equal(low.pollsPerDay, 24);
  assert.equal(low.listSweepCallsPerPoll, 1);
  assert.equal(low.detailCallsPerPoll, 0);
  assert.equal(low.totalDailyCalls, 24);
  assert.equal(low.safeDelayMs, 115);
  assert.equal(low.qpsSafe, true);
  assert.equal(low.qpdSafe, true);
  assert.equal(low.healthScore, 100);

  // High QPD (80-100%) with low workers -> -25 penalty -> 75
  // 8500 calls: listings=100, interval=15 (96 polls), cpl=2 -> 96*(1+100)=9696 calls (97.0%), workers=2 (4.4 QPS)
  const warnQpd = analyzeQuota({
    activeListingCount: 100,
    pollIntervalMin: 15,
    callsPerListing: 2,
    parallelWorkers: 2,
    dailyDrafts: 0,
  });
  assert.equal(warnQpd.totalDailyCalls, 9696);
  assert.equal(warnQpd.qpdUtilizationPct, 97);
  assert.equal(warnQpd.qpdSafe, true);
  assert.equal(warnQpd.qpsSafe, true);
  assert.equal(warnQpd.healthScore, 75);

  // Over QPD (>100%) and over QPS (>10) -> -55 and -25 => 20, remainingQpd clamped to 0
  const overloaded = analyzeQuota({
    activeListingCount: 500,
    pollIntervalMin: 5,
    callsPerListing: 3,
    parallelWorkers: 10,
    dailyDrafts: 50,
  });
  assert.equal(overloaded.qpdSafe, false);
  assert.equal(overloaded.qpsSafe, false);
  assert.equal(overloaded.remainingQpd, 0);
  assert.equal(overloaded.unthrottledPeakQps, 22);
  assert.equal(overloaded.healthScore, 20);

  // Clamping edge cases: sub-minimum values clamp cleanly
  const clamped = analyzeQuota({
    activeListingCount: -50,
    pollIntervalMin: 1,
    callsPerListing: 0,
    parallelWorkers: 0,
    dailyDrafts: -10,
  });
  assert.equal(clamped.pollsPerDay, 288); // 1440 / 5
  assert.equal(clamped.listSweepCallsPerPoll, 1);
  assert.equal(clamped.detailCallsPerPoll, 0);
  assert.equal(clamped.draftCallsPerDay, 0);
  assert.equal(clamped.totalDailyCalls, 288);
  assert.equal(clamped.unthrottledPeakQps, 2.2);
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ETSY_POD_FORGE_VERSION,
  TITLE_MAX,
  FRONTLOAD_WINDOW,
  MAX_TAGS,
  TAG_CHAR_MAX,
  SAFE_ACRONYMS,
  STOPWORDS,
  POD_CADRES,
  POD_PRESETS,
  MCP_TOOLS,
  PROMPT_VAULT_RECIPES,
  lightStem,
  parseTagsInput,
  slugify,
  auditEtsyListing,
  normalizeTitle,
  cleanTagsList,
  calculatePodMargins,
  validateCanvasSpec,
  buildFulfillmentPayloads,
} from '../src/utils/etsyPodForgeEngine.js';

test('constants and static catalogs maintain expected invariants', () => {
  assert.equal(ETSY_POD_FORGE_VERSION, '2.6.0');
  assert.equal(TITLE_MAX, 140);
  assert.equal(FRONTLOAD_WINDOW, 40);
  assert.equal(MAX_TAGS, 13);
  assert.equal(TAG_CHAR_MAX, 20);

  assert.ok(SAFE_ACRONYMS instanceof Set);
  assert.ok(SAFE_ACRONYMS.has('DPI'));
  assert.ok(SAFE_ACRONYMS.has('DTG'));
  assert.ok(SAFE_ACRONYMS.has('CMYK'));
  assert.ok(SAFE_ACRONYMS.has('XXXL'));

  assert.ok(STOPWORDS instanceof Set);
  assert.ok(STOPWORDS.has('the'));
  assert.ok(STOPWORDS.has('for'));
  assert.ok(!STOPWORDS.has('mug'));

  assert.equal(POD_CADRES.length, 5);
  const cadreIds = new Set(POD_CADRES.map((c) => c.id));
  assert.deepEqual(cadreIds, new Set(['apparel', 'mugs', 'totes', 'wall_art', 'crafting']));

  let totalPrompts = 0;
  for (const cadre of POD_CADRES) {
    assert.ok(cadre.canvasWidth >= 2000);
    assert.ok(cadre.canvasHeight >= 2000);
    assert.equal(cadre.dpi, 300);
    assert.equal(typeof cadre.printifyBlueprintId, 'number');
    assert.equal(typeof cadre.printifyProviderId, 'number');
    assert.equal(typeof cadre.printifyVariantId, 'number');
    assert.ok(typeof cadre.gelatoUid === 'string' && cadre.gelatoUid.length > 0);
    assert.ok(cadre.defaultRetail > cadre.defaultProd + cadre.defaultShip);
    totalPrompts += cadre.promptCount;
  }
  assert.equal(totalPrompts, 53);

  assert.equal(POD_PRESETS.length, 4);
  for (const preset of POD_PRESETS) {
    assert.ok(cadreIds.has(preset.cadreId), `preset ${preset.id} references valid cadre`);
    assert.ok(typeof preset.title === 'string' && preset.title.length > 0);
    assert.ok(Array.isArray(preset.tags));
  }

  assert.equal(MCP_TOOLS.length, 6);
  for (const tool of MCP_TOOLS) {
    assert.ok(tool.name.startsWith('pod_'));
    assert.doesNotThrow(() => JSON.parse(tool.args));
    assert.ok(tool.summary.length > 10);
  }

  assert.equal(PROMPT_VAULT_RECIPES.length, 10);
  for (const recipe of PROMPT_VAULT_RECIPES) {
    assert.ok(cadreIds.has(recipe.cadre), `recipe ${recipe.id} references valid cadre`);
    assert.ok(recipe.prompt.length > 20);
  }
});

test('lightStem normalizes casing, punctuation, short words, and suffix rules', () => {
  assert.equal(lightStem(''), '');
  assert.equal(lightStem(null), '');
  assert.equal(lightStem(undefined), '');
  assert.equal(lightStem('!!!'), '');

  // Short words (<= 3 chars) stay intact
  assert.equal(lightStem('art'), 'art');
  assert.equal(lightStem('mug'), 'mug');
  assert.equal(lightStem('ies'), 'ies');

  // -ies (> 4 chars) -> -y
  assert.equal(lightStem('berries'), 'berry');
  assert.equal(lightStem('Daisies!'), 'daisy');
  // 4-char -ies falls through to -s rule
  assert.equal(lightStem('ties'), 'tie');

  // -ing (> 5 chars)
  assert.equal(lightStem('quilting'), 'quilt');
  assert.equal(lightStem('gardening'), 'garden');
  assert.equal(lightStem('bring'), 'bring');

  // -es (> 4 chars)
  assert.equal(lightStem('boxes'), 'box');
  assert.equal(lightStem('dishes'), 'dish');
  assert.equal(lightStem('tees'), 'tee');

  // -ed (> 4 chars)
  assert.equal(lightStem('printed'), 'print');
  assert.equal(lightStem('used'), 'used');

  // -s (> 3 chars, excluding -ss)
  assert.equal(lightStem('mugs'), 'mug');
  assert.equal(lightStem('posters'), 'poster');
  assert.equal(lightStem('glass'), 'glass');
  assert.equal(lightStem('dress'), 'dress');

  // Unmatched stem
  assert.equal(lightStem('Botanical'), 'botanical');
});

test('parseTagsInput handles arrays, comma/newline strings, and empty values', () => {
  assert.deepEqual(parseTagsInput(['  mug ', '', null, undefined, '  ', 'tote bag']), ['mug', 'tote bag']);
  assert.deepEqual(parseTagsInput('one, two,\nthree\n\n  four , , five  '), ['one', 'two', 'three', 'four', 'five']);
  assert.deepEqual(parseTagsInput(''), []);
  assert.deepEqual(parseTagsInput('   , \n , '), []);
  assert.deepEqual(parseTagsInput(null), []);
  assert.deepEqual(parseTagsInput(undefined), []);
  assert.deepEqual(parseTagsInput([123, '456']), ['123', '456']);
});

test('slugify produces clean URL-safe slugs capped at 48 chars with safe fallback', () => {
  assert.equal(slugify("Grandma's Garden Floral Tee!"), 'grandma-s-garden-floral-tee');
  assert.equal(slugify('  ---Hello___World 300 DPI---  '), 'hello-world-300-dpi');
  assert.equal(slugify(''), 'etsy-pod-listing');
  assert.equal(slugify(null), 'etsy-pod-listing');
  assert.equal(slugify('!!! @@@ ###'), 'etsy-pod-listing');

  const longSlug = slugify('a very long listing title that definitely exceeds forty eight characters in total length');
  assert.ok(longSlug.length <= 48);
  assert.match(longSlug, /^[a-z0-9-]+$/);
});

test('auditEtsyListing scores optimized presets highly and flags needs-audit preset', () => {
  for (const id of ['apparel-garden', 'mugs-songbird', 'wall-botanical']) {
    const preset = POD_PRESETS.find((p) => p.id === id);
    const res = auditEtsyListing(preset.title, preset.tags);
    assert.ok(res.score >= 85, `${id} expected score >= 85, got ${res.score}`);
    assert.ok(['TOP RANKING', 'STRONG SEO'].includes(res.tier));
    assert.equal(res.tags.length, MAX_TAGS);
    assert.equal(res.over20Count, id === 'wall-botanical' ? 1 : 0);
    assert.equal(res.checks.length, 8);
    assert.equal(
      res.checks.reduce((sum, c) => sum + c.max, 0),
      100,
    );
  }

  const badPreset = POD_PRESETS.find((p) => p.id === 'needs-audit');
  const badRes = auditEtsyListing(badPreset.title, badPreset.tags);
  assert.ok(badRes.score < 55, `needs-audit expected score < 55, got ${badRes.score}`);
  assert.equal(badRes.tier, 'AT RISK');
  assert.ok(badRes.titleLen > TITLE_MAX);
  assert.equal(badRes.over20Count, 1);
  assert.ok(badRes.fixes.some((f) => f.includes('Trim title')));
  assert.ok(badRes.fixes.some((f) => f.includes('promo filler')));
  assert.ok(badRes.fixes.some((f) => f.includes('ALL-CAPS')));
  assert.ok(badRes.fixes.some((f) => f.includes('repeated punctuation')));
  assert.ok(badRes.fixes.some((f) => f.includes('Deduplicate title stems')));
  assert.ok(badRes.fixes.some((f) => f.includes('empty tag slots')));
  assert.ok(badRes.fixes.some((f) => f.includes('over 20 chars')));
});

test('auditEtsyListing handles empty input, string tags, and deterministic repeatability', () => {
  const emptyRes = auditEtsyListing('', '');
  assert.equal(emptyRes.titleLen, 0);
  assert.deepEqual(emptyRes.tags, []);
  assert.equal(emptyRes.over20Count, 0);
  assert.equal(emptyRes.multiWordCount, 0);
  assert.equal(emptyRes.overlapCount, 0);
  assert.equal(emptyRes.tier, 'AT RISK');
  assert.ok(emptyRes.score >= 0 && emptyRes.score <= 100);

  const title = 'Archival Botanical Wildflower Print 300 DPI SVG Set, Vintage Meadow Wall Art, Farmhouse Cottagecore Room Decor';
  const tagsCsv = [
    'wildflower print',
    'botanical wall art',
    'vintage meadow',
    'cottagecore decor',
    'farmhouse poster',
    'archival set',
    'gallery frame',
    'floral bedroom',
    'pressed herbarium',
    'nature lover gift',
    'spring cottage',
    'linen matte paper',
    'rustic cabin style',
  ].join(', ');

  const r1 = auditEtsyListing(title, tagsCsv);
  const r2 = auditEtsyListing(title, tagsCsv);
  assert.deepEqual(r1, r2);
  assert.equal(r1.score, 100);
  assert.equal(r1.tier, 'TOP RANKING');
  assert.deepEqual(r1.fixes, []);
  assert.ok(r1.checks.every((c) => c.ok));
});

test('auditEtsyListing edge cases: SAFE_ACRONYMS, overflow tags, exact dupes, and separator limits', () => {
  // SAFE_ACRONYMS should not count as ALL-CAPS spam
  const acronymTitle =
    'Printable Botanical Poster Set in 300 DPI PDF SVG PNG CMYK Format, Vintage Wildflower Gallery Wall Art Print';
  const acronymRes = auditEtsyListing(acronymTitle, ['wildflower print', 'botanical poster', 'vintage gallery']);
  const hygieneCheck = acronymRes.checks.find((c) => c.label === 'Separator & Casing Hygiene');
  assert.equal(hygieneCheck.ok, true);
  assert.equal(hygieneCheck.pts, 14);

  // > 5 separators without repeated separators lowers hygiene score without triggering repeatedSep fix
  const manySepsTitle = 'Floral Mug, Bird Cup, Tea Mug, Coffee Cup, Garden Gift, Nature Mug, Ceramic Cup, Mom Present, Cozy Drinkware';
  const sepRes = auditEtsyListing(manySepsTitle, ['floral mug']);
  const sepHygiene = sepRes.checks.find((c) => c.label === 'Separator & Casing Hygiene');
  assert.equal(sepHygiene.ok, false);
  assert.equal(sepHygiene.pts, 11);

  // Overflow tags (> 13), exact case-insensitive duplicates, and 3+ repeated stems
  const overflowTags = [
    'floral mug',
    'FLORAL MUG',
    'floral cup',
    'floral tea',
    'garden mug',
    'garden cup',
    'bird mug',
    'tea lover',
    'coffee gift',
    'ceramic cup',
    'cozy drink',
    'nature art',
    'mom present',
    'extra tag fourteen',
  ];
  const overRes = auditEtsyListing(
    'Handcrafted Watercolor Songbird Ceramic Coffee Mug 15oz, Cozy Cottagecore Tea Cup, Nature Lover Kitchen Gift',
    overflowTags,
  );
  const slotCheck = overRes.checks.find((c) => c.label.startsWith('13-Tag Slots'));
  assert.equal(slotCheck.ok, false);
  assert.equal(slotCheck.pts, 6);
  assert.ok(overRes.fixes.some((f) => f.includes('Trim 1 overflow tags')));
  assert.ok(overRes.fixes.some((f) => f.includes('exact duplicate')));
  assert.ok(overRes.duplicateStems.some(([stem, count]) => stem === 'floral' && count >= 3));
  assert.ok(overRes.tagDetails[0].repeatedStems.includes('floral'));

  // Boundary lengths: 60-69 chars gets 14 pts with ok: false; 70-89 chars gets 14 pts with ok: true
  const len65 = 'Vintage Wildflower Ceramic Coffee Mug 15oz Cozy Cottagecore Gift!'; // 65 chars
  const len75 = 'Vintage Wildflower Ceramic Coffee Mug 15oz Cozy Cottagecore Nature Lover Qt'; // 75 chars
  const r65 = auditEtsyListing(len65, []);
  const r75 = auditEtsyListing(len75, []);
  assert.equal(r65.checks[0].pts, 14);
  assert.equal(r65.checks[0].ok, false);
  assert.equal(r75.checks[0].pts, 14);
  assert.equal(r75.checks[0].ok, true);
});

test('normalizeTitle cleans punctuation, converts ALL-CAPS spam, preserves safe acronyms, and caps at 140 chars', () => {
  assert.equal(normalizeTitle(''), '');
  assert.equal(normalizeTitle(null), '');

  const cleaned = normalizeTitle('AWESOME!!! RETRO CYBERPUNK POSTER ||| 300 DPI SVG | PDF ART PRINT   GIFT');
  assert.equal(cleaned, 'Awesome Retro Cyberpunk Poster , 300 DPI SVG, PDF ART Print Gift');
  assert.ok(!cleaned.includes('!'));
  assert.ok(!cleaned.includes('|'));
  assert.ok(cleaned.includes('DPI'));
  assert.ok(cleaned.includes('SVG'));
  assert.ok(cleaned.includes('PDF'));

  const presetBad = POD_PRESETS.find((p) => p.id === 'needs-audit');
  const fixedTitle = normalizeTitle(presetBad.title);
  assert.ok(fixedTitle.length <= TITLE_MAX);
  assert.ok(!fixedTitle.endsWith(' '));
  assert.ok(!/\b[A-Z]{4,}\b/.test(fixedTitle));
});

test('cleanTagsList normalizes, strips punctuation, truncates to 20 chars, deduplicates, and caps at 13', () => {
  const dirty = [
    '  Cyberpunk Wall Art Poster Print  ', // > 20 chars, word-boundary trim
    'supercalifragilisticexpialidocious', // > 20 chars, single-word hard trim
    'Wall Art!!!',
    'wall   art', // duplicate after normalization
    '!!!', // becomes empty -> filtered
    'vintage-botanical',
    'tag 4',
    'tag 5',
    'tag 6',
    'tag 7',
    'tag 8',
    'tag 9',
    'tag 10',
    'tag 11',
    'tag 12',
    'tag 13',
    'tag 14',
    'tag 15',
  ];

  const cleaned = cleanTagsList(dirty);
  assert.equal(cleaned.length, MAX_TAGS);
  assert.equal(cleaned[0], 'cyberpunk wall art');
  assert.equal(cleaned[1], 'supercalifragilistic');
  assert.equal(cleaned[2], 'wall art');
  assert.equal(cleaned[3], 'vintage-botanical');
  assert.equal(new Set(cleaned).size, cleaned.length);
  for (const tag of cleaned) {
    assert.ok(tag.length > 0 && tag.length <= TAG_CHAR_MAX);
    assert.match(tag, /^[a-z0-9 -]+$/);
  }

  // Also accepts comma/newline delimited string
  assert.deepEqual(cleanTagsList('Bird Mug!, bird mug\nTea Cup'), ['bird mug', 'tea cup']);
});

test('calculatePodMargins computes exact Etsy 2026 fee schedule across 0%, 12%, and 15% offsite ads', () => {
  const m0 = calculatePodMargins({
    price: 34.99,
    buyerShipping: 0,
    prodCost: 12.5,
    podShipCost: 4.75,
    extraCost: 0.5,
    offsiteAdsRate: 0,
  });

  assert.equal(m0.itemPrice, 34.99);
  assert.equal(m0.shipCharged, 0);
  assert.equal(m0.grossRevenue, 34.99);
  assert.equal(m0.listingFee, 0.2);
  assert.equal(m0.transactionFee, 2.27); // 34.99 * 0.065 = 2.27435
  assert.equal(m0.paymentProcessingFee, 1.3); // 34.99 * 0.03 + 0.25 = 1.2997
  assert.equal(m0.offsiteAdsRate, 0);
  assert.equal(m0.offsiteAdsFee, 0);
  assert.equal(m0.totalEtsyFees, 3.77);
  assert.equal(m0.totalCogs, 17.75);
  assert.equal(m0.netProfit, 13.47);
  assert.equal(m0.breakEvenRoas, 2.6);
  assert.equal(m0.breakEvenGross, 20.11);
  assert.equal(m0.target30MarginGross, 30.08);

  const m12 = calculatePodMargins({
    price: 21.99,
    buyerShipping: 4.99,
    prodCost: 6.8,
    podShipCost: 4.5,
    extraCost: 0.35,
    offsiteAdsRate: 0.12,
  });
  assert.equal(m12.grossRevenue, 26.98);
  assert.equal(m12.offsiteAdsRate, 0.12);
  assert.equal(m12.offsiteAdsFee, 3.24);
  assert.equal(m12.transactionFee, 1.75);
  assert.equal(m12.paymentProcessingFee, 1.06);
  assert.equal(m12.totalEtsyFees, 6.25);
  assert.equal(m12.totalCogs, 11.65);
  assert.equal(m12.netProfit, 9.08);
  assert.ok(m12.breakEvenRoas > 0);

  const m15 = calculatePodMargins({
    price: 34.99,
    buyerShipping: 0,
    prodCost: 12.5,
    podShipCost: 4.75,
    extraCost: 0.5,
    offsiteAdsRate: 0.15,
  });
  assert.equal(m15.offsiteAdsRate, 0.15);
  assert.equal(m15.offsiteAdsFee, 5.25);
  assert.ok(m15.netProfit < m0.netProfit);
  assert.ok(m15.breakEvenGross > m0.breakEvenGross);
  assert.ok(m15.target30MarginGross > m0.target30MarginGross);

  // Verify break-even gross price yields ~0 net profit (within 2 cents rounding)
  const atBreakEven = calculatePodMargins({
    price: m15.breakEvenGross,
    prodCost: 12.5,
    podShipCost: 4.75,
    extraCost: 0.5,
    offsiteAdsRate: 0.15,
  });
  assert.ok(Math.abs(atBreakEven.netProfit) <= 0.02);

  // Verify target 30% margin price yields ~30% net margin
  const atTarget30 = calculatePodMargins({
    price: m15.target30MarginGross,
    prodCost: 12.5,
    podShipCost: 4.75,
    extraCost: 0.5,
    offsiteAdsRate: 0.15,
  });
  assert.ok(Math.abs(atTarget30.netMarginPct - 30) <= 0.2);
});

test('calculatePodMargins handles edge cases: zero revenue, negatives, losses, and invalid ads rates', () => {
  const zero = calculatePodMargins({});
  assert.equal(zero.grossRevenue, 0);
  assert.equal(zero.paymentProcessingFee, 0);
  assert.equal(zero.listingFee, 0.2);
  assert.equal(zero.totalEtsyFees, 0.2);
  assert.equal(zero.netProfit, -0.2);
  assert.equal(zero.grossMarginPct, 0);
  assert.equal(zero.netMarginPct, 0);
  assert.equal(zero.feePctOfRev, 0);
  assert.equal(zero.breakEvenRoas, null);

  const clamped = calculatePodMargins({
    price: -50,
    buyerShipping: -10,
    prodCost: -5,
    podShipCost: 'not-a-number',
    extraCost: null,
    offsiteAdsRate: 0.99, // invalid rate falls back to 0
  });
  assert.equal(clamped.itemPrice, 0);
  assert.equal(clamped.shipCharged, 0);
  assert.equal(clamped.totalCogs, 0);
  assert.equal(clamped.offsiteAdsRate, 0);

  const loss = calculatePodMargins({
    price: 10,
    prodCost: 12,
    podShipCost: 5,
    offsiteAdsRate: 0.15,
  });
  assert.ok(loss.netProfit < 0);
  assert.equal(loss.breakEvenRoas, null);
});

test('validateCanvasSpec checks DPI, dimensions, inch math, and unknown cadre fallback', () => {
  // Every canonical cadre passes with its own default spec
  for (const cadre of POD_CADRES) {
    const spec = validateCanvasSpec({ cadreId: cadre.id });
    assert.equal(spec.cadreId, cadre.id);
    assert.equal(spec.width, cadre.canvasWidth);
    assert.equal(spec.height, cadre.canvasHeight);
    assert.equal(spec.dpi, 300);
    assert.equal(spec.meetsDpi, true);
    assert.equal(spec.meetsSize, true);
    assert.equal(spec.printReady, true);
    assert.equal(spec.targetSpec, `${cadre.canvasWidth}×${cadre.canvasHeight} px @ 300 DPI`);
  }

  // Apparel default inches: 4500/300 = 15", 5400/300 = 18"
  const apparelSpec = validateCanvasSpec({ cadreId: 'apparel' });
  assert.equal(apparelSpec.printInches, '15" × 18"');

  // Low DPI fails meetsDpi and printReady even when pixel dimensions meet spec
  const lowDpi = validateCanvasSpec({ cadreId: 'mugs', width: 2000, height: 2000, dpi: 150 });
  assert.equal(lowDpi.meetsDpi, false);
  assert.equal(lowDpi.meetsSize, true);
  assert.equal(lowDpi.printReady, false);
  assert.equal(lowDpi.printInches, '13.33" × 13.33"');

  // Undersized canvas fails meetsSize and printReady even at 300+ DPI
  const tooSmall = validateCanvasSpec({ cadreId: 'wall_art', width: 3000, height: 6000, dpi: 300 });
  assert.equal(tooSmall.meetsDpi, true);
  assert.equal(tooSmall.meetsSize, false);
  assert.equal(tooSmall.printReady, false);

  // Unknown cadreId falls back to apparel; negative DPI guards division by Math.max(1, d)
  const fallback = validateCanvasSpec({ cadreId: 'nonexistent', width: 4500, height: 5400, dpi: -10 });
  assert.equal(fallback.cadreId, 'apparel');
  assert.equal(fallback.meetsDpi, false);
  assert.equal(fallback.printInches, '4500" × 5400"');
});

test('buildFulfillmentPayloads builds valid Printify & Gelato v4 payloads and enforces caps/fallbacks', () => {
  const longTitle = 'A'.repeat(180);
  const manyTags = Array.from({ length: 16 }, (_, i) => `tag ${i + 1}`);

  const { cadre, printify, gelato } = buildFulfillmentPayloads({
    cadreId: 'mugs',
    title: `  ${longTitle}  `,
    description: '  Dishwasher safe 15oz ceramic mug.  ',
    tags: manyTags,
    itemPrice: 21.99,
  });

  assert.equal(cadre.id, 'mugs');
  assert.equal(printify.title.length, TITLE_MAX);
  assert.equal(printify.description, 'Dishwasher safe 15oz ceramic mug.');
  assert.equal(printify.blueprint_id, 68);
  assert.equal(printify.print_provider_id, 26);
  assert.equal(printify.tags.length, MAX_TAGS);
  assert.deepEqual(printify.variants, [{ id: 33719, price: 2199, is_enabled: true }]);
  assert.deepEqual(printify.print_areas[0].variant_ids, [33719]);
  assert.equal(printify.print_areas[0].placeholders[0].position, 'front');

  assert.equal(gelato.apiVersion, 'v4');
  assert.equal(gelato.templateId, 'tpl-mugs');
  assert.equal(gelato.title.length, TITLE_MAX);
  assert.equal(gelato.isVisibleInTheOnlineStore, false);
  assert.deepEqual(gelato.salesChannels, ['etsy']);
  assert.equal(gelato.tags.length, MAX_TAGS);
  assert.equal(gelato.variants[0].productUid, cadre.gelatoUid);
  assert.equal(gelato.variants[0].currency, 'USD');
  assert.equal(gelato.variants[0].retailPrice, 21.99);
  assert.equal(
    gelato.variants[0].imagePlaceholders[0].fileUrl,
    'https://etsy-pod.nullai.tech/exports/mugs_300dpi_master.png',
  );

  // Unknown cadre falls back to apparel; negative price clamps to 0; string tags are parsed
  const fallback = buildFulfillmentPayloads({
    cadreId: 'unknown-cadre',
    title: 'Fallback Listing',
    tags: 'one, two, three',
    itemPrice: -15.5,
  });
  assert.equal(fallback.cadre.id, 'apparel');
  assert.equal(fallback.printify.blueprint_id, 638);
  assert.equal(fallback.printify.variants[0].price, 0);
  assert.equal(fallback.gelato.variants[0].retailPrice, 0);
  assert.deepEqual(fallback.printify.tags, ['one', 'two', 'three']);
  assert.equal(fallback.gelato.templateId, 'tpl-apparel');
});

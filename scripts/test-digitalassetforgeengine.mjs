import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ENGINE_VERSION,
  PRINT_RATIOS,
  NICHE_TAGS,
  estimateJpegMb,
  computePackData,
  generateEtsyListing,
} from '../src/utils/digitalAssetForgeEngine.js';

test('ENGINE_VERSION and static catalogs match expected invariants', () => {
  assert.equal(ENGINE_VERSION, '2.6.0');

  assert.equal(PRINT_RATIOS.length, 5);
  assert.deepEqual(
    PRINT_RATIOS.map((r) => r.id),
    ['2x3', '3x4', '4x5', '11x14', 'iso-a'],
  );

  for (const ratio of PRINT_RATIOS) {
    assert.equal(typeof ratio.ratio, 'string');
    assert.equal(typeof ratio.label, 'string');
    assert.equal(typeof ratio.shortCode, 'string');
    assert.ok(ratio.inchesW > 0 && ratio.inchesH > 0);
    assert.ok(ratio.exportW > 0 && ratio.exportH > 0);
    const expectedAspect = ratio.id === 'iso-a' ? 1 / Math.SQRT2 : ratio.inchesW / ratio.inchesH;
    assert.equal(ratio.aspect, expectedAspect);
    assert.ok(Math.abs(ratio.inchesW / ratio.inchesH - ratio.aspect) < 1e-3);
    assert.ok(Math.abs(ratio.exportW / ratio.exportH - ratio.aspect) < 1e-3);
  }

  assert.deepEqual(Object.keys(NICHE_TAGS).sort(), [
    'abstract',
    'botanical',
    'geometric',
    'landscape',
  ]);

  for (const [niche, tags] of Object.entries(NICHE_TAGS)) {
    assert.equal(tags.length, 13, `${niche} must have exactly 13 Etsy tags`);
    assert.equal(new Set(tags).size, 13, `${niche} tags must be unique`);
    for (const tag of tags) {
      assert.ok(tag.length > 0 && tag.length <= 20, `invalid tag length: ${tag}`);
    }
    assert.ok(tags.includes('300 dpi print'));
    assert.ok(tags.includes('instant download'));
  }
});

test('estimateJpegMb computes calibrated sizes, quality bands, clamping, and floor', () => {
  // Reference 2:3 at 300 DPI (7200x10800), Q92 -> 11.9 MB
  assert.equal(estimateJpegMb(7200, 10800), 11.9);
  assert.equal(estimateJpegMb(7200, 10800, 92), 11.9);

  // Falsy / non-numeric quality falls back to 92
  assert.equal(estimateJpegMb(7200, 10800, 0), 11.9);
  assert.equal(estimateJpegMb(7200, 10800, Number.NaN), 11.9);
  assert.equal(estimateJpegMb(7200, 10800, undefined), 11.9);
  assert.equal(estimateJpegMb(7200, 10800, null), 11.9);

  // Quality clamping below 70 and above 100
  const q70 = estimateJpegMb(7200, 10800, 70);
  assert.equal(estimateJpegMb(7200, 10800, 40), q70);
  assert.equal(estimateJpegMb(7200, 10800, -10), q70);
  assert.equal(q70, 8.5);

  const q80 = estimateJpegMb(7200, 10800, 80);
  const q90 = estimateJpegMb(7200, 10800, 90);
  const q92 = estimateJpegMb(7200, 10800, 92);
  const q95 = estimateJpegMb(7200, 10800, 95);
  const q96 = estimateJpegMb(7200, 10800, 96);
  const q100 = estimateJpegMb(7200, 10800, 100);
  const q120 = estimateJpegMb(7200, 10800, 120);

  assert.equal(q80, 9.8);
  assert.equal(q90, 11.2);
  assert.equal(q95, 12.9);
  assert.equal(q96, 16.0);
  assert.equal(q100, q96);
  assert.equal(q120, q96);
  assert.ok(q70 < q80 && q80 < q90 && q90 < q92 && q92 < q95 && q95 < q96);

  // Numeric string quality works
  assert.equal(estimateJpegMb(7200, 10800, '80'), q80);

  // Minimum floor of 0.5 MB for tiny or zero dimensions
  assert.equal(estimateJpegMb(0, 0, 92), 0.5);
  assert.equal(estimateJpegMb(100, 100, 70), 0.5);
});

test('computePackData default 300 DPI Q92 produces exact matrix, 2 Etsy-compliant ZIPs, and profit breakdown', () => {
  const result = computePackData();
  const resultEmptyObj = computePackData({});
  assert.deepEqual(result, resultEmptyObj);

  assert.equal(result.matrix.length, 5);
  assert.deepEqual(
    result.matrix.map((m) => ({
      id: m.id,
      pxW: m.pxW,
      pxH: m.pxH,
      maxPrint: m.maxPrint,
      estJpegMbNum: m.estJpegMbNum,
      status: m.status,
    })),
    [
      { id: '2x3', pxW: 7200, pxH: 10800, maxPrint: '24×36"', estJpegMbNum: 11.9, status: 'PASS' },
      { id: '3x4', pxW: 5400, pxH: 7200, maxPrint: '18×24"', estJpegMbNum: 5.9, status: 'PASS' },
      { id: '4x5', pxW: 4800, pxH: 6000, maxPrint: '16×20"', estJpegMbNum: 4.4, status: 'PASS' },
      { id: '11x14', pxW: 3300, pxH: 4200, maxPrint: '11×14"', estJpegMbNum: 2.1, status: 'PASS' },
      { id: 'iso-a', pxW: 7016, pxH: 9933, maxPrint: 'A1 (23.4×33.1")', estJpegMbNum: 10.6, status: 'PASS' },
    ],
  );

  // Verify formatted matrix fields
  assert.equal(result.matrix[0].dimensions, '7200 × 10800 px');
  assert.equal(result.matrix[0].jpegMb, '11.9 MB');
  assert.ok(result.matrix[0].rawMb.endsWith(' MB'));
  assert.ok(result.matrix[0].pngMb.endsWith(' MB'));

  // Combined 5 prints + 1.2 MB printing guide
  assert.equal(result.totalJpegMb, 36.1);
  assert.equal(result.etsyCompliant, true);
  assert.equal(result.zipBundles.length, 2);

  assert.deepEqual(result.zipBundles, [
    {
      id: 'zip-1',
      archive: 'Pack-Part-1-2x3-3x4.zip',
      ratiosIncluded: '2:3 + 3:4',
      fileCount: '2 prints',
      estSize: '17.8 MB',
      headroom: '2.2 MB free',
      totalMbNum: 17.8,
      status: 'PASS',
    },
    {
      id: 'zip-2',
      archive: 'Pack-Part-2-4x5-11x14-ISO-A.zip',
      ratiosIncluded: '4:5 + 11:14 + ISO A-Series + Guide',
      fileCount: '3 prints + Guide',
      estSize: '18.3 MB',
      headroom: '1.7 MB free',
      totalMbNum: 18.3,
      status: 'PASS',
    },
  ]);

  // Profit economics at $11.99 x 180/mo
  assert.equal(result.etsyTotalFee, 1.59);
  assert.equal(result.etsyNet, 10.4);
  assert.equal(result.etsyNetMarginPct, 86.7);
  assert.equal(result.directMarginPct, 94.6);

  assert.deepEqual(
    result.profitRows.map((r) => ({
      id: r.id,
      fees: r.fees,
      netUnit: r.netUnit,
      margin: r.margin,
      monthlyNet: r.monthlyNet,
      status: r.status,
    })),
    [
      {
        id: 'gross-digital',
        fees: '$0.00 COGS · $0.00 Ship',
        netUnit: '$11.99',
        margin: '100.0%',
        monthlyNet: '$2158',
        status: 'PASS',
      },
      {
        id: 'etsy-organic',
        fees: '$1.59',
        netUnit: '$10.40',
        margin: '86.7%',
        monthlyNet: '$1872',
        status: 'PASS',
      },
      {
        id: 'etsy-offsite',
        fees: '$3.39',
        netUnit: '$8.60',
        margin: '71.7%',
        monthlyNet: '$1548',
        status: 'PASS',
      },
      {
        id: 'direct-shopify',
        fees: '$0.65',
        netUnit: '$11.34',
        margin: '94.6%',
        monthlyNet: '$2041',
        status: 'PASS',
      },
    ],
  );
});

test('computePackData handles DPI clamping, single-bin packing, and Etsy non-compliance at extreme DPI', () => {
  // DPI below 150 clamps to 150
  const lowDpi = computePackData({ targetDpi: 72, jpegQuality: 85 });
  const dpi150 = computePackData({ targetDpi: 150, jpegQuality: 85 });
  assert.deepEqual(lowDpi, dpi150);
  assert.equal(lowDpi.matrix[0].pxW, 3600);
  assert.equal(lowDpi.matrix[0].pxH, 5400);
  assert.equal(lowDpi.zipBundles.length, 1);
  assert.equal(lowDpi.zipBundles[0].archive, 'Pack-Part-1-2x3-3x4-4x5-11x14-ISO-A.zip');
  assert.equal(lowDpi.zipBundles[0].fileCount, '5 prints + Guide');
  assert.equal(lowDpi.etsyCompliant, true);
  // Smallest print (11x14 at 150 DPI -> 1650x2100) stays above 2.1 MB PNG floor
  const ratio11x14 = lowDpi.matrix.find((m) => m.id === '11x14');
  assert.equal(ratio11x14.pxW, 1650);
  assert.equal(ratio11x14.pxH, 2100);
  assert.equal(ratio11x14.estPngMbNum, 2.4);

  // Falsy DPI falls back to 300
  const fallbackDpi = computePackData({ targetDpi: 0 });
  assert.equal(fallbackDpi.matrix[0].pxW, 7200);

  // Extreme DPI + Q100 pushes bundles past Etsy's 20 MB per-file cap
  const oversized = computePackData({ targetDpi: 600, jpegQuality: 100 });
  assert.equal(oversized.etsyCompliant, false);
  assert.ok(oversized.zipBundles.some((z) => z.status === 'FAIL' && z.totalMbNum > 20.0));
  const failedZip = oversized.zipBundles.find((z) => z.status === 'FAIL');
  assert.ok(failedZip.headroom.startsWith('-'));
});

test('computePackData evaluates uploadMeta source readiness PASS, WARN, and FAIL thresholds', () => {
  // Exact 1.0x source passes all 5 ratios
  const native = computePackData({ uploadMeta: { width: 7200, height: 10800 } });
  assert.ok(native.matrix.every((m) => m.status === 'PASS'));

  // 6000x9000 -> 2x3 (1.20x) and iso-a (1.17x) WARN; smaller ratios PASS
  const medium = computePackData({ uploadMeta: { width: 6000, height: 9000 } });
  const mediumMap = Object.fromEntries(medium.matrix.map((m) => [m.id, m.status]));
  assert.deepEqual(mediumMap, {
    '2x3': 'WARN',
    '3x4': 'PASS',
    '4x5': 'PASS',
    '11x14': 'PASS',
    'iso-a': 'WARN',
  });

  // 3000x4000 -> 11x14 (1.10x) WARN; all larger ratios (>1.35x) FAIL
  const small = computePackData({ uploadMeta: { width: 3000, height: 4000 } });
  const smallMap = Object.fromEntries(small.matrix.map((m) => [m.id, m.status]));
  assert.deepEqual(smallMap, {
    '2x3': 'FAIL',
    '3x4': 'FAIL',
    '4x5': 'FAIL',
    '11x14': 'WARN',
    'iso-a': 'FAIL',
  });

  // Boundary check around 1.05x and 1.35x using 11x14 (3300x4200)
  const atPassEdge = computePackData({
    uploadMeta: { width: 3300 / 1.05, height: 4200 / 1.05 },
  });
  assert.equal(atPassEdge.matrix.find((m) => m.id === '11x14').status, 'PASS');

  const atWarnEdge = computePackData({
    uploadMeta: { width: 3300 / 1.35, height: 4200 / 1.35 },
  });
  assert.equal(atWarnEdge.matrix.find((m) => m.id === '11x14').status, 'WARN');

  const pastWarnEdge = computePackData({
    uploadMeta: { width: 3300 / 1.36, height: 4200 / 1.36 },
  });
  assert.equal(pastWarnEdge.matrix.find((m) => m.id === '11x14').status, 'FAIL');
});

test('computePackData clamps retailPrice and monthlySales and flags low-margin WARN states', () => {
  // Price below $0.50 clamps to $0.50; fees ($0.20 + $0.03 + $0.27 = $0.50) yield $0 net
  const floorPrice = computePackData({ retailPrice: 0.1, monthlySales: -25 });
  assert.equal(floorPrice.etsyTotalFee, 0.5);
  assert.equal(floorPrice.etsyNet, 0);
  assert.equal(floorPrice.etsyNetMarginPct, 0);

  const organicRow = floorPrice.profitRows.find((r) => r.id === 'etsy-organic');
  const offsiteRow = floorPrice.profitRows.find((r) => r.id === 'etsy-offsite');
  const grossRow = floorPrice.profitRows.find((r) => r.id === 'gross-digital');
  assert.equal(organicRow.status, 'WARN');
  assert.equal(offsiteRow.status, 'WARN');
  // monthlySales <= 0 (negative) clamps to 1 -> $0.50 * 1 = $1 rounded to 0 decimals
  assert.equal(grossRow.monthlyNet, '$1');

  // Falsy retailPrice and monthlySales fall back to defaults (11.99 and 180)
  const falsyInputs = computePackData({ retailPrice: 0, monthlySales: 0 });
  const defaults = computePackData();
  assert.deepEqual(falsyInputs.profitRows, defaults.profitRows);

  // Moderate low price ($2.50): etsy organic < 80% -> WARN, offsite < 65% -> WARN
  const lowMargin = computePackData({ retailPrice: 2.5, monthlySales: 10 });
  assert.equal(lowMargin.profitRows.find((r) => r.id === 'etsy-organic').status, 'WARN');
  assert.equal(lowMargin.profitRows.find((r) => r.id === 'etsy-offsite').status, 'WARN');
  assert.equal(lowMargin.profitRows.find((r) => r.id === 'direct-shopify').status, 'PASS');
});

test('generateEtsyListing default output matches Etsy rules and computePackData economics', () => {
  const listing = generateEtsyListing();
  const listingEmptyObj = generateEtsyListing({});
  assert.deepEqual(listing, listingEmptyObj);

  const pack = computePackData();

  assert.equal(listing.niche, 'abstract');
  assert.equal(listing.tagsCount, 13);
  assert.deepEqual(listing.tags, NICHE_TAGS.abstract);
  assert.equal(listing.titleCharCount, listing.title.length);
  assert.ok(listing.titleCharCount <= 135);
  assert.ok(listing.title.includes('Mid-Century Terracotta Arch Gallery Set'));
  assert.ok(listing.title.includes('Modern Abstract Poster'));

  assert.ok(listing.description.startsWith('INSTANT DIGITAL DOWNLOAD'));
  assert.ok(listing.description.includes("'Mid-Century Terracotta Arch Gallery Set'"));
  assert.ok(listing.description.includes('PRINTING_GUIDE.md'));

  assert.deepEqual(listing.economics, {
    retailPriceUsd: 11.99,
    totalPlatformFeesUsd: pack.etsyTotalFee,
    netProfitPerSaleUsd: pack.etsyNet,
    profitMarginPercentage: pack.etsyNetMarginPct,
  });

  // Returned tags array must not alias NICHE_TAGS
  listing.tags.push('mutated');
  assert.equal(NICHE_TAGS.abstract.length, 13);
});

test('generateEtsyListing handles niches, prototype keys, blank titles, truncation, and price clamping', () => {
  // Case-insensitive valid niches
  for (const [input, expectedKey, expectedLabel] of [
    ['BoTaNiCaL', 'botanical', 'Modern Botanical Poster'],
    ['LANDSCAPE', 'landscape', 'Modern Landscape Poster'],
    ['Geometric', 'geometric', 'Modern Geometric Poster'],
  ]) {
    const res = generateEtsyListing({ artworkTitle: 'Aurora', niche: input });
    assert.equal(res.niche, expectedKey);
    assert.deepEqual(res.tags, NICHE_TAGS[expectedKey]);
    assert.ok(res.title.includes(expectedLabel));
  }

  // Unknown and prototype-property niche names safely fall back to abstract
  for (const badNiche of ['unknown-niche', '__proto__', 'constructor', 'toString', '', null]) {
    const res = generateEtsyListing({ niche: badNiche });
    assert.equal(res.niche, 'abstract');
    assert.deepEqual(res.tags, NICHE_TAGS.abstract);
  }

  // Blank or whitespace-only artworkTitle falls back to 'Digital Wall Art Pack'
  for (const blankTitle of ['', '   ', '\t\n', null]) {
    const res = generateEtsyListing({ artworkTitle: blankTitle });
    assert.ok(res.title.startsWith('Digital Wall Art Pack Digital Download'));
    assert.ok(res.description.includes("'Digital Wall Art Pack'"));
  }

  // Exact 135-char boundary: suffix for abstract is 89 chars
  const suffix = ' Digital Download, Printable Wall Art, Modern Abstract Poster, 300 DPI High Res Art Pack';
  const exact135Base = 'A'.repeat(135 - suffix.length);
  const exactRes = generateEtsyListing({ artworkTitle: exact135Base, niche: 'abstract' });
  assert.equal(exactRes.titleCharCount, 135);
  assert.equal(exactRes.title.endsWith('...'), false);

  const over135Base = 'A'.repeat(136 - suffix.length);
  const truncatedRes = generateEtsyListing({ artworkTitle: over135Base, niche: 'abstract' });
  assert.equal(truncatedRes.titleCharCount, 135);
  assert.equal(truncatedRes.title.length, 135);
  assert.equal(truncatedRes.title.endsWith('...'), true);

  // Price clamping and fallback
  const clampedPrice = generateEtsyListing({ retailPriceUsd: 0.25 });
  assert.deepEqual(clampedPrice.economics, {
    retailPriceUsd: 0.5,
    totalPlatformFeesUsd: 0.5,
    netProfitPerSaleUsd: 0,
    profitMarginPercentage: 0,
  });

  const fallbackPrice = generateEtsyListing({ retailPriceUsd: Number.NaN });
  assert.equal(fallbackPrice.economics.retailPriceUsd, 11.99);

  const customPrice = generateEtsyListing({ retailPriceUsd: '24.999' });
  assert.equal(customPrice.economics.retailPriceUsd, 25);
  assert.ok(customPrice.economics.netProfitPerSaleUsd > 20);
  assert.ok(customPrice.economics.profitMarginPercentage > 80);
});

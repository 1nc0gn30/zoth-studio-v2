import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  GELATO_CONNECTOR_VERSION,
  CURRENCIES,
  DEFAULT_FX_TO_USD,
  LOCAL_HUBS,
  GELATO_PRODUCTS,
  MCP_TOOLS,
  normalizeCountryCode,
  getHubByCountry,
  getProductById,
  convertCurrency,
  validatePublicHttpsUrl,
  calculateRoutingAndEconomics,
  auditArtworkSpec,
  buildOrderV4Payload,
} from '../src/utils/gelatoConnectorEngine.js';

describe('catalog constants & metadata exports', () => {
  it('exports the expected semantic version string', () => {
    assert.equal(GELATO_CONNECTOR_VERSION, '2.6.0');
    assert.match(GELATO_CONNECTOR_VERSION, /^\d+\.\d+\.\d+$/);
  });

  it('defines 6 currencies and matching DEFAULT_FX_TO_USD rates', () => {
    assert.equal(CURRENCIES.length, 6);
    const expectedCodes = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY'];
    assert.deepEqual(
      CURRENCIES.map((c) => c.code),
      expectedCodes,
    );
    assert.deepEqual(Object.keys(DEFAULT_FX_TO_USD), expectedCodes);

    for (const c of CURRENCIES) {
      assert.equal(typeof c.symbol, 'string');
      assert.ok(c.symbol.length > 0);
      assert.equal(typeof c.label, 'string');
      assert.ok(c.label.includes(c.code));
      assert.ok(Number.isFinite(c.defaultFxToUsd) && c.defaultFxToUsd > 0);
      assert.equal(DEFAULT_FX_TO_USD[c.code], c.defaultFxToUsd);
    }
    assert.equal(DEFAULT_FX_TO_USD.USD, 1.0);
    assert.equal(DEFAULT_FX_TO_USD.JPY, 1 / 150);
  });

  it('defines 10 unique local hubs with valid shipping, transit, distance, and tax metadata', () => {
    assert.equal(LOCAL_HUBS.length, 10);
    const codes = new Set(LOCAL_HUBS.map((h) => h.code));
    assert.equal(codes.size, 10);

    for (const hub of LOCAL_HUBS) {
      assert.ok(hub.code.length === 2);
      assert.ok(hub.iso2.length === 2);
      assert.ok(hub.currency in DEFAULT_FX_TO_USD, `Missing FX rate for ${hub.currency}`);
      assert.ok(hub.localShipNative > 0);
      assert.ok(hub.expressShipNative > hub.localShipNative);
      assert.equal(hub.localDays.length, 2);
      assert.equal(hub.usCrossBorderDays.length, 2);
      assert.ok(hub.localDays[0] > 0 && hub.localDays[0] <= hub.localDays[1]);
      assert.ok(hub.usCrossBorderDays[0] >= hub.localDays[0]);
      assert.ok(hub.localKm > 0 && hub.localKm < hub.usKm);
      assert.ok(hub.dutyPct >= 0 && hub.brokerageUsd >= 0 && hub.vatPct >= 0);
      assert.ok(hub.hub.length > 0 && hub.carrier.length > 0);
      assert.ok(hub.sampleCity.length > 0 && hub.samplePostCode.length > 0);
    }

    const ukHub = LOCAL_HUBS.find((h) => h.code === 'UK');
    assert.ok(ukHub);
    assert.equal(ukHub.iso2, 'GB');
  });

  it('defines 7 curated products with real Gelato v4 UIDs and valid print specs', () => {
    assert.equal(GELATO_PRODUCTS.length, 7);
    const ids = new Set(GELATO_PRODUCTS.map((p) => p.id));
    const uids = new Set(GELATO_PRODUCTS.map((p) => p.productUid));
    assert.equal(ids.size, 7);
    assert.equal(uids.size, 7);

    for (const p of GELATO_PRODUCTS) {
      assert.ok(p.productUid.length > 10);
      assert.ok(!p.productUid.startsWith('gelato_'), `Placeholder UID found: ${p.productUid}`);
      assert.ok(p.baseCostUsd > 0 && p.baseCostEur > 0 && p.baseCostGbp > 0);
      assert.ok(p.defaultRetailUsd > p.baseCostUsd);
      assert.ok(p.weightKg > 0);
      assert.ok(Number.isInteger(p.printWidthPx) && p.printWidthPx > 0);
      assert.ok(Number.isInteger(p.printHeightPx) && p.printHeightPx > 0);
      assert.equal(p.recommendedDpi, 300);
      assert.ok(p.bleedMm >= 0);
      assert.ok(Array.isArray(p.localCountries) && p.localCountries.length > 0);
    }
  });

  it('defines 6 MCP tool definitions with valid JSON exampleArgs', () => {
    assert.equal(MCP_TOOLS.length, 6);
    const names = new Set(MCP_TOOLS.map((t) => t.name));
    assert.equal(names.size, 6);

    for (const tool of MCP_TOOLS) {
      assert.match(tool.name, /^gelato_[a-z_]+$/);
      assert.ok(tool.summary.length > 20);
      assert.doesNotThrow(() => JSON.parse(tool.exampleArgs));
    }
  });
});

describe('normalizeCountryCode, getHubByCountry, and getProductById', () => {
  it('normalizes country codes, maps GB to UK, and defaults empty values to US', () => {
    assert.equal(normalizeCountryCode('GB'), 'UK');
    assert.equal(normalizeCountryCode('gb'), 'UK');
    assert.equal(normalizeCountryCode('  gb  '), 'UK');
    assert.equal(normalizeCountryCode('de'), 'DE');
    assert.equal(normalizeCountryCode(' jp '), 'JP');
    assert.equal(normalizeCountryCode(''), 'US');
    assert.equal(normalizeCountryCode(null), 'US');
    assert.equal(normalizeCountryCode(undefined), 'US');
    assert.equal(normalizeCountryCode('BR'), 'BR');
  });

  it('resolves hubs by normalized country code and falls back to US hub for unknown codes', () => {
    assert.equal(getHubByCountry('DE').code, 'DE');
    assert.equal(getHubByCountry('gb').code, 'UK');
    assert.equal(getHubByCountry('GB').iso2, 'GB');
    assert.equal(getHubByCountry('  nl ').code, 'NL');
    assert.equal(getHubByCountry('JP').currency, 'JPY');
    assert.equal(getHubByCountry('ZZ').code, 'US');
    assert.equal(getHubByCountry('').code, 'US');
    assert.equal(getHubByCountry(undefined).code, 'US');
  });

  it('resolves products by ID and falls back to the first catalog product when unknown', () => {
    for (const product of GELATO_PRODUCTS) {
      assert.equal(getProductById(product.id), product);
    }
    assert.equal(getProductById('nonexistent_sku'), GELATO_PRODUCTS[0]);
    assert.equal(getProductById(''), GELATO_PRODUCTS[0]);
    assert.equal(getProductById(undefined), GELATO_PRODUCTS[0]);
  });
});

describe('convertCurrency', () => {
  it('returns rounded amount unchanged when source and destination currencies match', () => {
    assert.equal(convertCurrency(19.996, 'USD', 'USD'), 20);
    assert.equal(convertCurrency(12.344, 'eur', ' EUR '), 12.34);
    assert.equal(convertCurrency('42.556', '', null), 42.56);
    assert.equal(convertCurrency(0, 'JPY', 'JPY'), 0);
    assert.equal(convertCurrency(-7.891, 'GBP', 'GBP'), -7.89);
    // Same-currency short-circuit works even for non-default codes
    assert.equal(convertCurrency(10.129, 'CHF', 'chf'), 10.13);
  });

  it('converts across supported currencies using DEFAULT_FX_TO_USD with 2-decimal precision', () => {
    assert.equal(convertCurrency(100, 'EUR', 'USD'), 108);
    assert.equal(convertCurrency(108, 'USD', 'EUR'), 100);
    assert.equal(convertCurrency(650, 'JPY', 'USD'), 4.33);
    assert.equal(convertCurrency(10, 'USD', 'JPY'), 1500);
    assert.equal(convertCurrency(100, 'GBP', 'EUR'), Number(((100 * 1.27) / 1.08).toFixed(2)));
    assert.equal(convertCurrency(50, 'cad', 'aud'), Number(((50 * 0.73) / 0.65).toFixed(2)));
  });

  it('supports custom fxMap overrides and falls back to DEFAULT_FX_TO_USD for omitted keys', () => {
    const customFx = { EUR: 1.2, CHF: 1.1 };
    assert.equal(convertCurrency(100, 'EUR', 'USD', customFx), 120);
    assert.equal(convertCurrency(100, 'CHF', 'USD', customFx), 110);
    // GBP not in customFx -> falls back to DEFAULT_FX_TO_USD.GBP (1.27)
    assert.equal(convertCurrency(100, 'GBP', 'EUR', customFx), Number(((100 * 1.27) / 1.2).toFixed(2)));
  });

  it('throws on unsupported currencies or zero exchange rates', () => {
    assert.throws(() => convertCurrency(10, 'XYZ', 'USD'), /Unsupported currency conversion: XYZ -> USD/);
    assert.throws(() => convertCurrency(10, 'USD', 'BTC'), /Unsupported currency conversion: USD -> BTC/);
    assert.throws(
      () => convertCurrency(10, 'EUR', 'USD', { EUR: 0, USD: 1 }),
      /Unsupported currency conversion: EUR -> USD/,
    );
  });
});

describe('validatePublicHttpsUrl', () => {
  it('accepts valid public https:// URLs and trims surrounding whitespace', () => {
    const cases = [
      ['https://example.com/art.png', 'https://example.com/art.png'],
      ['  https://cdn.assets.example.org/prints/piece-1.webp?v=2#top  ', 'https://cdn.assets.example.org/prints/piece-1.webp?v=2#top'],
      ['https://images.example.co.uk:8443/render.jpg', 'https://images.example.co.uk:8443/render.jpg'],
      ['https://example.com./trailing-dot.png', 'https://example.com./trailing-dot.png'],
      // Non-RFC1918 172.x boundary IPs outside 172.16.0.0/12
      ['https://172.15.0.1/public.png', 'https://172.15.0.1/public.png'],
      ['https://172.32.0.1/public.png', 'https://172.32.0.1/public.png'],
    ];

    for (const [input, expectedUrl] of cases) {
      const res = validatePublicHttpsUrl(input);
      assert.deepEqual(res, { valid: true, url: expectedUrl, error: '' });
    }
  });

  it('rejects empty, missing, and syntactically invalid URLs', () => {
    for (const empty of ['', '   ', null, undefined]) {
      const res = validatePublicHttpsUrl(empty);
      assert.equal(res.valid, false);
      assert.match(res.error, /required/i);
    }

    for (const malformed of ['not-a-url', 'https://', '://missing-scheme.com']) {
      const res = validatePublicHttpsUrl(malformed);
      assert.equal(res.valid, false);
      assert.match(res.error, /Invalid URL syntax/);
    }
  });

  it('rejects non-https schemes (http, file, ftp, data, javascript)', () => {
    for (const badScheme of [
      'http://example.com/art.png',
      'file:///etc/passwd',
      'ftp://files.example.com/art.png',
      'data:image/png;base64,AAAA',
      'javascript:alert(1)',
    ]) {
      const res = validatePublicHttpsUrl(badScheme);
      assert.equal(res.valid, false);
      assert.match(res.error, /Only public https:\/\/ URLs are allowed/);
    }
  });

  it('blocks localhost, cloud metadata endpoints, internal suffixes, private/loopback IPs, and bare hostnames', () => {
    const blockedHostCases = [
      'https://localhost/art.png',
      'https://LOCALHOST:3000/art.png',
      'https://localhost./art.png',
      'https://localhost.localdomain/art.png',
      'https://metadata.google.internal/computeMetadata/v1/',
      'https://metadata/latest',
      'https://app.localhost/art.png',
      'https://printer.local/art.png',
      'https://service.internal/art.png',
      'https://host.invalid/art.png',
      'https://router.home.arpa/art.png',
    ];
    for (const url of blockedHostCases) {
      const res = validatePublicHttpsUrl(url);
      assert.equal(res.valid, false, `Expected blocked host for ${url}`);
      assert.match(res.error, /Blocked local\/internal host/);
    }

    const blockedIpCases = [
      'https://127.0.0.1/art.png',
      'https://127.42.0.1/art.png',
      'https://10.0.0.5/art.png',
      'https://192.168.1.25/art.png',
      'https://169.254.169.254/latest/meta-data/',
      'https://172.16.0.1/art.png',
      'https://172.24.10.2/art.png',
      'https://172.31.255.255/art.png',
      'https://0.0.0.0/art.png',
      'https://[::1]/art.png',
      'https://[fe80::1]/art.png',
    ];
    for (const url of blockedIpCases) {
      const res = validatePublicHttpsUrl(url);
      assert.equal(res.valid, false, `Expected blocked IP for ${url}`);
      assert.match(res.error, /Blocked private\/loopback\/IMDS IP/);
    }

    const bareHost = validatePublicHttpsUrl('https://intranet/art.png');
    assert.equal(bareHost.valid, false);
    assert.match(bareHost.error, /fully-qualified public domain/);
  });
});

describe('calculateRoutingAndEconomics', () => {
  it('computes exact local hub routing, tariff/carbon savings, and VAT-included EUR economics', () => {
    const res = calculateRoutingAndEconomics({
      productId: 'acrylic_print_16x24',
      countryCode: 'DE',
      quantity: 1,
      currencyCode: 'EUR',
      retailLocal: 68,
      buyerShipLocal: 0,
      vatIncluded: true,
      vatPct: 19,
      channelFeePct: 2.9,
    });

    assert.equal(res.product.id, 'acrylic_print_16x24');
    assert.equal(res.country.code, 'DE');
    assert.equal(res.isLocal, true);
    assert.equal(res.qty, 1);
    assert.equal(res.fxToUsd, 1.08);

    // Routing checks
    assert.equal(res.routing.prodUsd, 29.5);
    assert.equal(res.routing.localShipNative, 4.2);
    assert.equal(res.routing.localShipCurrency, 'EUR');
    assert.equal(res.routing.localShipUsd, 4.54); // 4.2 * 1.08 = 4.536 -> 4.54
    assert.equal(res.routing.crossShipUsd, 16.5);
    assert.equal(res.routing.freightSavingsUsd, 11.96);

    // Duty & brokerage savings
    // declaredValUsd = 68 * 1.08 * 1 = 73.44; avoidedDutyUsd = 73.44 * 0.08 = 5.8752 -> 5.88
    assert.equal(res.routing.avoidedDutyUsd, 5.88);
    assert.equal(res.routing.avoidedBrokerageUsd, 11.5);
    assert.equal(res.routing.totalTariffSavingsUsd, 17.38);
    assert.equal(res.routing.totalLandedSavingsUsd, 29.34);

    // Transit & carbon
    assert.equal(res.routing.daysSaved, 10); // avg(10,16)=13 - avg(2,4)=3
    assert.equal(res.routing.kmSaved, 6970); // 7250 - 280
    assert.equal(res.routing.localCo2Kg, 0.19); // (1.85/1000)*280*0.09 + 0.14 = 0.18662 -> 0.19
    assert.equal(res.routing.crossCo2Kg, 7.32); // (1.85/1000)*7250*0.52 + 0.35 = 7.3245 -> 7.32
    assert.equal(res.routing.co2SavedKg, 7.13);
    assert.equal(res.routing.co2ReductionPct, 97.4);

    // Comparison table
    assert.equal(res.routing.comparisonRows.length, 2);
    assert.equal(res.routing.comparisonRows[0].id, 'gelato-local');
    assert.equal(res.routing.comparisonRows[0].route, 'Gelato Local (DE)');
    assert.equal(res.routing.comparisonRows[0].transit, '2–4d');
    assert.equal(res.routing.comparisonRows[0].customs, '$0.00 (Domestic)');
    assert.equal(res.routing.comparisonRows[0].status, 'PASS');
    assert.equal(res.routing.comparisonRows[1].id, 'us-cross-border');
    assert.equal(res.routing.comparisonRows[1].status, 'FAIL');

    // Economics checks (EUR uses product.baseCostEur = 27.2)
    assert.equal(res.economics.grossLocal, 68);
    assert.equal(res.economics.grossUsd, 73.44);
    assert.equal(res.economics.vatLocal, 10.86); // 68 - 68/1.19 = 10.8571 -> 10.86
    assert.equal(res.economics.vatUsd, 11.73);
    assert.equal(res.economics.netRevExVatLocal, 57.14);
    assert.equal(res.economics.prodLocal, 27.2);
    assert.equal(res.economics.shipLocal, 4.2);
    assert.equal(res.economics.totalCogsLocal, 31.4);
    assert.equal(res.economics.totalCogsUsd, 33.91);
    // fixedFeeLocal = convertCurrency(0.3, 'USD', 'EUR') = 0.28; channelFee = 68*0.029 + 0.28 = 2.252 -> 2.25
    assert.equal(res.economics.channelFeeLocal, 2.25);
    assert.equal(res.economics.netProfitLocal, 23.49); // 57.14 - 2.25 - 31.4
    assert.equal(res.economics.netProfitUsd, 25.37);
    assert.equal(res.economics.netMarginPct, 41.1);
    // keepFactor = 1/1.19 - 0.029 = 0.81133613...; breakEven = (31.4 + 0.28)/keepFactor = 39.05
    assert.equal(res.economics.breakEvenLocal, 39.05);
  });

  it('handles non-local regional fallback routing with zero avoided tariffs, days, km, and CO2', () => {
    // enamel_campfire_mug localCountries = ['US', 'DE', 'UK', 'PL'] -> JP is NOT local
    const res = calculateRoutingAndEconomics({
      productId: 'enamel_campfire_mug',
      countryCode: 'JP',
      quantity: 2,
      currencyCode: 'USD',
      retailLocal: 24,
      buyerShipLocal: 5,
      vatIncluded: false,
      vatPct: 10,
      channelFeePct: 2.9,
    });

    assert.equal(res.isLocal, false);
    assert.equal(res.qty, 2);
    assert.equal(res.routing.localShipCurrency, 'USD');
    assert.equal(res.routing.localShipUsd, 16.3); // 11.8 + 4.5 * 1
    assert.equal(res.routing.crossShipUsd, 21.5); // 16.5 + 5.0 * 1
    assert.equal(res.routing.freightSavingsUsd, 5.2);
    assert.equal(res.routing.avoidedDutyUsd, 0);
    assert.equal(res.routing.avoidedBrokerageUsd, 0);
    assert.equal(res.routing.totalTariffSavingsUsd, 0);
    assert.equal(res.routing.totalLandedSavingsUsd, 5.2);
    assert.equal(res.routing.daysSaved, 0);
    assert.equal(res.routing.co2SavedKg, 0);
    assert.equal(res.routing.co2ReductionPct, 0);
    assert.equal(res.routing.kmSaved, 0);

    assert.equal(res.routing.comparisonRows[0].route, 'Gelato Regional (JP)');
    assert.equal(res.routing.comparisonRows[0].transit, '7–14d');
    assert.equal(res.routing.comparisonRows[0].status, 'WARN');
    assert.equal(res.economics.grossLocal, 53); // 24 * 2 + 5
    assert.equal(res.economics.vatLocal, 0);
    assert.equal(res.economics.prodLocal, 14.8); // 7.4 * 2
    assert.equal(res.economics.shipLocal, 16.3);
  });

  it('scales local shipping, cross-border shipping, and costs across multiple quantities and currencies', () => {
    // GBP uses baseCostGbp directly; UK normalized from GB
    const gbpRes = calculateRoutingAndEconomics({
      productId: 'ceramic_mug_15oz',
      countryCode: 'GB',
      quantity: 3,
      currencyCode: 'GBP',
      retailLocal: 20,
      vatIncluded: false,
      vatPct: 20,
      channelFeePct: 5,
    });
    assert.equal(gbpRes.country.code, 'UK');
    assert.equal(gbpRes.isLocal, true);
    assert.equal(gbpRes.economics.prodLocal, Number((4.6 * 3).toFixed(2)));
    // localShipNative = 3.9 + 3.9 * 0.4 * 2 = 7.02
    assert.equal(gbpRes.routing.localShipNative, 7.02);
    assert.equal(gbpRes.economics.shipLocal, 7.02);
    assert.equal(gbpRes.routing.crossShipUsd, 26.5); // 16.5 + 5 * 2

    // CAD converts prodUsd via FX map
    const cadRes = calculateRoutingAndEconomics({
      productId: 'ceramic_mug_15oz',
      countryCode: 'CA',
      quantity: 2,
      currencyCode: 'CAD',
      retailLocal: 30,
      vatIncluded: false,
      vatPct: 0,
      channelFeePct: 2.9,
    });
    assert.equal(cadRes.economics.prodLocal, convertCurrency(5.95 * 2, 'USD', 'CAD'));
    assert.equal(cadRes.routing.localShipNative, Number((6.8 + 6.8 * 0.4).toFixed(2)));
    assert.equal(cadRes.economics.shipLocal, cadRes.routing.localShipNative);

    // JPY local hub converted cleanly into USD
    const jpUsdRes = calculateRoutingAndEconomics({
      productId: 'wooden_framed_canvas_16x24',
      countryCode: 'JP',
      quantity: 1,
      currencyCode: 'USD',
      retailLocal: 68,
      vatIncluded: false,
      vatPct: 0,
      channelFeePct: 2.9,
    });
    assert.equal(jpUsdRes.isLocal, true);
    assert.equal(jpUsdRes.routing.localShipUsd, 4.33);
    assert.equal(jpUsdRes.economics.prodLocal, 24.2);
    assert.equal(jpUsdRes.economics.shipLocal, 4.33);
    assert.ok(jpUsdRes.economics.netProfitUsd > 35);
  });

  it('marks US cross-border comparison row WARN instead of FAIL and handles zero/extreme inputs safely', () => {
    const usRes = calculateRoutingAndEconomics({
      productId: 'acrylic_print_16x24',
      countryCode: 'US',
      quantity: -4,
      currencyCode: 'USD',
      retailLocal: -50,
      buyerShipLocal: -10,
      vatIncluded: true,
      vatPct: -5,
      channelFeePct: 120,
    });

    assert.equal(usRes.qty, 1);
    assert.equal(usRes.routing.comparisonRows[0].status, 'PASS');
    assert.equal(usRes.routing.comparisonRows[1].status, 'WARN');
    assert.equal(usRes.economics.grossLocal, 0);
    assert.equal(usRes.economics.vatLocal, 0);
    assert.equal(usRes.economics.netRevExVatLocal, 0);
    assert.equal(usRes.economics.netMarginPct, 0);
    // keepFactor = 1 - 1.2 = -0.2 <= 0 -> breakEvenLocal = 0
    assert.equal(usRes.economics.breakEvenLocal, 0);
  });

  it('respects custom fxRates and clamps tiny FX rates to 0.001', () => {
    const res = calculateRoutingAndEconomics({
      productId: 'hardcover_photo_journal',
      countryCode: 'AU',
      quantity: 1,
      currencyCode: 'AUD',
      fxRates: { ...DEFAULT_FX_TO_USD, AUD: 0.0001 },
      retailLocal: 40,
      vatIncluded: false,
      vatPct: 0,
      channelFeePct: 0,
    });
    assert.equal(res.fxToUsd, 0.001);
  });
});

describe('auditArtworkSpec', () => {
  it('grades EXCELLENT, ACCEPTABLE, WARNING, and CRITICAL_LOW_RES across exact DPI boundaries', () => {
    // acrylic_print_16x24: 4800 x 7200 @ 300 DPI => 16px per DPI on width, 24px per DPI on height
    const excellent = auditArtworkSpec('acrylic_print_16x24', 4800, 7200);
    assert.equal(excellent.productId, 'acrylic_print_16x24');
    assert.equal(excellent.effectiveDpi, 300);
    assert.equal(excellent.grade, 'EXCELLENT');
    assert.equal(excellent.isPrintReady, true);
    assert.equal(excellent.bleedMm, 3.0);
    assert.equal(excellent.bleedCompliance, true);
    assert.match(excellent.bleedNote, /3mm perimeter bleed zone/);
    assert.equal(excellent.feedback.length, 2);

    // Exact 200 DPI boundary: 3200 x 4800 -> ACCEPTABLE & print-ready
    const acceptable = auditArtworkSpec('acrylic_print_16x24', 3200, 4800);
    assert.equal(acceptable.effectiveDpi, 200);
    assert.equal(acceptable.grade, 'ACCEPTABLE');
    assert.equal(acceptable.isPrintReady, true);
    assert.equal(acceptable.bleedCompliance, true);

    // Exact 150 DPI boundary: 2400 x 3600 -> WARNING & not print-ready, fails bleed compliance when bleedMm > 0
    const warning = auditArtworkSpec('acrylic_print_16x24', 2400, 3600);
    assert.equal(warning.effectiveDpi, 150);
    assert.equal(warning.grade, 'WARNING');
    assert.equal(warning.isPrintReady, false);
    assert.equal(warning.bleedCompliance, false);

    // Below 150 DPI (149 DPI): 2384 x 3576 -> CRITICAL_LOW_RES
    const critical = auditArtworkSpec('acrylic_print_16x24', 2384, 3576);
    assert.equal(critical.effectiveDpi, 149);
    assert.equal(critical.grade, 'CRITICAL_LOW_RES');
    assert.equal(critical.isPrintReady, false);
    assert.equal(critical.bleedCompliance, false);
  });

  it('uses the limiting axis for effective DPI and flags aspect ratio discrepancies > 0.15', () => {
    // acrylic targetAspect = 4800 / 7200 = 0.6667
    // 7200 x 3600 -> scale = min(1.5, 0.5) = 0.5 -> 150 DPI, artAspect = 2.0 (discrepancy > 0.15)
    const mismatched = auditArtworkSpec('acrylic_print_16x24', 7200, 3600);
    assert.equal(mismatched.effectiveDpi, 150);
    assert.equal(mismatched.grade, 'WARNING');
    assert.ok(mismatched.feedback.some((line) => /Aspect ratio discrepancy/.test(line)));

    // Within 0.15 aspect tolerance: 5400 / 7200 = 0.75 (diff 0.0833 <= 0.15)
    const withinTolerance = auditArtworkSpec('acrylic_print_16x24', 5400, 7200);
    assert.equal(withinTolerance.effectiveDpi, 300);
    assert.ok(!withinTolerance.feedback.some((line) => /Aspect ratio discrepancy/.test(line)));
  });

  it('marks 0mm DTG apparel bleed compliant even when DPI is critically low', () => {
    const lowDpiTee = auditArtworkSpec('stanley_stella_organic_tee', 1000, 1200);
    assert.equal(lowDpiTee.effectiveDpi, 75);
    assert.equal(lowDpiTee.grade, 'CRITICAL_LOW_RES');
    assert.equal(lowDpiTee.isPrintReady, false);
    assert.equal(lowDpiTee.bleedMm, 0);
    assert.equal(lowDpiTee.bleedCompliance, true);
    assert.equal(lowDpiTee.bleedNote, 'No bleed required for DTG apparel');
  });

  it('accepts numeric string integers, falls back for unknown products, and throws on invalid dimensions', () => {
    const fromStrings = auditArtworkSpec('unknown_product', '4800', '7200');
    assert.equal(fromStrings.productId, GELATO_PRODUCTS[0].id);
    assert.equal(fromStrings.effectiveDpi, 300);

    const invalidPairs = [
      [0, 7200],
      [4800, 0],
      [-4800, 7200],
      [4800, -1],
      [4800.5, 7200],
      [4800, 7200.25],
      [NaN, 7200],
      [Infinity, 7200],
      ['abc', 7200],
      [null, 7200],
      [undefined, undefined],
    ];
    for (const [w, h] of invalidPairs) {
      assert.throws(() => auditArtworkSpec('acrylic_print_16x24', w, h), /positive integers/);
    }
  });
});

describe('buildOrderV4Payload', () => {
  it('builds a safe draft Order API v4 payload with default fallbacks', () => {
    const { urlValidation, payload } = buildOrderV4Payload({});

    assert.equal(urlValidation.valid, true);
    assert.equal(payload.orderType, 'draft');
    assert.equal(payload.orderReferenceId, 'ZOTH-ORD-2026-8116');
    assert.equal(payload.customerReferenceId, 'CUST-EU-0491');
    assert.equal(payload.currency, 'USD');
    assert.equal(payload.shipmentMethodUid, 'standard');
    assert.equal(payload.items.length, 1);
    assert.equal(payload.items[0].itemReferenceId, 'ITEM-ACRYLIC_PRINT_16X24-01');
    assert.equal(payload.items[0].productUid, GELATO_PRODUCTS[0].productUid);
    assert.equal(payload.items[0].quantity, 1);
    assert.equal(payload.items[0].files[0].type, 'default');
    assert.equal(payload.items[0].files[0].url, 'https://assets.example.com/prints/botanical-arch-300dpi.png');
    assert.deepEqual(payload.shippingAddress, {
      firstName: 'Clara',
      lastName: 'Lindqvist',
      addressLine1: 'Torstrasse 114',
      city: 'Austin',
      postCode: '78701',
      country: 'US',
      email: 'orders@example.com',
    });
    assert.deepEqual(payload.metadata, {
      artworkTitle: 'Botanical Archival Print',
      resolvedLocalHub: 'Domestic United States Print Facility',
      estimatedTransitDays: '2-4',
      carbonReductionPct: 67,
    });
  });

  it('supports live order mode, GB->UK hub resolution with iso2 GB, and custom fields', () => {
    const { urlValidation, payload } = buildOrderV4Payload({
      productId: 'wooden_framed_canvas_16x24',
      countryCode: 'GB',
      currencyCode: 'gbp',
      quantity: 4,
      orderType: 'order',
      orderRefId: '  ORD-UK-9001  ',
      customerRefId: '  CUST-UK-77  ',
      artworkUrl: '  https://cdn.gallery.example.com/canvas-300dpi.png  ',
      artworkTitle: '  Thames Nocturne  ',
      recipientName: '  Jean Luc Picard  ',
      addressLine1: '  221B Baker St  ',
      city: '  Manchester  ',
      postCode: '  M1 1AE  ',
      recipientEmail: '  captain@example.com  ',
      co2ReductionPct: 91.46,
    });

    assert.equal(urlValidation.valid, true);
    assert.equal(payload.orderType, 'order');
    assert.equal(payload.orderReferenceId, 'ORD-UK-9001');
    assert.equal(payload.customerReferenceId, 'CUST-UK-77');
    assert.equal(payload.currency, 'GBP');
    assert.equal(payload.items[0].itemReferenceId, 'ITEM-WOODEN_FRAMED_CANVAS_16X24-01');
    assert.equal(payload.items[0].title, 'Thames Nocturne');
    assert.equal(payload.items[0].quantity, 4);
    assert.equal(payload.items[0].files[0].url, 'https://cdn.gallery.example.com/canvas-300dpi.png');
    assert.deepEqual(payload.shippingAddress, {
      firstName: 'Jean',
      lastName: 'Luc Picard',
      addressLine1: '221B Baker St',
      city: 'Manchester',
      postCode: 'M1 1AE',
      country: 'GB',
      email: 'captain@example.com',
    });
    assert.equal(payload.metadata.resolvedLocalHub, 'Domestic United Kingdom Print Facility');
    assert.equal(payload.metadata.estimatedTransitDays, '2-3');
    assert.equal(payload.metadata.carbonReductionPct, 91.5);
  });

  it('sanitizes invalid artwork URLs to placeholder, coerces non-"order" types to draft, and handles name/field edge cases', () => {
    const { urlValidation, payload } = buildOrderV4Payload({
      productId: 'ceramic_mug_15oz',
      countryCode: 'JP',
      quantity: 0,
      orderType: 'live',
      orderRefId: '',
      customerRefId: '',
      artworkUrl: 'https://169.254.169.254/latest/meta-data/',
      artworkTitle: '',
      recipientName: 'Madonna',
      addressLine1: '',
      recipientEmail: '',
    });

    assert.equal(urlValidation.valid, false);
    assert.match(urlValidation.error, /Blocked private\/loopback\/IMDS IP/);
    assert.equal(payload.orderType, 'draft');
    assert.equal(payload.orderReferenceId, 'ZOTH-ORD-2026-8116');
    assert.equal(payload.customerReferenceId, 'CUST-001');
    assert.equal(payload.currency, 'JPY');
    assert.equal(payload.items[0].quantity, 1);
    assert.equal(payload.items[0].title, 'Large Ceramic Accent Mug 15oz');
    assert.equal(payload.items[0].files[0].url, 'https://assets.example.com/prints/placeholder-300dpi.png');
    assert.equal(payload.shippingAddress.firstName, 'Madonna');
    assert.equal(payload.shippingAddress.lastName, 'Operator');
    assert.equal(payload.shippingAddress.addressLine1, '123 Studio Way');
    assert.equal(payload.shippingAddress.city, 'Tokyo');
    assert.equal(payload.shippingAddress.postCode, '100-0001');
    assert.equal(payload.shippingAddress.country, 'JP');
    assert.equal(payload.shippingAddress.email, 'orders@example.com');

    // Whitespace-only recipient name falls back cleanly to Alex Operator
    const blankName = buildOrderV4Payload({ recipientName: '   ' });
    assert.equal(blankName.payload.shippingAddress.firstName, 'Alex');
    assert.equal(blankName.payload.shippingAddress.lastName, 'Operator');
  });
});

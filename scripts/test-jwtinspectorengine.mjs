import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  JWT_ENGINE_VERSION,
  WEAK_HMAC_SECRETS,
  base64UrlToBytes,
  bytesToBase64Url,
  base64UrlDecodeString,
  base64UrlEncodeString,
  base64UrlDecodeJson,
  base64UrlEncodeJson,
  calculateShannonEntropy,
  parseJwt,
  validateClaims,
  lintJwtSecurity,
  signHmacJwt,
  verifyHmacJwt,
  verifyAsymmetricJwt,
  generateEs256KeypairAndSign,
  generateRsaKeypairAndSign,
  computeJwkThumbprint,
  computeAccessTokenHash,
  normalizeDpopHtu,
  createEs256DpopProof,
  verifyEs256DpopProof,
  crackHmacWeakSecret,
  tamperJwt,
  analyzeTokenLifetime,
  hms,
  compact,
  statusLabel,
  csvSafeCell,
  buildAuditExports,
} from '../src/utils/jwtInspectorEngine.js';

const FIXED_NOW = 1765315800; // Deterministic Unix timestamp
const STRONG_SECRET = Array.from({ length: 24 }, (_, i) => ((i * 29 + 17) & 0xff).toString(16).padStart(2, '0')).join('');

describe('constants & metadata', () => {
  it('exports valid semver JWT_ENGINE_VERSION and non-empty WEAK_HMAC_SECRETS', () => {
    assert.match(JWT_ENGINE_VERSION, /^\d+\.\d+\.\d+$/);
    assert.ok(Array.isArray(WEAK_HMAC_SECRETS));
    assert.ok(WEAK_HMAC_SECRETS.length >= 20);
    assert.ok(WEAK_HMAC_SECRETS.includes('secret'));
    assert.ok(WEAK_HMAC_SECRETS.includes('password123'));
  });
});

describe('Base64URL byte/string/JSON codecs', () => {
  it('round-trips arbitrary bytes including + / = edge bytes without padding', () => {
    const raw = new Uint8Array([0x00, 0xfb, 0xff, 0xfe, 0x3e, 0x3f, 0x80, 0x7f]);
    const encoded = bytesToBase64Url(raw);
    assert.equal(encoded.includes('+'), false);
    assert.equal(encoded.includes('/'), false);
    assert.equal(encoded.includes('='), false);
    assert.deepEqual(base64UrlToBytes(encoded), raw);
  });

  it('accepts ArrayBuffer input in bytesToBase64Url and empty inputs in both directions', () => {
    const buf = new Uint8Array([1, 2, 3]).buffer;
    assert.deepEqual(base64UrlToBytes(bytesToBase64Url(buf)), new Uint8Array([1, 2, 3]));
    assert.equal(bytesToBase64Url(new Uint8Array(0)), '');
    assert.deepEqual(base64UrlToBytes(''), new Uint8Array(0));
    assert.deepEqual(base64UrlToBytes(null), new Uint8Array(0));
    assert.deepEqual(base64UrlToBytes('   '), new Uint8Array(0));
  });

  it('encodes and decodes UTF-8 strings and handles invalid base64url safely', () => {
    const sample = 'Hello 世界 🔐 — JWT/Base64URL+test';
    const b64 = base64UrlEncodeString(sample);
    assert.equal(base64UrlDecodeString(b64), sample);
    assert.equal(base64UrlEncodeString(12345), base64UrlEncodeString('12345'));
    assert.equal(base64UrlDecodeString('!!!not-valid-base64!!!'), null);
  });

  it('encodes and decodes JSON objects and returns null for malformed JSON or base64', () => {
    const obj = { alg: 'HS256', typ: 'JWT', nested: [1, true, null, 'ok'] };
    const encoded = base64UrlEncodeJson(obj);
    assert.deepEqual(base64UrlDecodeJson(encoded), obj);
    assert.equal(base64UrlDecodeJson(base64UrlEncodeString('{broken json')), null);
    assert.equal(base64UrlDecodeJson('***invalid***'), null);
  });
});

describe('calculateShannonEntropy', () => {
  it('computes exact Shannon entropy for known distributions', () => {
    assert.equal(calculateShannonEntropy(''), 0);
    assert.equal(calculateShannonEntropy(null), 0);
    assert.equal(calculateShannonEntropy('aaaaaaaaaa'), 0);
    assert.equal(calculateShannonEntropy('abababab'), 1);
    assert.equal(calculateShannonEntropy('abcd'), 2);
    assert.ok(calculateShannonEntropy('0123456789abcdef') === 4);
  });
});

describe('parseJwt', () => {
  it('parses valid 3-part and 2-part JWTs and trims whitespace', () => {
    const h = base64UrlEncodeJson({ alg: 'HS256', typ: 'JWT' });
    const p = base64UrlEncodeJson({ sub: 'user-42', exp: FIXED_NOW + 600 });
    const parsed = parseJwt(`  ${h}.${p}.sig123  `);
    assert.equal(parsed.isValidFormat, true);
    assert.equal(parsed.algorithm, 'HS256');
    assert.equal(parsed.signatureB64, 'sig123');
    assert.deepEqual(parsed.header, { alg: 'HS256', typ: 'JWT' });
    assert.deepEqual(parsed.payload, { sub: 'user-42', exp: FIXED_NOW + 600 });
    assert.equal(parsed.error, null);
    assert.ok(parsed.entropy > 0);

    const twoPart = parseJwt(`${h}.${p}`);
    assert.equal(twoPart.isValidFormat, true);
    assert.equal(twoPart.signatureB64, '');
  });

  it('defaults algorithm to UNKNOWN when header lacks alg', () => {
    const h = base64UrlEncodeJson({ typ: 'JWT' });
    const p = base64UrlEncodeJson({ sub: 'anon' });
    const parsed = parseJwt(`${h}.${p}.sig`);
    assert.equal(parsed.isValidFormat, true);
    assert.equal(parsed.algorithm, 'UNKNOWN');
  });

  it('rejects malformed segment counts and non-JSON segments', () => {
    for (const bad of ['', null, undefined, 'single-segment', 'a.b.c.d']) {
      const res = parseJwt(bad);
      assert.equal(res.isValidFormat, false);
      assert.equal(res.algorithm, 'UNKNOWN');
      assert.match(res.error, /Malformed JWT structure/);
    }

    const badJson = `${base64UrlEncodeString('not-json')}.${base64UrlEncodeJson({ sub: '1' })}.sig`;
    const res = parseJwt(badJson);
    assert.equal(res.isValidFormat, false);
    assert.match(res.error, /Failed to parse Base64URL JSON/);
  });
});

describe('validateClaims', () => {
  it('validates well-formed active claims including issuer and scalar/array audience', () => {
    const payload = {
      sub: 'u1',
      iss: 'https://auth.example.com',
      aud: ['api-a', 'api-b'],
      iat: FIXED_NOW - 60,
      nbf: FIXED_NOW - 30,
      exp: FIXED_NOW + 600,
    };
    const res = validateClaims(payload, {
      currentTime: FIXED_NOW,
      expectedIssuer: 'https://auth.example.com',
      expectedAudience: 'api-b',
    });
    assert.equal(res.valid, true);
    assert.equal(res.expired, false);
    assert.equal(res.timeToExpirySec, 600);
    assert.deepEqual(res.errors, []);
    assert.deepEqual(res.warnings, []);

    const scalarAud = validateClaims({ ...payload, aud: 'api-single' }, {
      currentTime: FIXED_NOW,
      expectedAudience: 'api-single',
    });
    assert.equal(scalarAud.valid, true);
  });

  it('detects invalid payload types, non-numeric timestamps, expiration, nbf, future iat, exp<iat, iss/aud mismatches', () => {
    const nullRes = validateClaims(null);
    assert.equal(nullRes.valid, false);
    assert.match(nullRes.errors[0], /not a JSON object/);

    const badTypes = validateClaims({ exp: 'soon', nbf: 'later' }, { currentTime: FIXED_NOW });
    assert.equal(badTypes.valid, false);
    assert.equal(badTypes.errors.length, 2);

    const expired = validateClaims({ exp: FIXED_NOW - 10 }, { currentTime: FIXED_NOW });
    assert.equal(expired.valid, false);
    assert.equal(expired.expired, true);
    assert.equal(expired.timeToExpirySec, -10);

    const rescuedByLeeway = validateClaims(
      { exp: FIXED_NOW - 10, nbf: FIXED_NOW + 10 },
      { currentTime: FIXED_NOW, leeway: 15 }
    );
    assert.equal(rescuedByLeeway.valid, true);
    assert.equal(rescuedByLeeway.expired, false);

    const futureNbf = validateClaims({ exp: FIXED_NOW + 500, nbf: FIXED_NOW + 120 }, { currentTime: FIXED_NOW });
    assert.equal(futureNbf.valid, false);
    assert.ok(futureNbf.errors.some((e) => e.includes('not valid before')));

    const futureIatAndChronology = validateClaims(
      { iat: FIXED_NOW + 600, exp: FIXED_NOW + 300 },
      { currentTime: FIXED_NOW }
    );
    assert.equal(futureIatAndChronology.valid, false);
    assert.ok(futureIatAndChronology.warnings.some((w) => w.includes('future')));
    assert.ok(futureIatAndChronology.errors.some((e) => e.includes('"exp" precedes "iat"')));

    const noExp = validateClaims({ sub: 'u1' }, { currentTime: FIXED_NOW });
    assert.equal(noExp.valid, true);
    assert.ok(noExp.warnings.some((w) => w.includes('Missing "exp"')));

    const mismatch = validateClaims(
      { iss: 'wrong', aud: 'other', exp: FIXED_NOW + 100 },
      { currentTime: FIXED_NOW, expectedIssuer: 'right', expectedAudience: 'expected-aud' }
    );
    assert.equal(mismatch.valid, false);
    assert.ok(mismatch.errors.some((e) => e.includes('Issuer mismatch')));
    assert.ok(mismatch.errors.some((e) => e.includes('Audience mismatch')));
  });
});

describe('signHmacJwt & verifyHmacJwt', () => {
  it('signs and verifies HS256, HS384, and HS512 deterministically', async () => {
    const payload = { sub: 'agent-1', iat: FIXED_NOW, exp: FIXED_NOW + 3600 };
    for (const alg of ['HS256', 'HS384', 'HS512']) {
      const t1 = await signHmacJwt({ typ: 'JWT' }, payload, STRONG_SECRET, alg);
      const t2 = await signHmacJwt({ typ: 'JWT' }, payload, STRONG_SECRET, alg);
      assert.equal(t1, t2);

      const ok = await verifyHmacJwt(t1, STRONG_SECRET);
      assert.equal(ok.valid, true);
      assert.equal(ok.algorithm, alg);

      const wrongSecret = await verifyHmacJwt(t1, 'wrong-secret');
      assert.equal(wrongSecret.valid, false);

      const parts = t1.split('.');
      const tamperedPayload = base64UrlEncodeJson({ ...payload, sub: 'admin' });
      const tamperedRes = await verifyHmacJwt(`${parts[0]}.${tamperedPayload}.${parts[2]}`, STRONG_SECRET);
      assert.equal(tamperedRes.valid, false);
    }
  });

  it('supports empty HMAC secret per RFC 2104 without throwing', async () => {
    const token = await signHmacJwt({}, { sub: 'empty-key' }, '', 'HS256');
    const ok = await verifyHmacJwt(token, '');
    assert.equal(ok.valid, true);
    const fail = await verifyHmacJwt(token, 'non-empty');
    assert.equal(fail.valid, false);
  });

  it('handles alg:none fail-closed by default and allows opt-in only when unsigned', async () => {
    const noneToken = await signHmacJwt({}, { sub: 'unsigned' }, '', 'none');
    assert.ok(noneToken.endsWith('.'));
    assert.equal(parseJwt(noneToken).header.alg, 'none');

    const defaultReject = await verifyHmacJwt(noneToken, '');
    assert.equal(defaultReject.valid, false);
    assert.match(defaultReject.reason, /CVE-2015-9235/);

    const optIn = await verifyHmacJwt(noneToken, '', { allowNone: true });
    assert.equal(optIn.valid, true);

    const noneWithSig = `${noneToken}forgedsig`;
    const optInBadSig = await verifyHmacJwt(noneWithSig, '', { allowNone: true });
    assert.equal(optInBadSig.valid, false);
  });

  it('rejects malformed tokens and non-HMAC algorithms', async () => {
    const malformed = await verifyHmacJwt('bad', STRONG_SECRET);
    assert.equal(malformed.valid, false);
    assert.equal(malformed.algorithm, 'UNKNOWN');

    const rsHeader = base64UrlEncodeJson({ alg: 'RS256', typ: 'JWT' });
    const payload = base64UrlEncodeJson({ sub: 'x' });
    const nonHmac = await verifyHmacJwt(`${rsHeader}.${payload}.sig`, STRONG_SECRET);
    assert.equal(nonHmac.valid, false);
    assert.match(nonHmac.reason, /not an HMAC algorithm/);
  });
});

describe('lintJwtSecurity', () => {
  it('scores a clean HS256 token with strong secret at 100 / Grade A / LOW risk', async () => {
    const token = await signHmacJwt(
      { typ: 'JWT', kid: 'key-2026-01' },
      { sub: 'opaque-user-id-99', iat: FIXED_NOW, exp: FIXED_NOW + 900 },
      STRONG_SECRET,
      'HS256'
    );
    const audit = lintJwtSecurity(token, { currentTime: FIXED_NOW, hmacSecret: STRONG_SECRET });
    assert.equal(audit.score, 100);
    assert.equal(audit.grade, 'A');
    assert.equal(audit.riskLevel, 'LOW');
    assert.deepEqual(audit.findings, []);
  });

  it('returns Grade F / SYNTAX-001 for malformed tokens', () => {
    const audit = lintJwtSecurity('not.a.valid.jwt.token');
    assert.equal(audit.score, 0);
    assert.equal(audit.grade, 'F');
    assert.equal(audit.riskLevel, 'CRITICAL');
    assert.equal(audit.findings[0].rule, 'SYNTAX-001');
  });

  it('detects all security vulnerability rules and clamps score at 0', async () => {
    // alg:none + kid traversal + jku + x5u + inline jwk + leaked secret + email + expired + future nbf
    const header = {
      alg: 'none',
      typ: 'JWT',
      kid: '../../../etc/passwd',
      jku: 'https://evil.invalid/jwks.json',
      x5u: 'https://evil.invalid/cert.pem',
      jwk: { kty: 'EC', crv: 'P-256', x: 'aa', y: 'bb' },
    };
    const payload = {
      sub: 'user',
      email: 'alice@example.com',
      api_key: 'sk-live-leaked',
      exp: FIXED_NOW - 60,
      nbf: FIXED_NOW + 60,
    };
    const token = `${base64UrlEncodeJson(header)}.${base64UrlEncodeJson(payload)}.`;
    const audit = lintJwtSecurity(token, { currentTime: FIXED_NOW });
    const rules = new Set(audit.findings.map((f) => f.rule));
    for (const expected of [
      'CVE-2015-9235',
      'CVE-2018-1000531',
      'CVE-2018-0114',
      'HEADER-X5U-001',
      'HEADER-JWK-001',
      'TIMING-EXP-001',
      'TIMING-NBF-001',
      'LEAK-CRED-001',
      'PII-EMAIL-001',
    ]) {
      assert.ok(rules.has(expected), `Expected finding rule ${expected}`);
    }
    assert.equal(audit.score, 0);
    assert.equal(audit.grade, 'F');
    assert.equal(audit.riskLevel, 'CRITICAL');
  });

  it('detects empty signature, weak HMAC secret, missing exp, and exempts dpop+jwt inline jwk', async () => {
    const emptySig = `${base64UrlEncodeJson({ alg: 'HS256', typ: 'JWT' })}.${base64UrlEncodeJson({ sub: 'u' })}.`;
    const audit1 = lintJwtSecurity(emptySig, { currentTime: FIXED_NOW, hmacSecret: 'secret' });
    const rules1 = new Set(audit1.findings.map((f) => f.rule));
    assert.ok(rules1.has('SIG-EMPTY-001'));
    assert.ok(rules1.has('WEAK-SECRET-001'));
    assert.ok(rules1.has('TIMING-EXP-002'));

    const dpopToken = await signHmacJwt(
      { typ: 'dpop+jwt', jwk: { kty: 'EC', crv: 'P-256', x: 'a', y: 'b' } },
      { sub: 'u', exp: FIXED_NOW + 300 },
      STRONG_SECRET,
      'HS256'
    );
    const audit2 = lintJwtSecurity(dpopToken, { currentTime: FIXED_NOW, hmacSecret: STRONG_SECRET });
    assert.equal(audit2.findings.some((f) => f.rule === 'HEADER-JWK-001'), false);
  });
});

describe('asymmetric JWTs (ES256 & RSA) & RFC 7638 thumbprints', () => {
  it('generates and verifies ES256 keypair JWT and rejects tampered payloads or wrong keys', async () => {
    const { token, publicJwk, thumbprint } = await generateEs256KeypairAndSign(
      { sub: 'ec-user', iat: FIXED_NOW, exp: FIXED_NOW + 300 },
      { kid: 'ec-key-1' }
    );
    const parsed = parseJwt(token);
    assert.equal(parsed.header.alg, 'ES256');
    assert.equal(parsed.header.kid, 'ec-key-1');
    assert.equal(publicJwk.kty, 'EC');
    assert.equal(publicJwk.crv, 'P-256');
    assert.equal(thumbprint, await computeJwkThumbprint(publicJwk));

    // Thumbprint must be invariant to non-canonical fields and key order
    const reordered = { use: 'enc', kid: 'ignored', y: publicJwk.y, x: publicJwk.x, kty: 'EC', crv: 'P-256' };
    assert.equal(await computeJwkThumbprint(reordered), thumbprint);

    const verified = await verifyAsymmetricJwt(token, publicJwk);
    assert.equal(verified.valid, true);
    assert.equal(verified.algorithm, 'ES256');

    const parts = token.split('.');
    const tampered = `${parts[0]}.${base64UrlEncodeJson({ sub: 'attacker' })}.${parts[2]}`;
    const tamperedRes = await verifyAsymmetricJwt(tampered, publicJwk);
    assert.equal(tamperedRes.valid, false);
  });

  it('generates and verifies RS256 and RS512 keypair JWTs and rejects invalid RSA algorithms', async () => {
    for (const alg of ['RS256', 'RS512']) {
      const { token, publicJwk, thumbprint, algorithm, modulusLength } = await generateRsaKeypairAndSign(
        { sub: 'rsa-user', exp: FIXED_NOW + 600 },
        { alg, headerExtra: { kid: `rsa-${alg}` } }
      );
      assert.equal(algorithm, alg);
      assert.equal(modulusLength, 2048);
      assert.equal(publicJwk.kty, 'RSA');
      assert.equal(thumbprint, await computeJwkThumbprint(publicJwk));

      const verified = await verifyAsymmetricJwt(token, publicJwk);
      assert.equal(verified.valid, true);
      assert.equal(verified.algorithm, alg);
    }

    await assert.rejects(
      () => generateRsaKeypairAndSign({ sub: 'x' }, { alg: 'HS256' }),
      /supports RS256\/RS384\/RS512/
    );
  });

  it('handles verifyAsymmetricJwt and computeJwkThumbprint error cases gracefully', async () => {
    const malformed = await verifyAsymmetricJwt('bad', { kty: 'EC' });
    assert.equal(malformed.valid, false);

    const dummyEs = `${base64UrlEncodeJson({ alg: 'ES256' })}.${base64UrlEncodeJson({ sub: '1' })}.AAAA`;
    assert.equal((await verifyAsymmetricJwt(dummyEs, null)).valid, false);
    assert.equal((await verifyAsymmetricJwt(dummyEs, { kty: 'oct', k: 'abc' })).valid, false);

    const unsupported = `${base64UrlEncodeJson({ alg: 'PS256' })}.${base64UrlEncodeJson({ sub: '1' })}.AAAA`;
    const unsupRes = await verifyAsymmetricJwt(unsupported, { kty: 'RSA', n: 'a', e: 'AQAB' });
    assert.equal(unsupRes.valid, false);
    assert.match(unsupRes.reason, /Unsupported asymmetric algorithm/);

    const badJwkRes = await verifyAsymmetricJwt(dummyEs, { kty: 'EC', crv: 'P-256', x: '!', y: '!' });
    assert.equal(badJwkRes.valid, false);
    assert.match(badJwkRes.reason, /Verification error/);

    await assert.rejects(() => computeJwkThumbprint(null), /Invalid JWK/);
    await assert.rejects(() => computeJwkThumbprint({ kty: 'oct', k: 'abc' }), /Unsupported JWK kty/);
  });
});

describe('DPoP (RFC 9449) helpers, creation & verification', () => {
  it('computes deterministic SHA-256 base64url access token hash', async () => {
    assert.equal(
      await computeAccessTokenHash(''),
      '47DEQpj8HBSa-_TImW-5JCeuQeRkm5NMpJWZG3hSuFU'
    );
    const h1 = await computeAccessTokenHash('access-token-xyz');
    const h2 = await computeAccessTokenHash('access-token-xyz');
    assert.equal(h1, h2);
    assert.equal(h1.length, 43);
  });

  it('normalizes DPoP htu URLs (scheme/host case, default ports, query/fragment stripping)', () => {
    assert.equal(
      normalizeDpopHtu('HTTPS://API.EXAMPLE.COM:443/v1/items?page=2#top'),
      'https://api.example.com/v1/items'
    );
    assert.equal(
      normalizeDpopHtu('http://Example.org:80/test?a=1'),
      'http://example.org/test'
    );
    assert.equal(
      normalizeDpopHtu('https://api.example.com:8443/secure'),
      'https://api.example.com:8443/secure'
    );
    assert.throws(() => normalizeDpopHtu('not-a-url'));
  });

  it('creates and verifies ES256 DPoP proofs and detects claim/binding mismatches', async () => {
    const accessToken = 'eyJhbGciOiJFUzI1NiJ9.payload.sig';
    const nonce = 'server-nonce-2026';
    const created = await createEs256DpopProof({
      method: 'post',
      url: 'https://API.Example.com:443/v1/orders?dryRun=1#frag',
      accessToken,
      nonce,
    });

    assert.equal(created.htm, 'POST');
    assert.equal(created.htu, 'https://api.example.com/v1/orders');
    assert.equal(created.ath, await computeAccessTokenHash(accessToken));

    const ok = await verifyEs256DpopProof({
      proofJwt: created.proofJwt,
      method: 'POST',
      url: 'https://api.example.com/v1/orders?other=2',
      accessToken,
      expectedNonce: nonce,
      boundJkt: created.jkt,
    });
    assert.equal(ok.valid, true);
    assert.equal(ok.signatureValid, true);
    assert.equal(ok.jkt, created.jkt);
    assert.deepEqual(ok.errors, []);

    const mismatches = await verifyEs256DpopProof({
      proofJwt: created.proofJwt,
      method: 'GET',
      url: 'https://api.example.com/v1/other',
      accessToken: 'different-token',
      expectedNonce: 'wrong-nonce',
      boundJkt: 'wrong-jkt',
    });
    assert.equal(mismatches.valid, false);
    assert.equal(mismatches.signatureValid, true);
    assert.equal(mismatches.errors.length, 5);

    const badFormat = await verifyEs256DpopProof({ proofJwt: 'broken' });
    assert.equal(badFormat.valid, false);
    assert.match(badFormat.errors[0], /Malformed DPoP/);

    const forgedHeaderJwt = `${base64UrlEncodeJson({
      typ: 'JWT',
      alg: 'HS256',
      jwk: { kty: 'oct', k: 'abc', d: 'leaked-priv' },
    })}.${base64UrlEncodeJson({ htm: 'POST', htu: 'https://api.example.com/v1/resource' })}.sig`;
    const forgedRes = await verifyEs256DpopProof({ proofJwt: forgedHeaderJwt });
    assert.equal(forgedRes.valid, false);
    assert.ok(forgedRes.errors.some((e) => e.includes('typ')));
    assert.ok(forgedRes.errors.some((e) => e.includes('Forbidden DPoP algorithm')));
    assert.ok(forgedRes.errors.some((e) => e.includes('kty != oct')));
    assert.ok(forgedRes.errors.some((e) => e.includes('"d" exposed')));
  });
});

describe('crackHmacWeakSecret & tamperJwt', () => {
  it('cracks weak built-in secrets and custom dictionary words, and fails cleanly on strong or non-HMAC tokens', async () => {
    const weakTok = await signHmacJwt({}, { sub: 'weak' }, 'secret', 'HS256');
    const cracked = await crackHmacWeakSecret(weakTok);
    assert.equal(cracked.found, true);
    assert.equal(cracked.secret, 'secret');
    assert.equal(cracked.attempts, 1);
    assert.equal(cracked.algorithm, 'HS256');

    const customTok = await signHmacJwt({}, { sub: 'custom' }, 'custom-corpus-word-99', 'HS384');
    const crackedCustom = await crackHmacWeakSecret(customTok, ['miss-1', 'custom-corpus-word-99', 'secret']);
    assert.equal(crackedCustom.found, true);
    assert.equal(crackedCustom.secret, 'custom-corpus-word-99');
    assert.equal(crackedCustom.attempts, 2);
    assert.equal(crackedCustom.algorithm, 'HS384');

    const strongTok = await signHmacJwt({}, { sub: 'strong' }, STRONG_SECRET, 'HS256');
    const uncracked = await crackHmacWeakSecret(strongTok);
    assert.equal(uncracked.found, false);
    assert.equal(uncracked.secret, null);
    assert.equal(uncracked.attempts, WEAK_HMAC_SECRETS.length);

    assert.equal((await crackHmacWeakSecret('bad')).attempts, 0);
    const esTok = `${base64UrlEncodeJson({ alg: 'ES256' })}.${base64UrlEncodeJson({ sub: '1' })}.sig`;
    const nonHmac = await crackHmacWeakSecret(esTok);
    assert.equal(nonHmac.found, false);
    assert.equal(nonHmac.attempts, 0);
  });

  it('applies all tamperJwt attack modes accurately and returns unchanged token on unknown/malformed inputs', async () => {
    const base = await signHmacJwt({ typ: 'JWT' }, { sub: 'user-1', role: 'viewer' }, STRONG_SECRET, 'HS512');

    const noneAttack = await tamperJwt(base, 'none');
    assert.equal(parseJwt(noneAttack).header.alg, 'none');
    assert.equal(parseJwt(noneAttack).signatureB64, '');

    const stripped = await tamperJwt(base, 'strip_signature');
    assert.equal(parseJwt(stripped).header.alg, 'HS512');
    assert.equal(parseJwt(stripped).signatureB64, '');

    const kidAttack = await tamperJwt(base, 'kid_traversal');
    assert.equal(parseJwt(kidAttack).header.kid, '../../../dev/null');
    assert.equal((await verifyHmacJwt(kidAttack, '')).valid, true);

    const jkuAttack = await tamperJwt(base, 'jku_ssrf');
    assert.equal(parseJwt(jkuAttack).header.jku, 'https://attacker.example.invalid/jwks.json');
    assert.equal((await verifyHmacJwt(jkuAttack, 'secret')).valid, true);

    const adminAttack = await tamperJwt(base, 'admin_escalate');
    assert.equal(parseJwt(adminAttack).payload.role, 'admin');
    assert.equal(parseJwt(adminAttack).payload.is_admin, true);
    assert.equal(parseJwt(adminAttack).algorithm, 'HS512');
    assert.equal((await verifyHmacJwt(adminAttack, 'secret')).valid, true);

    assert.equal(await tamperJwt(base, 'unknown_mode'), base);
    assert.equal(await tamperJwt('malformed', 'none'), 'malformed');
  });
});

describe('lifetime analysis & formatting utilities', () => {
  it('analyzes ACTIVE, EXPIRED, NOT_YET_VALID (with/without exp), and NO_EXP states deterministically', () => {
    const active = analyzeTokenLifetime({ iat: FIXED_NOW - 250, exp: FIXED_NOW + 750 }, FIXED_NOW);
    assert.equal(active.status, 'ACTIVE');
    assert.equal(active.remainingSec, 750);
    assert.equal(active.ageSec, 250);
    assert.equal(active.lifetimeSec, 1000);
    assert.equal(active.pctConsumed, 25);
    assert.equal(active.secPastExp, null);

    const expiredAtBoundary = analyzeTokenLifetime({ iat: FIXED_NOW - 100, exp: FIXED_NOW }, FIXED_NOW);
    assert.equal(expiredAtBoundary.status, 'EXPIRED');
    assert.equal(expiredAtBoundary.remainingSec, 0);
    assert.equal(expiredAtBoundary.secPastExp, 0);
    assert.equal(expiredAtBoundary.pctConsumed, 100);

    const expiredPast = analyzeTokenLifetime({ exp: FIXED_NOW - 95 }, FIXED_NOW);
    assert.equal(expiredPast.status, 'EXPIRED');
    assert.equal(expiredPast.secPastExp, 95);

    const notYetWithExp = analyzeTokenLifetime({ nbf: FIXED_NOW + 120, exp: FIXED_NOW + 600 }, FIXED_NOW);
    assert.equal(notYetWithExp.status, 'NOT_YET_VALID');
    assert.equal(notYetWithExp.nbfSec, 120);
    assert.equal(notYetWithExp.remainingSec, 600);

    const notYetNoExp = analyzeTokenLifetime({ nbf: FIXED_NOW + 45 }, FIXED_NOW);
    assert.equal(notYetNoExp.status, 'NOT_YET_VALID');
    assert.equal(notYetNoExp.nbfSec, 45);
    assert.equal(notYetNoExp.remainingSec, null);

    const noExp = analyzeTokenLifetime({}, FIXED_NOW);
    assert.equal(noExp.status, 'NO_EXP');
    assert.equal(noExp.pctConsumed, 0);
  });

  it('formats hms, compact, and statusLabel across all branches', () => {
    assert.equal(hms(0), '00:00:00');
    assert.equal(hms(-50), '00:00:00');
    assert.equal(hms(3661.9), '01:01:01');
    assert.equal(hms(86400 + 3661), '1d 01:01:01');

    assert.equal(compact(NaN), null);
    assert.equal(compact(Infinity), null);
    assert.equal(compact(null), null);
    assert.equal(compact(-5), '0s');
    assert.equal(compact(42), '42s');
    assert.equal(compact(125), '2m 5s');
    assert.equal(compact(7320), '2h 2m');
    assert.equal(compact(90000), '1d 1h');

    assert.equal(statusLabel({ status: 'NOT_YET_VALID', nbfSec: 65 }), 'unlocks in 00:01:05');
    assert.equal(statusLabel({ status: 'EXPIRED', secPastExp: 125 }), 'EXPIRED 2m 5s past exp');
    assert.equal(statusLabel({ status: 'NO_EXP' }), 'no exp claim');
    assert.equal(statusLabel({ status: 'ACTIVE', remainingSec: 3600 }), 'EXPIRES SOON — 01:00:00 left');
    assert.equal(statusLabel({ status: 'ACTIVE', remainingSec: 3601 }), '01:00:01 left');
    assert.equal(statusLabel({ status: 'OTHER' }), 'unknown');
  });
});

describe('csvSafeCell & buildAuditExports', () => {
  it('neutralizes CSV formula prefixes and escapes quotes', () => {
    assert.equal(csvSafeCell('=CMD()'), `"'=CMD()"`);
    assert.equal(csvSafeCell('+1+2'), `"'+1+2"`);
    assert.equal(csvSafeCell('-10'), `"'-10"`);
    assert.equal(csvSafeCell('@SUM(A1)'), `"'@SUM(A1)"`);
    assert.equal(csvSafeCell('\tindented'), `"'\tindented"`);
    assert.equal(csvSafeCell('\rcr'), `"'\rcr"`);
    assert.equal(csvSafeCell('say "hi"'), '"say ""hi"""');
    assert.equal(csvSafeCell(null), '""');
    assert.equal(csvSafeCell(undefined), '""');
  });

  it('builds consistent JSON, Markdown, and CSV audit exports', async () => {
    const token = await signHmacJwt({}, { sub: 'u', email: 'bob@example.com' }, 'secret', 'HS256');
    const audit = lintJwtSecurity(token, { currentTime: FIXED_NOW, hmacSecret: 'secret' });
    const exportsObj = buildAuditExports(audit);

    const parsedJson = JSON.parse(exportsObj.json);
    assert.equal(parsedJson.tool, 'jwt-inspector-guard');
    assert.equal(parsedJson.version, JWT_ENGINE_VERSION);
    assert.equal(parsedJson.algorithm, 'HS256');
    assert.equal(parsedJson.score, audit.score);
    assert.equal(parsedJson.grade, audit.grade);
    assert.equal(parsedJson.riskLevel, audit.riskLevel);
    assert.equal(parsedJson.findings.length, audit.findings.length);

    assert.ok(exportsObj.markdown.includes(`v${JWT_ENGINE_VERSION}`));
    assert.match(exportsObj.markdown, /WEAK-SECRET-001/);
    assert.match(exportsObj.markdown, /PII-EMAIL-001/);

    const csvLines = exportsObj.csv.split('\n');
    assert.equal(csvLines[0], '"rule","severity","text","remediation"');
    assert.equal(csvLines.length, audit.findings.length + 1);
  });
});

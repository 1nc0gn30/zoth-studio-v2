#!/usr/bin/env node
/**
 * Deterministic zero-dependency unit tests for src/utils/zothnetMixnetEngine.js
 * Run: node --test scripts/test-zothnetmixnetengine.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SPHINX_MTU_BYTES,
  SPHINX_PAYLOAD_BYTES,
  SPHINX_HEADER_BYTES,
  SECURITY_SHIELDS,
  PLUGGABLE_TRANSPORTS,
  RELAY_DIRECTORY,
  DEFAULT_ISOLATED_DOMAINS,
  getSecureBytes,
  bytesToHex,
  formatCurve25519Fingerprint,
  fnv1a32,
  generateEphemeralIdentity,
  normalizeZothDomain,
  getSecurityShield,
  getPluggableTransport,
  buildSphinxCircuit,
  computeChaffProfile,
  isolateDomainStream,
  rotateAllDomainStreams,
} from '../src/utils/zothnetMixnetEngine.js';

/** Build a deterministic 48-byte entropy fixture from a seed offset. */
function makeEntropy(seed = 7, length = 48) {
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) {
    bytes[i] = (seed * 31 + i * 17 + 13) & 0xff;
  }
  return bytes;
}

/**
 * Temporarily replace globalThis.crypto for deterministic testing of WebCrypto
 * and non-WebCrypto fallback paths, always restoring the original descriptor.
 */
function withMockCrypto(mockCrypto, fn) {
  const originalDesc = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', {
    value: mockCrypto,
    configurable: true,
    writable: true,
  });
  try {
    return fn();
  } finally {
    if (originalDesc) {
      Object.defineProperty(globalThis, 'crypto', originalDesc);
    } else {
      delete globalThis.crypto;
    }
  }
}

test('exported Sphinx sizing, shield, transport, relay directory, and default domain constants', () => {
  assert.equal(SPHINX_MTU_BYTES, 1280);
  assert.equal(SPHINX_PAYLOAD_BYTES, 1200);
  assert.equal(SPHINX_HEADER_BYTES, 80);
  assert.equal(SPHINX_PAYLOAD_BYTES + SPHINX_HEADER_BYTES, SPHINX_MTU_BYTES);

  assert.deepEqual(
    SECURITY_SHIELDS.map((s) => s.id),
    ['standard', 'safer', 'safest']
  );
  assert.equal(SECURITY_SHIELDS[0].recommendedHops, 3);
  assert.equal(SECURITY_SHIELDS[1].recommendedHops, 3);
  assert.equal(SECURITY_SHIELDS[2].recommendedHops, 5);
  assert.ok(SECURITY_SHIELDS[0].defenseScore < SECURITY_SHIELDS[1].defenseScore);
  assert.ok(SECURITY_SHIELDS[1].defenseScore < SECURITY_SHIELDS[2].defenseScore);

  assert.deepEqual(
    PLUGGABLE_TRANSPORTS.map((t) => t.id),
    ['chacha-obfs4', 'tls13-mimic', 'quic-noise']
  );
  for (const transport of PLUGGABLE_TRANSPORTS) {
    assert.ok(transport.entropyBitsPerByte > 7.9 && transport.entropyBitsPerByte <= 8.0);
    assert.ok(transport.overheadMs > 0);
  }

  assert.equal(RELAY_DIRECTORY.guards.length, 4);
  assert.equal(RELAY_DIRECTORY.mixes.length, 7);
  assert.equal(RELAY_DIRECTORY.exits.length, 5);

  const allRelays = [
    ...RELAY_DIRECTORY.guards,
    ...RELAY_DIRECTORY.mixes,
    ...RELAY_DIRECTORY.exits,
  ];
  const uniqueIds = new Set(allRelays.map((r) => r.id));
  const uniqueAsns = new Set(allRelays.map((r) => r.asn));
  assert.equal(uniqueIds.size, allRelays.length);
  assert.equal(uniqueAsns.size, allRelays.length);
  for (const relay of allRelays) {
    assert.match(relay.country, /^[A-Z]{2}$/);
    assert.match(relay.asn, /^AS\d+$/);
    assert.ok(relay.baseLatencyMs > 0);
    assert.ok(relay.uptimePct > 99 && relay.uptimePct <= 100);
  }

  assert.deepEqual(DEFAULT_ISOLATED_DOMAINS, ['vault.zoth', 'radio.zoth', 'chat.zoth']);
});

test('getSecureBytes returns Uint8Array via WebCrypto and falls back cleanly when crypto is unavailable', () => {
  const defaultBuf = getSecureBytes();
  assert.ok(defaultBuf instanceof Uint8Array);
  assert.equal(defaultBuf.length, 32);

  const emptyBuf = getSecureBytes(0);
  assert.ok(emptyBuf instanceof Uint8Array);
  assert.equal(emptyBuf.length, 0);

  const customBuf = getSecureBytes(16);
  assert.equal(customBuf.length, 16);

  // Deterministic WebCrypto stub check
  const stubbed = withMockCrypto(
    {
      getRandomValues(arr) {
        for (let i = 0; i < arr.length; i += 1) {
          arr[i] = (i * 5 + 3) & 0xff;
        }
        return arr;
      },
    },
    () => getSecureBytes(6)
  );
  assert.deepEqual(Array.from(stubbed), [3, 8, 13, 18, 23, 28]);

  // Fallback path when globalThis.crypto is undefined
  const originalRandom = Math.random;
  let step = 0;
  Math.random = () => {
    const val = ((step * 37) % 256) / 256;
    step += 1;
    return val;
  };
  try {
    const fallbackBuf = withMockCrypto(undefined, () => getSecureBytes(5));
    assert.ok(fallbackBuf instanceof Uint8Array);
    assert.deepEqual(Array.from(fallbackBuf), [0, 37, 74, 111, 148]);
  } finally {
    Math.random = originalRandom;
  }
});

test('bytesToHex and formatCurve25519Fingerprint format byte buffers accurately', () => {
  assert.equal(bytesToHex(new Uint8Array([])), '');
  assert.equal(bytesToHex(new Uint8Array([0, 1, 10, 15, 16, 171, 255])), '00010a0f10abff');
  assert.equal(bytesToHex([0xde, 0xad, 0xbe, 0xef]), 'deadbeef');

  const sample = new Uint8Array([0x00, 0x0a, 0x1f, 0x4b, 0x7c, 0x99, 0xd0, 0xff, 0x12, 0x34]);
  assert.equal(
    formatCurve25519Fingerprint(sample),
    'x25519:00:0A:1F:4B:7C:99:D0:FF'
  );
  assert.equal(
    formatCurve25519Fingerprint(sample, 6),
    'x25519:00:0A:1F:4B:7C:99'
  );
  assert.equal(formatCurve25519Fingerprint(sample, 0), 'x25519:');
  assert.equal(
    formatCurve25519Fingerprint(new Uint8Array([0x05, 0xab]), 8),
    'x25519:05:AB'
  );
});

test('fnv1a32 matches canonical 32-bit FNV-1a test vectors and stays deterministic', () => {
  assert.equal(fnv1a32(''), 0x811c9dc5);
  assert.equal(fnv1a32('a'), 0xe40c292c);
  assert.equal(fnv1a32('foobar'), 0xbf9cf968);

  const hashA = fnv1a32('vault.zoth:1:guard');
  const hashB = fnv1a32('vault.zoth:1:guard');
  const hashC = fnv1a32('vault.zoth:2:guard');
  assert.equal(hashA, hashB);
  assert.notEqual(hashA, hashC);
  assert.ok(Number.isInteger(hashA) && hashA >= 0 && hashA <= 0xffffffff);
});

test('generateEphemeralIdentity increments epoch and builds valid Ed25519/X25519 identity deterministically', () => {
  const validGuardIds = new Set(RELAY_DIRECTORY.guards.map((g) => g.id));

  // Real WebCrypto execution
  const liveId = generateEphemeralIdentity();
  assert.equal(liveId.epoch, 1);
  assert.match(liveId.identityId, /^zoth:ed25519:[0-9a-f]{24}$/);
  assert.match(liveId.sessionKeyFingerprint, /^x25519:([0-9A-F]{2}:){7}[0-9A-F]{2}$/);
  assert.ok(validGuardIds.has(liveId.pinnedGuardId));
  assert.ok(!Number.isNaN(Date.parse(liveId.createdAt)));

  // Deterministic mocked WebCrypto execution
  let callIndex = 0;
  const detId = withMockCrypto(
    {
      getRandomValues(arr) {
        callIndex += 1;
        for (let i = 0; i < arr.length; i += 1) {
          arr[i] = (callIndex * 16 + i) & 0xff;
        }
        return arr;
      },
    },
    () => generateEphemeralIdentity(4)
  );
  assert.equal(detId.epoch, 5);
  // Call 1: 16 bytes starting at 0x10..0x1f -> first 12 bytes (24 hex chars)
  assert.equal(detId.identityId, 'zoth:ed25519:101112131415161718191a1b');
  // Call 2: 16 bytes starting at 0x20..0x27 -> first 8 pairs uppercase
  assert.equal(detId.sessionKeyFingerprint, 'x25519:20:21:22:23:24:25:26:27');
  // Call 3: guardSeed[0] === 0x30 (48) -> 48 % 4 === 0
  assert.equal(detId.pinnedGuardId, RELAY_DIRECTORY.guards[0].id);
});

test('normalizeZothDomain normalizes valid inputs and rejects malformed or out-of-bounds hostnames', () => {
  assert.deepEqual(normalizeZothDomain('vault'), {
    valid: true,
    domain: 'vault.zoth',
    error: null,
  });
  assert.deepEqual(normalizeZothDomain('  RADIO.ZOTH  '), {
    valid: true,
    domain: 'radio.zoth',
    error: null,
  });
  assert.deepEqual(normalizeZothDomain('https://Chat.Zoth/room/42?x=1#section'), {
    valid: true,
    domain: 'chat.zoth',
    error: null,
  });
  assert.deepEqual(normalizeZothDomain('zoth://---my-relay-01---.zoth/status'), {
    valid: true,
    domain: 'my-relay-01.zoth',
    error: null,
  });
  assert.deepEqual(normalizeZothDomain('..sub.vault.zoth..'), {
    valid: true,
    domain: 'subvault.zoth',
    error: null,
  });

  // Boundary label lengths: 2 chars and 48 chars are valid
  assert.deepEqual(normalizeZothDomain('ab'), {
    valid: true,
    domain: 'ab.zoth',
    error: null,
  });
  const maxLabel = 'a'.repeat(48);
  assert.deepEqual(normalizeZothDomain(`${maxLabel}.zoth`), {
    valid: true,
    domain: `${maxLabel}.zoth`,
    error: null,
  });

  assert.deepEqual(normalizeZothDomain('.zoth'), {
    valid: true,
    domain: 'zoth.zoth',
    error: null,
  });

  // Invalid inputs
  const emptyCases = ['', '   ', null, undefined, 'https://', '///???###', '...'];
  for (const bad of emptyCases) {
    const res = normalizeZothDomain(bad);
    assert.equal(res.valid, false);
    assert.equal(res.domain, '');
    assert.match(res.error, /Enter a \.zoth hostname/);
  }

  const lengthCases = ['a', 'a.zoth', '-.zoth', '---', `${'b'.repeat(49)}.zoth`, 'x'.repeat(60)];
  for (const bad of lengthCases) {
    const res = normalizeZothDomain(bad);
    assert.equal(res.valid, false);
    assert.equal(res.domain, '');
    assert.match(res.error, /2–48/);
  }
});

test('getSecurityShield and getPluggableTransport resolve known IDs and fall back to defaults', () => {
  assert.equal(getSecurityShield('standard').id, 'standard');
  assert.equal(getSecurityShield('safer').id, 'safer');
  assert.equal(getSecurityShield('safest').id, 'safest');
  assert.equal(getSecurityShield('unknown-preset').id, 'safer');
  assert.equal(getSecurityShield(undefined).id, 'safer');
  assert.equal(getSecurityShield(null).id, 'safer');

  assert.equal(getPluggableTransport('chacha-obfs4').id, 'chacha-obfs4');
  assert.equal(getPluggableTransport('tls13-mimic').id, 'tls13-mimic');
  assert.equal(getPluggableTransport('quic-noise').id, 'quic-noise');
  assert.equal(getPluggableTransport('invalid-transport').id, 'chacha-obfs4');
  assert.equal(getPluggableTransport(undefined).id, 'chacha-obfs4');
  assert.equal(getPluggableTransport('').id, 'chacha-obfs4');
});

test('buildSphinxCircuit builds valid 3-hop and 5-hop AS-diverse circuits with exact topology and latency math', () => {
  const entropy = makeEntropy(11, 48);

  // Default 3-hop circuit
  const c3 = buildSphinxCircuit({ entropyBytes: entropy });
  assert.equal(c3.hopCount, 3);
  assert.equal(c3.hops.length, 3);
  assert.equal(c3.guardPinned, true);
  assert.equal(c3.shieldId, 'safer');
  assert.equal(c3.transportId, 'chacha-obfs4');
  assert.equal(c3.domain, 'vault.zoth');
  assert.equal(c3.epoch, 1);
  assert.equal(c3.mtuBytes, SPHINX_MTU_BYTES);
  assert.equal(c3.payloadBytes, SPHINX_PAYLOAD_BYTES);
  assert.equal(c3.headerBytes, SPHINX_HEADER_BYTES);
  assert.equal(c3.distinctAsns, 3);
  assert.match(c3.circuitId, /^CIR-01-[0-9A-F]{8}$/);
  assert.ok(!Number.isNaN(Date.parse(c3.createdAt)));

  assert.deepEqual(
    c3.hops.map((h) => [h.hopIndex, h.role, h.shortRole, h.roleType, h.sphinxLayer]),
    [
      [1, 'Pinned Guard', 'Guard', 'guard', 'ChaCha20-Poly1305 L3'],
      [2, 'Mix Relay', 'Mix', 'mix', 'ChaCha20-Poly1305 L2'],
      [3, 'Exit', 'Exit', 'exit', 'ChaCha20-Poly1305 L1'],
    ]
  );
  assert.equal(c3.hops[0].id, RELAY_DIRECTORY.guards[0].id);

  // Verify exact deterministic per-hop latency formula and sum
  const transport = getPluggableTransport('chacha-obfs4');
  let expectedTotal = 0;
  for (let idx = 0; idx < c3.hops.length; idx += 1) {
    const hop = c3.hops[idx];
    const jitter = (entropy[(idx + 4) % entropy.length] % 9) - 3;
    const expectedLatency = Math.max(
      6,
      hop.baseLatencyMs + jitter + (idx === 0 ? transport.overheadMs : 2)
    );
    assert.equal(hop.latencyMs, expectedLatency);
    assert.equal(hop.mtuBytes, SPHINX_MTU_BYTES);
    assert.match(hop.ephemeralKey, /^x25519:([0-9A-F]{2}:){5}[0-9A-F]{2}$/);
    expectedTotal += expectedLatency;
  }
  assert.equal(c3.totalLatencyMs, expectedTotal);

  // 5-hop circuit with custom guard, shield, transport, and double-digit epoch
  const c5 = buildSphinxCircuit({
    hopCount: 5,
    guardPinned: true,
    pinnedGuardId: 'grd-stockholm-03',
    shieldId: 'safest',
    transportId: 'quic-noise',
    domain: 'radio.zoth',
    epoch: 12,
    entropyBytes: entropy,
  });
  assert.equal(c5.hopCount, 5);
  assert.equal(c5.hops.length, 5);
  assert.equal(c5.distinctAsns, 5);
  assert.equal(c5.shieldId, 'safest');
  assert.equal(c5.transportId, 'quic-noise');
  assert.equal(c5.hops[0].id, 'grd-stockholm-03');
  assert.match(c5.circuitId, /^CIR-12-[0-9A-F]{8}$/);
  assert.deepEqual(
    c5.hops.map((h) => [h.hopIndex, h.role, h.shortRole, h.roleType, h.sphinxLayer]),
    [
      [1, 'Pinned Guard', 'Guard', 'guard', 'ChaCha20-Poly1305 L5'],
      [2, 'Mix Relay 1', 'Mix 1', 'mix', 'ChaCha20-Poly1305 L4'],
      [3, 'Mix Relay 2', 'Mix 2', 'mix', 'ChaCha20-Poly1305 L3'],
      [4, 'Mix Relay 3', 'Mix 3', 'mix', 'ChaCha20-Poly1305 L2'],
      [5, 'Exit', 'Exit', 'exit', 'ChaCha20-Poly1305 L1'],
    ]
  );

  const ids5 = new Set(c5.hops.map((h) => h.id));
  const asns5 = new Set(c5.hops.map((h) => h.asn));
  assert.equal(ids5.size, 5);
  assert.equal(asns5.size, 5);
});

test('buildSphinxCircuit handles unpinned guards, unknown guard/presets, invalid hopCount, and short entropy', () => {
  const entropy = makeEntropy(23, 48);

  // Unpinned guard labels hop 1 as Entry Guard and selects guard via entropy + hash
  const unpinned = buildSphinxCircuit({
    hopCount: 4, // non-5 normalizes to 3
    guardPinned: false,
    pinnedGuardId: 'grd-zurich-01',
    shieldId: 'unknown',
    transportId: 'unknown',
    domain: 'chat.zoth',
    epoch: 3,
    entropyBytes: entropy,
  });
  assert.equal(unpinned.hopCount, 3);
  assert.equal(unpinned.shieldId, 'safer');
  assert.equal(unpinned.transportId, 'chacha-obfs4');
  assert.equal(unpinned.hops[0].role, 'Entry Guard');
  const expectedGuardIdx =
    (entropy[0] + fnv1a32('chat.zoth:3:guard')) % RELAY_DIRECTORY.guards.length;
  assert.equal(unpinned.hops[0].id, RELAY_DIRECTORY.guards[expectedGuardIdx].id);

  // Pinned guard with nonexistent ID falls back to deterministic guard selection while keeping Pinned Guard role
  const missingPin = buildSphinxCircuit({
    guardPinned: true,
    pinnedGuardId: 'grd-nonexistent-99',
    domain: 'chat.zoth',
    epoch: 3,
    entropyBytes: entropy,
  });
  assert.equal(missingPin.hops[0].role, 'Pinned Guard');
  assert.equal(missingPin.hops[0].id, RELAY_DIRECTORY.guards[expectedGuardIdx].id);

  // Short entropy (< 32 bytes) falls back cleanly to getSecureBytes(48)
  const shortEntropyCircuit = buildSphinxCircuit({
    hopCount: 5,
    entropyBytes: new Uint8Array(8),
  });
  assert.equal(shortEntropyCircuit.hops.length, 5);
  assert.equal(shortEntropyCircuit.distinctAsns, 5);

  // Determinism check across repeated calls with identical entropyBytes
  const repeatA = buildSphinxCircuit({
    hopCount: 5,
    domain: 'archive.zoth',
    epoch: 7,
    entropyBytes: entropy,
  });
  const repeatB = buildSphinxCircuit({
    hopCount: 5,
    domain: 'archive.zoth',
    epoch: 7,
    entropyBytes: entropy,
  });
  assert.deepEqual(
    repeatA.hops.map((h) => [h.id, h.asn, h.latencyMs]),
    repeatB.hops.map((h) => [h.id, h.asn, h.latencyMs])
  );
  assert.equal(repeatA.totalLatencyMs, repeatB.totalLatencyMs);
});

test('computeChaffProfile computes deterministic telemetry, clamping, scoring, and 24 cadence slots', () => {
  const defaultProfile = computeChaffProfile();
  const repeatProfile = computeChaffProfile();
  assert.deepEqual(defaultProfile, repeatProfile);

  // Safer baseChaffCellsPerSec = 42, intensity = 140 => round(42 * 1.4) = 59
  assert.equal(defaultProfile.mtuBytes, SPHINX_MTU_BYTES);
  assert.equal(defaultProfile.intensityPct, 140);
  assert.equal(defaultProfile.totalCellsPerSec, 59);
  // min(round(59 * 0.42)=25, 3*4+3=15) = 15
  assert.equal(defaultProfile.realCellsPerSec, 15);
  assert.equal(defaultProfile.dummyCellsPerSec, 44);
  assert.equal(defaultProfile.dummyRatioPct, Math.round((44 / 59) * 100));
  assert.equal(defaultProfile.coverBandwidthKbps, Number(((59 * 1280) / 1024).toFixed(1)));
  assert.equal(defaultProfile.meanInterArrivalMs, Number((1000 / 59).toFixed(1)));
  // safer(94) + min(10, round((140-100)/18)=2) + entropyBonus(1) = 97
  assert.equal(defaultProfile.timingDefenseScore, 97);

  assert.equal(defaultProfile.slots.length, 24);
  for (let i = 0; i < 24; i += 1) {
    const slot = defaultProfile.slots[i];
    assert.equal(slot.slot, i + 1);
    assert.ok(slot.kind === 'chaff' || slot.kind === 'payload');
    assert.equal(slot.bytes, SPHINX_MTU_BYTES);
    assert.ok(slot.heightPct >= 62 && slot.heightPct <= 97);
  }

  // Intensity clamping and fallback edge cases
  const lowClamped = computeChaffProfile({
    shieldId: 'standard',
    transportId: 'tls13-mimic',
    intensityPct: 10,
    activeStreams: 0,
  });
  assert.equal(lowClamped.intensityPct, 50);
  // standard(24) * 0.5 = 12; real = min(round(12*0.42)=5, 1*4+3=7) = 5; dummy = max(4, 7) = 7
  assert.equal(lowClamped.totalCellsPerSec, 12);
  assert.equal(lowClamped.realCellsPerSec, 5);
  assert.equal(lowClamped.dummyCellsPerSec, 7);
  // standard(86) + round((50-100)/18)=-3 + entropyBonus(0 for tls13-mimic 7.94) = 83
  assert.equal(lowClamped.timingDefenseScore, 83);

  const highClamped = computeChaffProfile({
    shieldId: 'safest',
    transportId: 'quic-noise',
    intensityPct: 999,
    activeStreams: 20,
  });
  assert.equal(highClamped.intensityPct, 250);
  assert.equal(highClamped.totalCellsPerSec, 160);
  assert.equal(highClamped.realCellsPerSec, Math.round(160 * 0.42));
  assert.equal(highClamped.timingDefenseScore, 100);

  const nanFallback = computeChaffProfile({
    intensityPct: 'not-a-number',
    activeStreams: -5,
  });
  assert.equal(nanFallback.intensityPct, 100);
  assert.equal(nanFallback.totalCellsPerSec, 42);
  assert.equal(nanFallback.realCellsPerSec, 7); // min(18, 1*4+3)
});

test('isolateDomainStream adds new streams immutably, rotates duplicates in place, and rejects invalid domains', () => {
  const entropyA = makeEntropy(5, 48);
  const entropyB = makeEntropy(19, 48);

  const initial = [];
  const res1 = isolateDomainStream(initial, 'vault', {
    hopCount: 3,
    shieldId: 'standard',
    transportId: 'tls13-mimic',
    epoch: 1,
    entropyBytes: entropyA,
  });
  assert.equal(res1.ok, true);
  assert.equal(res1.error, null);
  assert.equal(initial.length, 0); // original array not mutated
  assert.equal(res1.streams.length, 1);
  assert.equal(res1.stream.domain, 'vault.zoth');
  assert.equal(res1.stream.isolated, true);
  assert.equal(res1.stream.hopCount, 3);
  assert.equal(res1.stream.shieldId, 'standard');
  assert.equal(res1.stream.transportId, 'tls13-mimic');
  assert.equal(res1.stream.guardAlias, res1.stream.circuit.hops[0].alias);
  assert.equal(
    res1.stream.exitAlias,
    res1.stream.circuit.hops[res1.stream.circuit.hops.length - 1].alias
  );
  assert.equal(
    res1.stream.exitCountry,
    res1.stream.circuit.hops[res1.stream.circuit.hops.length - 1].country
  );
  assert.equal(
    res1.stream.sessionKey,
    res1.stream.circuit.hops[res1.stream.circuit.hops.length - 1].ephemeralKey
  );

  // Add second stream -> prepended at index 0
  const res2 = isolateDomainStream(res1.streams, 'radio.zoth', {
    hopCount: 5,
    shieldId: 'safest',
    epoch: 1,
    entropyBytes: entropyA,
  });
  assert.equal(res2.ok, true);
  assert.deepEqual(
    res2.streams.map((s) => s.domain),
    ['radio.zoth', 'vault.zoth']
  );

  // Re-isolating existing domain via full URL replaces in-place without duplicating or moving
  const res3 = isolateDomainStream(res2.streams, 'https://Vault.Zoth/path?x=1', {
    hopCount: 5,
    shieldId: 'safest',
    transportId: 'quic-noise',
    epoch: 2,
    entropyBytes: entropyB,
  });
  assert.equal(res3.ok, true);
  assert.equal(res3.streams.length, 2);
  assert.deepEqual(
    res3.streams.map((s) => s.domain),
    ['radio.zoth', 'vault.zoth']
  );
  assert.equal(res3.streams[1].hopCount, 5);
  assert.equal(res3.streams[1].transportId, 'quic-noise');
  assert.equal(res3.streams[1].circuit.epoch, 2);
  assert.equal(res3.streams[0], res2.streams[0]); // untouched sibling preserved

  // Invalid domain returns ok: false and preserves existing streams reference
  const invalidRes = isolateDomainStream(res3.streams, 'x');
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.stream, null);
  assert.equal(invalidRes.streams, res3.streams);
  assert.ok(typeof invalidRes.error === 'string' && invalidRes.error.length > 0);
});

test('rotateAllDomainStreams defaults to DEFAULT_ISOLATED_DOMAINS and rotates existing streams without mutation', () => {
  const entropy = makeEntropy(31, 48);

  const defaultRotated = rotateAllDomainStreams([], {
    hopCount: 3,
    shieldId: 'safer',
    transportId: 'chacha-obfs4',
    epoch: 1,
    entropyBytes: entropy,
  });
  assert.deepEqual(
    defaultRotated.map((s) => s.domain),
    DEFAULT_ISOLATED_DOMAINS
  );
  for (const entry of defaultRotated) {
    assert.equal(entry.isolated, true);
    assert.equal(entry.hopCount, 3);
    assert.equal(entry.circuit.domain, entry.domain);
    assert.equal(entry.circuit.distinctAsns, 3);
    assert.equal(entry.guardAlias, entry.circuit.hops[0].alias);
    assert.equal(entry.exitAlias, entry.circuit.hops[entry.circuit.hops.length - 1].alias);
    assert.equal(entry.sessionKey, entry.circuit.hops[entry.circuit.hops.length - 1].ephemeralKey);
  }

  // Also works when called with zero arguments
  const zeroArgRotated = rotateAllDomainStreams();
  assert.deepEqual(
    zeroArgRotated.map((s) => s.domain),
    DEFAULT_ISOLATED_DOMAINS
  );

  // Rotate custom stream set onto a new epoch and 5-hop Safest mode
  const snapshotBefore = defaultRotated.map((s) => ({
    domain: s.domain,
    epoch: s.circuit.epoch,
    hopCount: s.hopCount,
  }));
  const customInput = [
    { domain: 'alpha.zoth' },
    { domain: 'omega.zoth' },
  ];
  const rotatedCustom = rotateAllDomainStreams(customInput, {
    hopCount: 5,
    guardPinned: true,
    pinnedGuardId: 'grd-vienna-04',
    shieldId: 'safest',
    transportId: 'quic-noise',
    epoch: 9,
    entropyBytes: entropy,
  });

  assert.deepEqual(
    rotatedCustom.map((s) => s.domain),
    ['alpha.zoth', 'omega.zoth']
  );
  for (const entry of rotatedCustom) {
    assert.equal(entry.hopCount, 5);
    assert.equal(entry.shieldId, 'safest');
    assert.equal(entry.transportId, 'quic-noise');
    assert.equal(entry.guardAlias, 'Danube-Guard-04');
    assert.equal(entry.circuit.epoch, 9);
    assert.equal(entry.circuit.distinctAsns, 5);
    assert.match(entry.circuitId, /^CIR-09-[0-9A-F]{8}$/);
  }
  assert.deepEqual(
    defaultRotated.map((s) => ({
      domain: s.domain,
      epoch: s.circuit.epoch,
      hopCount: s.hopCount,
    })),
    snapshotBefore
  );
});

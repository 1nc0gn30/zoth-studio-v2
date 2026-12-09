#!/usr/bin/env node
/**
 * Unit test suite for the ZothNet Tor-Surpassing Mixnet Circuit & Stream Isolation Engine.
 * Run: node --test scripts/test-zothnet-mixnet-engine.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPHINX_MTU_BYTES,
  SECURITY_SHIELDS,
  PLUGGABLE_TRANSPORTS,
  DEFAULT_ISOLATED_DOMAINS,
  generateEphemeralIdentity,
  normalizeZothDomain,
  buildSphinxCircuit,
  computeChaffProfile,
  isolateDomainStream,
  rotateAllDomainStreams,
} from '../src/utils/zothnetMixnetEngine.js';

test('generateEphemeralIdentity increments epoch and produces unique WebCrypto fingerprints', () => {
  const id1 = generateEphemeralIdentity(0);
  const id2 = generateEphemeralIdentity(id1.epoch);

  assert.equal(id1.epoch, 1);
  assert.equal(id2.epoch, 2);
  assert.match(id1.identityId, /^zoth:ed25519:[0-9a-f]{24}$/);
  assert.match(id1.sessionKeyFingerprint, /^x25519:([0-9A-F]{2}:){7}[0-9A-F]{2}$/);
  assert.notEqual(id1.identityId, id2.identityId);
  assert.notEqual(id1.sessionKeyFingerprint, id2.sessionKeyFingerprint);
});

test('buildSphinxCircuit builds valid 3-Hop and 5-Hop AS-diverse circuits with 1,280B MTU', () => {
  const id = generateEphemeralIdentity(0);
  const c3 = buildSphinxCircuit({
    hopCount: 3,
    guardPinned: true,
    pinnedGuardId: id.pinnedGuardId,
    shieldId: 'safer',
    transportId: 'chacha-obfs4',
    domain: 'vault.zoth',
    epoch: id.epoch,
  });

  assert.equal(c3.hopCount, 3);
  assert.equal(c3.hops.length, 3);
  assert.equal(c3.mtuBytes, SPHINX_MTU_BYTES);
  assert.equal(c3.hops[0].id, id.pinnedGuardId);
  assert.equal(c3.distinctAsns, 3, '3-hop circuit must use 3 distinct ASNs');
  assert.ok(c3.totalLatencyMs > 0);
  for (const hop of c3.hops) {
    assert.match(hop.ephemeralKey, /^x25519:([0-9A-F]{2}:){5}[0-9A-F]{2}$/);
    assert.equal(hop.mtuBytes, 1280);
  }

  const c5 = buildSphinxCircuit({
    hopCount: 5,
    guardPinned: true,
    pinnedGuardId: id.pinnedGuardId,
    shieldId: 'safest',
    transportId: 'quic-noise',
    domain: 'radio.zoth',
    epoch: id.epoch,
  });

  assert.equal(c5.hopCount, 5);
  assert.equal(c5.hops.length, 5);
  assert.equal(c5.hops[0].id, id.pinnedGuardId, 'pinned guard must stay consistent across domains');
  assert.equal(c5.distinctAsns, 5, '5-hop circuit must use 5 distinct ASNs');
  const uniqueIds = new Set(c5.hops.map((h) => h.id));
  assert.equal(uniqueIds.size, 5, 'all 5 relays in circuit must be unique');
});

test('normalizeZothDomain validates and normalizes user-typed .zoth hostnames', () => {
  assert.deepEqual(normalizeZothDomain('vault.zoth'), { valid: true, domain: 'vault.zoth', error: null });
  assert.deepEqual(normalizeZothDomain('Radio'), { valid: true, domain: 'radio.zoth', error: null });
  assert.deepEqual(normalizeZothDomain('https://Press.Zoth/docs?x=1'), { valid: true, domain: 'press.zoth', error: null });

  const badEmpty = normalizeZothDomain('   ');
  assert.equal(badEmpty.valid, false);
  assert.ok(badEmpty.error);

  const badShort = normalizeZothDomain('a');
  assert.equal(badShort.valid, false);
});

test('isolateDomainStream creates distinct per-domain circuits and rotates without duplicating', () => {
  const id = generateEphemeralIdentity(0);
  const opts = {
    hopCount: 3,
    guardPinned: true,
    pinnedGuardId: id.pinnedGuardId,
    shieldId: 'safer',
    transportId: 'tls13-mimic',
    epoch: id.epoch,
  };

  let streams = rotateAllDomainStreams(
    DEFAULT_ISOLATED_DOMAINS.map((d) => ({ domain: d })),
    opts
  );
  assert.equal(streams.length, 3);
  const initialIds = new Set(streams.map((s) => s.circuitId));
  assert.equal(initialIds.size, 3, 'every domain must have its own distinct circuit ID');

  // Add a brand new .zoth domain
  const added = isolateDomainStream(streams, 'press.zoth', opts);
  assert.equal(added.ok, true);
  assert.equal(added.stream.domain, 'press.zoth');
  assert.equal(added.streams.length, 4);

  // Re-isolating an existing domain rotates its circuit rather than duplicating
  const prevCircuit = added.stream.circuitId;
  const rotated = isolateDomainStream(added.streams, 'press.zoth', opts);
  assert.equal(rotated.ok, true);
  assert.equal(rotated.streams.length, 4);
  assert.notEqual(rotated.stream.circuitId, prevCircuit);
});

test('rotateAllDomainStreams rotates every stream on New Identity epoch', () => {
  const id1 = generateEphemeralIdentity(0);
  const s1 = rotateAllDomainStreams(
    DEFAULT_ISOLATED_DOMAINS.map((d) => ({ domain: d })),
    { hopCount: 3, guardPinned: true, pinnedGuardId: id1.pinnedGuardId, epoch: id1.epoch }
  );

  const id2 = generateEphemeralIdentity(id1.epoch);
  const s2 = rotateAllDomainStreams(s1, {
    hopCount: 5,
    guardPinned: true,
    pinnedGuardId: id2.pinnedGuardId,
    epoch: id2.epoch,
  });

  assert.equal(s2.length, s1.length);
  for (let i = 0; i < s1.length; i += 1) {
    assert.equal(s2[i].domain, s1[i].domain);
    assert.equal(s2[i].hopCount, 5);
    assert.notEqual(s2[i].circuitId, s1[i].circuitId);
    assert.notEqual(s2[i].sessionKey, s1[i].sessionKey);
  }
});

test('computeChaffProfile computes constant 1,280B cadence metrics and 24 cell slots', () => {
  assert.equal(SECURITY_SHIELDS.length, 3);
  assert.equal(PLUGGABLE_TRANSPORTS.length, 3);

  const std = computeChaffProfile({ shieldId: 'standard', transportId: 'tls13-mimic', intensityPct: 100, activeStreams: 2 });
  const max = computeChaffProfile({ shieldId: 'safest', transportId: 'chacha-obfs4', intensityPct: 200, activeStreams: 4 });

  assert.equal(std.mtuBytes, 1280);
  assert.equal(std.slots.length, 24);
  assert.ok(std.slots.every((s) => s.bytes === 1280));
  assert.ok(max.coverBandwidthKbps > std.coverBandwidthKbps);
  assert.ok(max.timingDefenseScore >= std.timingDefenseScore);
  assert.ok(max.dummyCellsPerSec > 0);
});

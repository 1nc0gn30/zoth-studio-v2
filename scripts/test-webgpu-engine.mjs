import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ZOTH_AI_SYSTEM_PROMPT,
  checkWebGPUSupport,
  runWebGPUMatrixBenchmark,
  getKnowledgeBaseAnswer,
} from '../src/utils/webgpuEngine.js';

test('ZOTH_AI_SYSTEM_PROMPT is a non-empty layering contract', () => {
  assert.equal(typeof ZOTH_AI_SYSTEM_PROMPT, 'string');
  assert.ok(ZOTH_AI_SYSTEM_PROMPT.length > 500);
  // Must stay sovereign/loopback-bound — zero telemetry.
  assert.ok(ZOTH_AI_SYSTEM_PROMPT.toLowerCase().includes('127.0.0.1'));
  assert.ok(ZOTH_AI_SYSTEM_PROMPT.toLowerCase().includes('zero-leak'));
});

test('getKnowledgeBaseAnswer routes the 3-tier architecture query', () => {
  const out = getKnowledgeBaseAnswer('what is the 3-tier architecture');
  assert.match(out, /sovereign 3-tier local architecture/i);
  assert.match(out, /127\.0\.0\.1/);
  const tiers = (out.match(/^\d+\. /gm) || []).length;
  assert.equal(tiers, 3);
});

test('getKnowledgeBaseAnswer routes cyber pet companion query', () => {
  const out = getKnowledgeBaseAnswer('tell me about the cyber pets');
  assert.match(out, /9 Zoth Cyber Pet Companions/i);
  assert.match(out, /Lycan/i);
  assert.match(out, /Radical Minion/i);
});

test('getKnowledgeBaseAnswer routes the Pour generation workflow', () => {
  const out = getKnowledgeBaseAnswer('how does the pour workflow work');
  assert.match(out, /8-microstep sovereign workflow/i);
  assert.match(out, /Pour\/Stamp/i);
});

test('getKnowledgeBaseAnswer routes vault crypto spec', () => {
  const out = getKnowledgeBaseAnswer('vault argon2id encryption');
  assert.match(out, /Argon2id/i);
  assert.match(out, /XChaCha20-Poly1305/i);
});

test('getKnowledgeBaseAnswer routes the zero-egress invariant', () => {
  const out = getKnowledgeBaseAnswer('zero-egress pydantic guard');
  assert.match(out, /Zero-Egress Security Invariant/i);
  assert.match(out, /127\.0\.0\.1 loopback/i);
});

test('getKnowledgeBaseAnswer falls back gracefully on unknown query', () => {
  const out = getKnowledgeBaseAnswer('random gibberish xor');
  assert.match(out, /processed locally via WebGPU\/WASM/i);
  assert.match(out, /zero network egress/i);
  assert.match(out, /"random gibberish xor"/); // echoes the query
});

test('getKnowledgeBaseAnswer handles empty / non-string input without throwing', () => {
  assert.match(getKnowledgeBaseAnswer(), /\[Zoth AI Engine\]/i);
  assert.match(getKnowledgeBaseAnswer(null), /\[Zoth AI Engine\]/i);
  assert.match(getKnowledgeBaseAnswer(undefined), /\[Zoth AI Engine\]/i);
  assert.match(getKnowledgeBaseAnswer(42), /"42"/); // coerced to string
});

test('checkWebGPUSupport reports unsupported when navigator.gpu is missing (Node env)', async () => {
  const res = await checkWebGPUSupport();
  assert.equal(res.supported, false);
  assert.ok(res.message.length > 0);
});

test('runWebGPUMatrixBenchmark CPU fallback returns a verified, size-clamped result without WebGPU', async () => {
  const res = await runWebGPUMatrixBenchmark(512);
  assert.equal(res.success, true);
  assert.equal(res.verified, true);
  // Fallback caps to 128; request of 512 clamps to 128.
  assert.equal(res.matrixSize, 128);
  assert.match(res.adapter, /JavaScript Float32Array Fallback/i);
  assert.match(res.tflops, /CPU Fallback/i);
  assert.match(res.gflops, /^[0-9]+(\.[0-9]+)?$/);
  assert.match(res.timeMs, /^[0-9]+\.[0-9]{2}$/);
});

test('runWebGPUMatrixBenchmark clamps requested size into [64,1024]', async () => {
  const below = await runWebGPUMatrixBenchmark(10);   // -> max(64, ...) -> at least 64, then fallback max(128)
  assert.equal(below.matrixSize, 64);
  const huge = await runWebGPUMatrixBenchmark(9999);  // -> min(1024, 9999) = 1024, fallback -> 128
  assert.equal(huge.matrixSize, 128);
});

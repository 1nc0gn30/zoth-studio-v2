import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import {
  MATH_PILLARS_ENGINE_VERSION,
  PILLAR_IDS,
  PILLAR_CATALOG,
  MATH_EXPORT_TABS,
  MATH_LINK_PILLAR_CAP,
  clamp,
  finiteNum,
  round,
  parseNumberList,
  redactHomePaths,
  sanitizeCsvCell,
  sha256Hex,
  solveLinearAlgebra,
  solveMultivariableCalculus,
  solveProbabilityInfo,
  solveHessianManifolds,
  solveLyapunovDynamics,
  computeStdpDeltaW,
  solveStdpPlasticity,
  solveBftQuorum,
  evaluatePillar,
  exportEvaluationJson,
  exportEvaluationMarkdown,
  exportEvaluationCsv,
  exportEvaluationLatex,
  verifyEvaluationReceipt,
  proveReceiptTamperDetected,
  getMathPillarsSummary,
  parseMathDeepLink,
  buildMathDeepLink,
} from '../src/utils/mathPillarsEngine.js';

describe('mathPillarsEngine constants and catalog', () => {
  it('exports frozen version, pillar IDs, catalog, export tabs, and link cap', () => {
    assert.equal(MATH_PILLARS_ENGINE_VERSION, '2.4.0');
    assert.equal(Object.isFrozen(PILLAR_IDS), true);
    assert.deepEqual(PILLAR_IDS, [
      'linear',
      'calculus',
      'probability',
      'hessian',
      'lyapunov',
      'stdp',
      'bft',
    ]);
    assert.equal(Object.isFrozen(PILLAR_CATALOG), true);
    assert.equal(PILLAR_CATALOG.length, PILLAR_IDS.length);
    assert.deepEqual(
      PILLAR_CATALOG.map((entry) => entry.id),
      [...PILLAR_IDS],
    );
    for (const entry of PILLAR_CATALOG) {
      assert.equal(typeof entry.numeral, 'string');
      assert.ok(entry.title.length > 0);
      assert.ok(entry.formula.length > 0);
      assert.ok(entry.latex.length > 0);
      assert.ok(entry.docsRoute.startsWith('/'));
    }
    assert.equal(Object.isFrozen(MATH_EXPORT_TABS), true);
    assert.deepEqual(MATH_EXPORT_TABS, ['markdown', 'json', 'csv', 'latex']);
    assert.equal(MATH_LINK_PILLAR_CAP, 200);
  });
});

describe('numeric and string utility helpers', () => {
  it('clamp handles bounds and non-finite inputs deterministically', () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-3, 0, 10), 0);
    assert.equal(clamp(42, 0, 10), 10);
    assert.equal(clamp(Number.NaN, -5, 5), -5);
    assert.equal(clamp(Number.POSITIVE_INFINITY, 2, 8), 2);
    assert.equal(clamp(Number.NEGATIVE_INFINITY, 2, 8), 2);
  });

  it('finiteNum coerces numeric strings, clamps ranges, and falls back on invalid values', () => {
    assert.equal(finiteNum('3.25', 0, -10, 10), 3.25);
    assert.equal(finiteNum(500, 1, -10, 10), 10);
    assert.equal(finiteNum(-500, 1, -10, 10), -10);
    assert.equal(finiteNum(Number.NaN, 7.5), 7.5);
    assert.equal(finiteNum(Number.POSITIVE_INFINITY, 4), 4);
    assert.equal(finiteNum('not-a-number', 9), 9);
    assert.equal(finiteNum(undefined, 2.5), 2.5);
    assert.equal(finiteNum(null, 2.5), 0);
  });

  it('round handles decimal places, non-finite inputs, and negative zero', () => {
    assert.equal(round(3.14159265, 4), 3.1416);
    assert.equal(round(1.005, 2), 1.01);
    assert.equal(round(Number.NaN, 3), 0);
    assert.equal(round(Number.POSITIVE_INFINITY, 3), 0);
    assert.equal(Object.is(round(-0, 4), 0), true);
    assert.equal(Object.is(round(-1e-12, 4), 0), true);
  });

  it('parseNumberList parses arrays and delimited strings with clamping, limits, and fallback cloning', () => {
    assert.deepEqual(parseNumberList([1, '2.5', 'bad', Number.NaN, 100], [0], 3, -5, 10), [1, 2.5]);
    assert.deepEqual(parseNumberList('1, 2; 3  4\t5', [9], 4, 0, 3), [1, 2, 3, 3]);
    const fallback = [7, 8];
    const fromInvalid = parseNumberList('abc; def', fallback);
    assert.deepEqual(fromInvalid, [7, 8]);
    assert.notEqual(fromInvalid, fallback);
    assert.deepEqual(parseNumberList(null, [4, 5]), [4, 5]);
    assert.deepEqual(parseNumberList([], [4, 5]), [4, 5]);
  });

  it('redactHomePaths rewrites home directories while preserving non-home paths', () => {
    const samplePath = ['/home', 'demo', 'projects', 'app.js'].join('/');
    const secondPath = ['/home', 'user_01.test', 'docs', 'notes.md'].join('/');
    const tmpPath = ['/tmp', 'demo', 'out.json'].join('/');
    assert.equal(redactHomePaths(`a=${samplePath} b=${secondPath} c=${tmpPath}`), `a=~/projects/app.js b=~/docs/notes.md c=${tmpPath}`);
    assert.equal(redactHomePaths(null), '');
    assert.equal(redactHomePaths(undefined), '');
  });

  it('sanitizeCsvCell neutralizes spreadsheet formulas, escapes quotes, and redacts home paths', () => {
    assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
    assert.equal(sanitizeCsvCell('+1+2'), `"'+1+2"`);
    assert.equal(sanitizeCsvCell('-5'), `"'-5"`);
    assert.equal(sanitizeCsvCell('@HYPERLINK("x")'), `"'@HYPERLINK(""x"")"`);
    assert.equal(sanitizeCsvCell('\tpayload'), `"'\tpayload"`);
    assert.equal(sanitizeCsvCell('\rpayload'), `"'\rpayload"`);
    assert.equal(sanitizeCsvCell('plain "quoted" text'), '"plain ""quoted"" text"');
    assert.equal(sanitizeCsvCell(['/home', 'demo', 'report.csv'].join('/')), '"~/report.csv"');
    assert.equal(sanitizeCsvCell(null), '""');
    assert.equal(sanitizeCsvCell(undefined), '""');
  });
});

describe('sha256Hex FIPS 180-4 implementation', () => {
  it('matches NIST test vectors for empty, single-block, and multi-block inputs', () => {
    assert.equal(
      sha256Hex(''),
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    assert.equal(
      sha256Hex(null),
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    assert.equal(
      sha256Hex('abc'),
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    assert.equal(
      sha256Hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'),
      '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1',
    );
  });

  it('matches node:crypto SHA-256 for multi-byte UTF-8 including astral code points', () => {
    const samples = [
      'Δw(0) = 0 — λ·t ∈ [−50, 50]',
      'café naïve Ω≈∑∫ 🚀🧠',
      'a'.repeat(55),
      'a'.repeat(56),
      'a'.repeat(64),
      'a'.repeat(130),
    ];
    for (const sample of samples) {
      const expected = createHash('sha256').update(sample, 'utf8').digest('hex');
      assert.equal(sha256Hex(sample), expected);
    }
  });
});

describe('Pillar I — solveLinearAlgebra', () => {
  it('computes orthogonal, parallel, anti-parallel, and zero-vector edge cases', () => {
    const ortho = solveLinearAlgebra({ vectorA: [1, 0, 0], vectorB: [0, 1, 0] });
    assert.equal(ortho.pillarId, 'linear');
    assert.equal(ortho.data.dotProduct, 0);
    assert.equal(ortho.data.cosineSimilarity, 0);
    assert.equal(ortho.data.angleDeg, 90);

    const parallel = solveLinearAlgebra({ vectorA: [3, 4], vectorB: [6, 8] });
    assert.equal(parallel.data.dotProduct, 50);
    assert.equal(parallel.data.normA, 5);
    assert.equal(parallel.data.normB, 10);
    assert.equal(parallel.data.cosineSimilarity, 1);
    assert.equal(parallel.data.angleDeg, 0);

    const opposite = solveLinearAlgebra({ vectorA: [2, -2], vectorB: [-4, 4] });
    assert.equal(opposite.data.cosineSimilarity, -1);
    assert.equal(opposite.data.angleDeg, 180);

    const zeroVec = solveLinearAlgebra({ vectorA: [0, 0], vectorB: [1, 2] });
    assert.equal(zeroVec.data.cosineSimilarity, 0);
    assert.equal(zeroVec.data.angleDeg, 90);
  });

  it('pads mismatched dimensions, honors custom keys/values, and computes exact KV-cache bounds', () => {
    const res = solveLinearAlgebra({
      vectorA: [1, 0],
      vectorB: [1, 0, 0, 0],
      keys: [
        [2, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      values: [10, 2],
      layers: 16,
      heads: 8,
      dHead: 64,
      seqLen: 1024,
      dtypeBytes: 2,
    });
    assert.equal(res.data.dim, 4);
    assert.deepEqual(res.data.vectorA, [1, 0, 0, 0]);
    assert.equal(res.data.dModel, 512);
    assert.equal(res.data.kvCacheBytes, 2 * 16 * 8 * 64 * 1024 * 2);
    assert.equal(res.data.kvCacheMiB, 32);
    const weightSum = res.data.attentionWeights.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(weightSum - 1) < 1e-4);
    assert.ok(res.data.attentionWeights[0] > res.data.attentionWeights[1]);
    assert.ok(res.data.attentionOutput > 6 && res.data.attentionOutput < 10);
    assert.equal(res.chart.points.length, 6);
  });
});

describe('Pillar II — solveMultivariableCalculus', () => {
  it('converges quadratic loss with AdamW, tracks gradient clipping, and computes LoRA budgets', () => {
    const res = solveMultivariableCalculus({
      learningRate: 0.1,
      theta0: 4.0,
      curvature: 2.0,
      gradClip: 1.0,
      steps: 25,
      loraRank: 8,
      dIn: 1024,
      dOut: 2048,
      loraAlpha: 16,
    });
    assert.equal(res.pillarId, 'calculus');
    assert.equal(res.data.initialLoss, 16);
    assert.ok(res.data.finalLoss < res.data.initialLoss);
    assert.ok(res.data.clippedCount > 0);
    assert.equal(res.data.trajectory.length, 25);
    assert.equal(res.chart.points.length, 26);
    assert.equal(res.data.fullParams, 1024 * 2048);
    assert.equal(res.data.loraParams, 8 * (1024 + 2048));
    assert.equal(res.data.loraScale, 2);
  });

  it('handles zero initialization and large clip threshold with zero clipped steps', () => {
    const res = solveMultivariableCalculus({
      theta0: 0,
      gradClip: 50,
      steps: 5,
    });
    assert.equal(res.data.initialLoss, 0);
    assert.equal(res.data.finalLoss, 0);
    assert.equal(res.data.finalTheta, 0);
    assert.equal(res.data.clippedCount, 0);
  });
});

describe('Pillar III — solveProbabilityInfo', () => {
  it('computes exact maximum entropy, perplexity, and zero KL for uniform logits', () => {
    const res = solveProbabilityInfo({
      logits: [1, 1, 1, 1],
      temperature: 1.0,
      topP: 0.5,
    });
    assert.equal(res.pillarId, 'probability');
    assert.equal(res.data.entropyBits, 2);
    assert.equal(res.data.maxEntropyBits, 2);
    assert.equal(res.data.perplexity, 4);
    assert.equal(res.data.klDivergenceBits, 0);
    assert.equal(res.data.nucleusCount, 2);
    const nucleusMass = res.data.tokens.reduce((acc, t) => acc + t.nucleusProb, 0);
    assert.ok(Math.abs(nucleusMass - 1) < 1e-4);
  });

  it('supports custom target qLogits, low temperature peaking, and single-token edge case', () => {
    const sameQ = solveProbabilityInfo({
      logits: [2.0, 0.5, -1.0],
      qLogits: [2.0, 0.5, -1.0],
      temperature: 1.0,
    });
    assert.ok(Math.abs(sameQ.data.klDivergenceBits) < 1e-5);

    const diffQ = solveProbabilityInfo({
      logits: [4.0, 0.0, -2.0],
      qLogits: [-2.0, 0.0, 4.0],
      temperature: 0.5,
      topP: 0.8,
    });
    assert.ok(diffQ.data.klDivergenceBits > 1);
    assert.equal(diffQ.data.nucleusCount, 1);

    const single = solveProbabilityInfo({ logits: [3.5], temperature: 1.0, topP: 0.9 });
    assert.equal(single.data.maxEntropyBits, 0);
    assert.equal(single.data.entropyBits, 0);
    assert.equal(single.data.perplexity, 1);
    assert.equal(single.data.nucleusCount, 1);
  });
});

describe('Pillar IV — solveHessianManifolds', () => {
  it('classifies positive-definite, negative-definite, saddle, and singular Hessians accurately', () => {
    const posDef = solveHessianManifolds({ h11: 6, h12: 0, h22: 2, v1: 1, v2: -2 });
    assert.equal(posDef.data.trace, 8);
    assert.equal(posDef.data.determinant, 12);
    assert.equal(posDef.data.lambda1, 6);
    assert.equal(posDef.data.lambda2, 2);
    assert.equal(posDef.data.conditionNumber, 3);
    assert.equal(posDef.data.isSingular, false);
    assert.match(posDef.data.classification, /Positive-Definite/);
    assert.deepEqual(posDef.data.exactHvp, [6, -4]);
    assert.ok(posDef.data.hvpResidual < 1e-8);
    assert.equal(posDef.chart.points.length, 13);

    const negDef = solveHessianManifolds({ h11: -5, h12: 0, h22: -1 });
    assert.match(negDef.data.classification, /Negative-Definite/);
    assert.equal(negDef.data.conditionNumber, 5);

    const saddle = solveHessianManifolds({ h11: 3, h12: 0, h22: -2 });
    assert.match(saddle.data.classification, /Indefinite Saddle/);
    assert.equal(saddle.data.determinant, -6);

    const singular = solveHessianManifolds({ h11: 4, h12: 0, h22: 0 });
    assert.equal(singular.data.isSingular, true);
    assert.equal(singular.data.conditionNumber, null);
    assert.match(singular.data.classification, /Degenerate/);
  });
});

describe('Pillar V — solveLyapunovDynamics', () => {
  it('classifies contracting, neutral, and chaotic flows and clamps exponents at +/-50', () => {
    const stable = solveLyapunovDynamics({ lambda: -0.5, timeSec: 4, delta0: 0.01, entropyH: 0, maxEntropyH: 4 });
    assert.match(stable.data.stabilityClass, /Asymptotically Stable/);
    assert.equal(stable.data.wasClamped, false);
    assert.ok(Math.abs(stable.data.estimatedLambda - -0.5) < 1e-4);
    assert.equal(stable.data.coherenceIndex, 1);

    const neutral = solveLyapunovDynamics({ lambda: 0, timeSec: 5 });
    assert.match(neutral.data.stabilityClass, /Marginally Stable/);
    assert.equal(neutral.data.divergenceRatio, 1);

    const clampedPos = solveLyapunovDynamics({ lambda: 10, timeSec: 20 });
    assert.match(clampedPos.data.stabilityClass, /Chaotic/);
    assert.equal(clampedPos.data.wasClamped, true);
    assert.equal(clampedPos.data.clampedExponent, 50);
    assert.equal(Number.isFinite(clampedPos.data.divergenceRatio), true);

    const clampedNeg = solveLyapunovDynamics({ lambda: -10, timeSec: 20 });
    assert.equal(clampedNeg.data.wasClamped, true);
    assert.equal(clampedNeg.data.clampedExponent, -50);
    assert.equal(Number.isFinite(clampedNeg.data.divergenceRatio), true);
  });

  it('recovers OLS slope from custom separation observations and handles t=0 safely', () => {
    const sep = [0.01, 0.01 * Math.exp(0.25), 0.01 * Math.exp(0.5), 0.01 * Math.exp(0.75), 0.01 * Math.exp(1.0)];
    const res = solveLyapunovDynamics({ lambda: 0.1, timeSec: 4, delta0: 0.01, separations: sep });
    assert.ok(Math.abs(res.data.estimatedLambda - 0.25) < 1e-4);

    const zeroTime = solveLyapunovDynamics({ lambda: 0.7, timeSec: 0 });
    assert.equal(zeroTime.data.divergenceRatio, 1);
    assert.equal(zeroTime.data.wasClamped, false);
  });
});

describe('Pillar VI — computeStdpDeltaW and solveStdpPlasticity', () => {
  it('enforces exact neutral boundary deltaW(0) === 0 and causal/anti-causal signs', () => {
    const zero = computeStdpDeltaW(0);
    assert.equal(zero.deltaTMs, 0);
    assert.equal(zero.deltaW, 0);
    assert.match(zero.regime, /Neutral/);

    const negZero = computeStdpDeltaW(-0);
    assert.equal(negZero.deltaW, 0);

    const epsZero = computeStdpDeltaW(1e-13);
    assert.equal(epsZero.deltaW, 0);

    const ltp = computeStdpDeltaW(10, 0.8, 0.4, 20, 40);
    assert.ok(ltp.deltaW > 0);
    assert.match(ltp.regime, /LTP/);
    assert.equal(ltp.deltaW, round(0.8 * Math.exp(-0.5), 6));

    const ltd = computeStdpDeltaW(-10, 0.8, 0.4, 20, 40);
    assert.ok(ltd.deltaW < 0);
    assert.match(ltd.regime, /LTD/);
    assert.equal(ltd.deltaW, round(-0.4 * Math.exp(-0.25), 6));
  });

  it('builds 33-point [-80, +80] ms curve and keeps weight trace strictly bounded in [0, 1]', () => {
    const res = solveStdpPlasticity({
      deltaTMs: 0,
      initialWeight: 0.95,
      learningRate: 1.0,
      aPlus: 2.0,
      spikeDeltas: [1, 1, 1, 1],
    });
    assert.equal(res.data.deltaW, 0);
    assert.equal(res.data.curve.length, 33);
    const originPoint = res.data.curve.find((pt) => pt.x === 0);
    assert.ok(originPoint);
    assert.equal(originPoint.y, 0);
    assert.equal(res.data.finalWeight, 1);

    const depressed = solveStdpPlasticity({
      deltaTMs: -15,
      initialWeight: 0.05,
      learningRate: 1.0,
      aMinus: 2.0,
      spikeDeltas: [-1, -1, -1, -1],
    });
    assert.equal(depressed.data.finalWeight, 0);
    for (const step of depressed.data.trace) {
      assert.ok(step.weightAfter >= 0 && step.weightAfter <= 1);
    }
  });
});

describe('Pillar VII — solveBftQuorum', () => {
  it('verifies safe/live quorums, unsafe quorums, and minimal single-node edge case', () => {
    const safe = solveBftQuorum({ nodes: 7, faulty: 2 });
    assert.equal(safe.data.minNodesRequired, 7);
    assert.equal(safe.data.quorum, 5);
    assert.equal(safe.data.maxTolerableFaults, 2);
    assert.equal(safe.data.honestNodes, 5);
    assert.equal(safe.data.safetyHolds, true);
    assert.equal(safe.data.livenessHolds, true);
    assert.equal(safe.data.safetyMargin, 0);
    assert.equal(safe.data.livenessMargin, 0);
    assert.equal(safe.data.scalingTable.length, 7);

    const unsafe = solveBftQuorum({ nodes: 6, faulty: 2 });
    assert.equal(unsafe.data.safetyHolds, false);
    assert.equal(unsafe.data.livenessHolds, false);
    assert.equal(unsafe.data.safetyMargin, -1);

    const single = solveBftQuorum({ nodes: 1, faulty: 0 });
    assert.equal(single.data.quorum, 1);
    assert.equal(single.data.maxTolerableFaults, 0);
    assert.equal(single.data.safetyHolds, true);
    assert.equal(single.data.livenessHolds, true);

    const overFaulty = solveBftQuorum({ nodes: 3, faulty: 10 });
    assert.equal(overFaulty.data.honestNodes, 0);
    assert.equal(overFaulty.data.safetyHolds, false);
    assert.equal(overFaulty.data.livenessHolds, false);
  });
});

describe('evaluatePillar, receipt verification, tamper detection, and summary', () => {
  it('evaluates every registered pillar deterministically with verifiable SHA-256 receipts', () => {
    for (const id of PILLAR_IDS) {
      const a = evaluatePillar(`  ${id.toUpperCase()}  `, {});
      const b = evaluatePillar(id, {});
      assert.equal(a.ok, true);
      assert.equal(a.pillarId, id);
      assert.equal(a.schemaVersion, MATH_PILLARS_ENGINE_VERSION);
      assert.match(a.receiptSha256, /^[0-9a-f]{64}$/);
      assert.equal(a.receiptSha256, b.receiptSha256);

      const verified = verifyEvaluationReceipt(a);
      assert.equal(verified.ok, true);
      assert.equal(verified.match, true);
      assert.equal(verified.computed, a.receiptSha256);

      const tampered = proveReceiptTamperDetected(a);
      assert.equal(tampered.ok, false);
      assert.equal(tampered.match, false);
      assert.equal(tampered.detected, true);
      assert.ok(tampered.flippedKey);
      assert.notEqual(tampered.presented, tampered.computed);
    }
  });

  it('rejects unknown pillars, forged receipts, and invalid verification inputs', () => {
    const unknown = evaluatePillar('nonexistent');
    assert.equal(unknown.ok, false);
    assert.match(unknown.error, /Unknown pillar/);
    assert.deepEqual(unknown.validPillars, [...PILLAR_IDS]);

    const empty = evaluatePillar('');
    assert.equal(empty.ok, false);

    const evalRes = evaluatePillar('bft', { nodes: 10, faulty: 3 });
    const upperReceipt = { ...evalRes, receiptSha256: evalRes.receiptSha256.toUpperCase() };
    assert.equal(verifyEvaluationReceipt(upperReceipt).match, true);

    const fakeHex = ['0'.repeat(32), 'f'.repeat(32)].join('');
    const forged = verifyEvaluationReceipt({ ...evalRes, receiptSha256: fakeHex });
    assert.equal(forged.ok, false);
    assert.equal(forged.match, false);

    const truncated = verifyEvaluationReceipt({ ...evalRes, receiptSha256: evalRes.receiptSha256.slice(0, 16) });
    assert.equal(truncated.ok, false);
    assert.equal(truncated.match, false);

    assert.equal(verifyEvaluationReceipt(null).ok, false);
    assert.equal(verifyEvaluationReceipt({ ok: false }).ok, false);
    assert.equal(proveReceiptTamperDetected(null).ok, false);
  });

  it('getMathPillarsSummary reports catalog counts and core invariant self-checks', () => {
    const summary = getMathPillarsSummary();
    assert.equal(summary.ok, true);
    assert.equal(summary.schemaVersion, MATH_PILLARS_ENGINE_VERSION);
    assert.equal(summary.engine, 'mathPillarsEngine');
    assert.equal(summary.pillarCount, 7);
    assert.equal(summary.sixPillarsCount, 6);
    assert.equal(summary.includesBftQuorum, true);
    assert.deepEqual(summary.verification, {
      stdpZeroNeutral: true,
      lyapunovClamped: true,
      bftSevenTwoSafe: true,
    });
  });
});

describe('exporters (JSON, Markdown, CSV, LaTeX)', () => {
  it('exports valid JSON, Markdown, CSV, and LaTeX while redacting home paths and escaping special syntax', () => {
    const evalRes = evaluatePillar('stdp', { deltaTMs: 10 });
    const demoHomePath = ['/home', 'demo', 'workspace', 'trace.txt'].join('/');
    const syntheticTag = ['demo', 'ref', '01'].join('_');
    const custom = {
      ...evalRes,
      metrics: [
        ...evalRes.metrics,
        { label: `Path | ${syntheticTag}`, value: `=${demoHomePath} #100% & _x^2 ~ {a}` },
      ],
    };

    const jsonOut = exportEvaluationJson(custom);
    assert.equal(jsonOut.includes(demoHomePath), false);
    assert.equal(jsonOut.includes('~/workspace/trace.txt'), true);
    assert.equal(JSON.parse(jsonOut).pillarId, 'stdp');

    const mdOut = exportEvaluationMarkdown(custom);
    assert.match(mdOut, /# Pillar VI: Neuromorphic STDP/);
    assert.equal(mdOut.includes(evalRes.receiptSha256), true);
    assert.equal(mdOut.includes(`Path \\| ${syntheticTag}`), true);
    assert.equal(mdOut.includes(demoHomePath), false);

    const csvOut = exportEvaluationCsv(custom);
    assert.equal(csvOut.startsWith('"pillar","metric","value"\n'), true);
    assert.equal(csvOut.includes(`"'=~/workspace/trace.txt`), true);
    assert.equal(csvOut.includes('"receipt_sha256"'), true);
    assert.equal(csvOut.includes(demoHomePath), false);

    const latexOut = exportEvaluationLatex(custom);
    assert.match(latexOut, /\\begin\{equation\}/);
    assert.match(latexOut, /\\end\{itemize\}/);
    assert.equal(latexOut.includes('\\#100\\% \\& \\_x\\textasciicircum{}2 \\textasciitilde{} \\{a\\}'), true);
    assert.equal(latexOut.includes(demoHomePath), false);
  });

  it('handles invalid or failed evaluation objects safely across all exporters', () => {
    const failed = { ok: false, error: `=bad ${['/home', 'demo', 'err.log'].join('/')}` };
    const mdErr = exportEvaluationMarkdown(failed);
    assert.match(mdErr, /Mathematical Evaluation Error/);
    assert.equal(mdErr.includes('~/err.log'), true);

    const csvErr = exportEvaluationCsv(failed);
    assert.match(csvErr, /^pillar,metric,value\n"error","message","'=bad ~\/err\.log"\n$/);

    const latexErr = exportEvaluationLatex(failed);
    assert.match(latexErr, /^% Error:/);
    assert.equal(latexErr.includes('\\textasciitilde{}/err.log'), true);

    assert.match(exportEvaluationMarkdown(null), /Invalid evaluation/);
    assert.match(exportEvaluationCsv(null), /Invalid evaluation/);
    assert.match(exportEvaluationLatex(null), /Invalid evaluation/);
  });
});

describe('deep-link helpers (parseMathDeepLink and buildMathDeepLink)', () => {
  it('parses valid query params and falls back to defaults on invalid or missing values', () => {
    assert.deepEqual(parseMathDeepLink(''), { pillar: 'linear', tab: 'markdown' });
    assert.deepEqual(parseMathDeepLink(null), { pillar: 'linear', tab: 'markdown' });
    assert.deepEqual(parseMathDeepLink('?pillar=hessian&tab=latex'), { pillar: 'hessian', tab: 'latex' });
    assert.deepEqual(parseMathDeepLink('?pillar=invalid&tab=xml'), { pillar: 'linear', tab: 'markdown' });
    assert.deepEqual(parseMathDeepLink('?pillar=bft&tab=csv'), { pillar: 'bft', tab: 'csv' });
  });

  it('builds minimal canonical deep links omitting default values and round-trips cleanly', () => {
    assert.equal(buildMathDeepLink('https://example.test', '/math', {}), 'https://example.test/math');
    assert.equal(
      buildMathDeepLink('https://example.test', '/math', { pillar: 'linear', tab: 'markdown' }),
      'https://example.test/math',
    );
    assert.equal(
      buildMathDeepLink('https://example.test', '/math', { pillar: 'lyapunov', tab: 'markdown' }),
      'https://example.test/math?pillar=lyapunov',
    );
    assert.equal(
      buildMathDeepLink('https://example.test', '/math', { pillar: 'linear', tab: 'json' }),
      'https://example.test/math?tab=json',
    );
    const full = buildMathDeepLink('https://example.test', '/math', { pillar: 'stdp', tab: 'csv' });
    assert.equal(full, 'https://example.test/math?pillar=stdp&tab=csv');
    const qs = full.slice(full.indexOf('?'));
    assert.deepEqual(parseMathDeepLink(qs), { pillar: 'stdp', tab: 'csv' });
  });
});

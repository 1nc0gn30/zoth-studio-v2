import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AGENT_BUDGET_ENGINE_VERSION,
  FORECAST_DAYS,
  MODEL_TIERS,
  OFFLOAD_PCT_MAX,
  OFFLOAD_PCT_MIN,
  clamp,
  computeCapacityCeiling,
  computeForecast30d,
  computeOffloadOptimal,
  computeProjection,
  forecastToCsv,
  formatRunway,
} from '../src/utils/agentBudgetEngine.js';

const BASE = { dailyCalls: 4000, avgInputTokens: 2000, avgOutputTokens: 600, hardCapUsd: 20, localOffloadPct: 40 };

test('computeProjection: local sovereign tier is free and never trips', () => {
  const rows = computeProjection(BASE);
  const local = rows.find((r) => r.inCostPer1M === 0 && r.outCostPer1M === 0);
  assert.equal(local.rawDaily, 0);
  assert.equal(local.routedDaily, 0);
  assert.equal(local.tripped, false);
});

test('computeProjection: matches reference manual math at 40% offload', () => {
  const rows = computeProjection(BASE);
  const opus = rows.find((r) => r.inCostPer1M === 15);
  // inM=8, outM=2.4 ; raw = 8*15 + 2.4*60 = 120+144 = 264 ; routed = 264*0.6 = 158.4
  assert.equal(opus.rawDaily, 264);
  assert.equal(opus.routedDaily, 158.4);
  assert.equal(opus.monthly, Number((158.4 * 30).toFixed(2)));
  assert.equal(opus.tripped, true); // 158.4 > 20
  // Sonnet 4.0x in / 10 out
  const sonnet = rows.find((r) => r.inCostPer1M === 2);
  assert.equal(sonnet.routedDaily, Number(((8 * 2 + 2.4 * 10) * 0.6).toFixed(2)));
});

test('computeProjection: lighter tier stays under cap', () => {
  const rows = computeProjection({ ...BASE, localOffloadPct: 60 });
  const flash = rows.find((r) => r.inCostPer1M === 0.15);
  // raw = 8*0.15 + 2.4*0.6 = 1.2 + 1.44 = 2.64 ; routed 40% => 1.056
  assert.equal(flash.routedDaily, 1.06);
  assert.equal(flash.tripped, false);
});

test('computeProjection: 0% offload keeps full cloud cost', () => {
  const rows = computeProjection({ ...BASE, localOffloadPct: 0 });
  const opus = rows.find((r) => r.inCostPer1M === 15);
  assert.equal(opus.routedDaily, opus.rawDaily);
});

test('computeProjection: clamps offload beyond max and negative inputs to zero', () => {
  const r1 = computeProjection({ ...BASE, localOffloadPct: 99 });
  assert.equal(r1.find((r) => r.inCostPer1M === 15).routedDaily, Number((264 * 0.05).toFixed(2)));
  const r2 = computeProjection({ ...BASE, dailyCalls: -5, avgInputTokens: -1 });
  assert.equal(r2.find((r) => r.inCostPer1M === 15).rawDaily, 0);
});

test('computeOffloadOptimal: already-under-cap priciest tier needs 0% offload', () => {
  const res = computeOffloadOptimal({ dailyCalls: 20, avgInputTokens: 500, avgOutputTokens: 200, targetDailyUsd: 90, hardCapUsd: 100 });
  assert.equal(res.feasible, true);
  assert.equal(res.recommendedOffloadPct, 0);
  assert.ok(res.headroomUsd > 0);
});

test('computeOffloadOptimal: reduces offload for a heavy workload under a modest cap', () => {
  const res = computeOffloadOptimal({ dailyCalls: 4000, avgInputTokens: 2000, avgOutputTokens: 600, targetDailyUsd: 26.4, hardCapUsd: 30 });
  // opus full cloud = 264 ; to reach 26.4 => frac=0.1 => offload 90%
  assert.equal(res.feasible, true);
  assert.equal(res.recommendedOffloadPct, 90);
  assert.equal(res.routedDailyAtRecommendation, 26.4);
  assert.ok(res.headroomUsd >= -0.01);
});

test('computeOffloadOptimal: infeasible when even max offload leaves priciest tier over cap', () => {
  const res = computeOffloadOptimal({ dailyCalls: 4000, avgInputTokens: 2000, avgOutputTokens: 600, targetDailyUsd: 5, hardCapUsd: 6 });
  // need frac = 5/264 = 0.0189 => offload 98.1% > 95 = OFFLOAD_PCT_MAX => infeasible
  assert.equal(res.feasible, false);
  assert.equal(res.recommendedOffloadPct, OFFLOAD_PCT_MAX);
  assert.ok(res.routedDailyAtRecommendation > 5);
});

test('computeForecast30d: 30-day series, opus trips earliest, free tier never trips', () => {
  const fc = computeForecast30d(BASE);
  assert.equal(fc.days, FORECAST_DAYS);
  assert.equal(fc.rows.length, MODEL_TIERS.length);
  const local = fc.rows.find((r) => r.dailyRoutedUsd === 0);
  assert.equal(local.firstTripDay, null);
  assert.equal(local.cumulativeAfter30dUsd, 0);
  const opus = fc.rows.find((r) => r.dailyRoutedUsd === 158.4);
  assert.ok(opus.firstTripDay >= 1 && opus.firstTripDay <= 30);
});

test('computeForecast30d: crosses cap on the exact day cumulative passes it', () => {
  const { rows } = computeForecast30d({ ...BASE, localOffloadPct: 0, hardCapUsd: 500 });
  const opus = rows.find((r) => r.dailyRoutedUsd === 264);
  // 264/day, cap 500 => day 2 (264+264=528 > 500)
  assert.equal(opus.firstTripDay, 2);
});

test('formatRunway: labels across order-of-magnitude thresholds', () => {
  assert.equal(formatRunway(1440 * 9, 50), 'EXTENDED');
  assert.equal(formatRunway(1440 * 3, 50), '3d RUNWAY');
  assert.equal(formatRunway(180, 50), '3h RUNWAY');
  assert.equal(formatRunway(45, 50), '45m RUNWAY');
  assert.equal(formatRunway(45, 3), 'CRITICAL SLACK');
  assert.equal(formatRunway(-10, 50), '0m RUNWAY');
});

test('engine version is exported and stable', () => {
  assert.match(AGENT_BUDGET_ENGINE_VERSION, /^\d+\.\d+\.\d+$/);
});


test('clamp: clamps low, high, and passes in-range values through', () => {
  assert.equal(clamp(-5, 0, 100), 0);
  assert.equal(clamp(150, 0, 100), 100);
  assert.equal(clamp(42, 0, 100), 42);
  assert.equal(clamp(0, 0, 100), 0);
  assert.equal(clamp(100, 0, 100), 100);
});

test('forbidden bounds: OFFLOAD_PCT_MIN/OFFLOAD_PCT_MAX/FORECAST_DAYS are sane and honored', () => {
  assert.ok(OFFLOAD_PCT_MIN >= 0);
  assert.equal(OFFLOAD_PCT_MAX, 95);
  assert.equal(FORECAST_DAYS, 30);
  // rows are PER-TIER; the 30 day-points live inside each row's series
  const f = computeForecast30d(BASE);
  assert.equal(f.days, FORECAST_DAYS);
  assert.equal(f.rows.length, MODEL_TIERS.length);
  assert.ok(f.rows.every((r) => r.series.length === FORECAST_DAYS), 'every tier forecast emits FORECAST_DAYS day points');
});

test('computeOffloadOptimal: the recommendation genuinely pins the priciest tier under the cap', () => {
  // heavy workload: raw Opus daily burn is far over the cap, but 95% offload can bring it under
  const heavy = { dailyCalls: 4000, avgInputTokens: 2000, avgOutputTokens: 600, hardCapUsd: 20, localOffloadPct: 40 };
  const advice = computeOffloadOptimal(heavy);
  assert.equal(advice.feasible, true);
  assert.ok(advice.recommendedOffloadPct >= OFFLOAD_PCT_MIN && advice.recommendedOffloadPct <= OFFLOAD_PCT_MAX);
  // applying the recommendation must keep the priciest tier routedDaily <= cap
  const pinned = computeProjection({ ...heavy, localOffloadPct: advice.recommendedOffloadPct });
  const opus = pinned.find((r) => r.inCostPer1M === 15);
  assert.ok(opus.routedDaily <= advice.capDailyUsd, `opus routed ${opus.routedDaily} > cap ${advice.capDailyUsd}`);
  // also assert the recommendation is at least as aggressive as maxing out would need to be:
  // it must never exceed the max offload bound.
  assert.ok(advice.recommendedOffloadPct <= OFFLOAD_PCT_MAX);
});

test('computeCapacityCeiling: free local tier has no hard ceiling (maxCallsDaily=null)', () => {
  const cap = computeCapacityCeiling(BASE);
  const local = cap.tiers.find((t) => t.perCallUsd === 0);
  assert.equal(local.maxCallsDaily, null);
  assert.equal(local.capped, false);
});

test('computeCapacityCeiling: Opus tier is the binding constraint under the cap', () => {
  // 4,000 calls/day, 2,000-in/600-out, 40% offload, $20 cap.
  // Opus per-call = (2000*15 + 600*60)/1e6 = (30000+36000)/1e6 = 0.066 ; routed 0.0396
  // ceiling = floor(20 / 0.0396) = floor(505.05) = 505.
  const cap = computeCapacityCeiling(BASE);
  assert.ok(cap.fleetSafeCallsDaily > 0);
  assert.equal(cap.bindingTier.includes('Opus'), true);
  // Opus per-call ceiling must be the min of the paid tiers
  const opus = cap.tiers.find((t) => t.name.includes('Opus'));
  assert.ok(opus.maxCallsDaily === cap.fleetSafeCallsDaily, 'Opus is the fleet-wide binding tier');
  // Current workload (4000) is infeasible against a ~505 ceiling
  assert.equal(cap.feasible, false);
  assert.ok(cap.headroomCalls < 0);
});

test('computeCapacityCeiling: raising offload raises the fleet-safe ceiling', () => {
  const low = computeCapacityCeiling({ ...BASE, localOffloadPct: 40 });
  const high = computeCapacityCeiling({ ...BASE, localOffloadPct: 80 });
  assert.ok(high.fleetSafeCallsDaily > low.fleetSafeCallsDaily, 'more local offload => more safe cloud calls');
});

test('computeCapacityCeiling: configured workload that fits reports feasible + positive headroom', () => {
  const cap = computeCapacityCeiling({ ...BASE, dailyCalls: 100 });
  assert.equal(cap.feasible, true);
  assert.ok(cap.headroomCalls > 0);
});

test('computeCapacityCeiling: zero cap yields zero safe ceiling (infeasible)', () => {
  const cap = computeCapacityCeiling({ ...BASE, hardCapUsd: 0 });
  assert.equal(cap.fleetSafeCallsDaily, 0);
  assert.equal(cap.feasible, false);
});

test('forecastToCsv: emits header + per-tier day rows + fleet-total row', () => {
  const fc = computeForecast30d(BASE);
  const csv = forecastToCsv(fc);
  const lines = csv.trim().split('\n');
  // 1 header + (4 tiers * 30 days) + 30 fleet rows = 151
  assert.equal(lines[0], '"Day","Tier","Daily USD","Running USD","Crosses Cap"');
  assert.equal(lines.length, 1 + MODEL_TIERS.length * FORECAST_DAYS + FORECAST_DAYS);
  // Spot-check a local-tier row (daily USD 0.00) and a fleet-total row.
  assert.ok(lines.some((l) => l.includes('"Local Sovereign') && l.includes('"0.00"')));
  assert.ok(lines.some((l) => l.includes('"ALL TIERS COMBINED"')));
});

test('forecastToCsv: rejects garbage input gracefully', () => {
  assert.equal(forecastToCsv(null), '');
  assert.equal(forecastToCsv({ rows: 'nope' }), '');
  assert.equal(forecastToCsv({}), '');
});

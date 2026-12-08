import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  AGENT_BUDGET_ENGINE_VERSION,
  OFFLOAD_PCT_MIN,
  OFFLOAD_PCT_MAX,
  FORECAST_DAYS,
  MODEL_TIERS,
  clamp,
  computeProjection,
  computeOffloadOptimal,
  computeForecast30d,
  computeCapacityCeiling,
  forecastToCsv,
  formatRunway,
} from '../src/utils/agentBudgetEngine.js';

describe('agentBudgetEngine constants and exports', () => {
  it('exports valid engine metadata and bounds', () => {
    assert.equal(AGENT_BUDGET_ENGINE_VERSION, '2.7.0');
    assert.equal(OFFLOAD_PCT_MIN, 0);
    assert.equal(OFFLOAD_PCT_MAX, 95);
    assert.equal(FORECAST_DAYS, 30);
    assert.equal(Array.isArray(MODEL_TIERS), true);
    assert.equal(MODEL_TIERS.length, 4);

    for (const tier of MODEL_TIERS) {
      assert.equal(typeof tier.name, 'string');
      assert.ok(tier.name.length > 0);
      assert.equal(typeof tier.inCostPer1M, 'number');
      assert.equal(typeof tier.outCostPer1M, 'number');
      assert.ok(tier.inCostPer1M >= 0);
      assert.ok(tier.outCostPer1M >= 0);
      assert.match(tier.darkColor, /^#[0-9A-Fa-f]{6}$/);
      assert.match(tier.lightColor, /^#[0-9A-Fa-f]{6}$/);
    }
  });
});

describe('clamp', () => {
  it('clamps values within, below, and above bounds', () => {
    assert.equal(clamp(50, 0, 95), 50);
    assert.equal(clamp(-10, 0, 95), 0);
    assert.equal(clamp(120, 0, 95), 95);
    assert.equal(clamp(0, 0, 95), 0);
    assert.equal(clamp(95, 0, 95), 95);
    assert.equal(clamp(-5, -10, -2), -5);
    assert.equal(clamp(-15, -10, -2), -10);
    assert.equal(clamp(0.5, 0, 1), 0.5);
  });
});

describe('computeProjection', () => {
  it('computes exact daily, routed, monthly spend and trip status across all tiers', () => {
    // 1,000 calls * 1,000 in = 1M input tokens; 1,000 calls * 500 out = 0.5M output tokens
    const res = computeProjection({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      localOffloadPct: 50,
      hardCapUsd: 10,
      isDark: false,
    });

    assert.equal(res.length, MODEL_TIERS.length);

    // Local tier: $0
    assert.equal(res[0].rawDaily, 0);
    assert.equal(res[0].routedDaily, 0);
    assert.equal(res[0].monthly, 0);
    assert.equal(res[0].tripped, false);
    assert.equal(res[0].color, MODEL_TIERS[0].lightColor);

    // Gemini/DeepSeek: 1*0.15 + 0.5*0.60 = 0.45 raw -> 0.225 routed (0.22 via toFixed(2)), 6.75 monthly
    assert.equal(res[1].rawDaily, 0.45);
    assert.equal(res[1].routedDaily, 0.22);
    assert.equal(res[1].monthly, 6.75);
    assert.equal(res[1].tripped, false);

    // Sonnet/GPT: 1*2 + 0.5*10 = 7.00 raw -> 3.50 routed -> 105.00 monthly
    assert.equal(res[2].rawDaily, 7);
    assert.equal(res[2].routedDaily, 3.5);
    assert.equal(res[2].monthly, 105);
    assert.equal(res[2].tripped, false);

    // Opus/o1: 1*15 + 0.5*60 = 45.00 raw -> 22.50 routed -> 675.00 monthly -> tripped (> 10)
    assert.equal(res[3].rawDaily, 45);
    assert.equal(res[3].routedDaily, 22.5);
    assert.equal(res[3].monthly, 675);
    assert.equal(res[3].tripped, true);
  });

  it('uses darkColor when isDark is true and lightColor by default', () => {
    const dark = computeProjection({
      dailyCalls: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      localOffloadPct: 0,
      hardCapUsd: 100,
      isDark: true,
    });
    const light = computeProjection({
      dailyCalls: 10,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      localOffloadPct: 0,
      hardCapUsd: 100,
    });

    dark.forEach((row, i) => assert.equal(row.color, MODEL_TIERS[i].darkColor));
    light.forEach((row, i) => assert.equal(row.color, MODEL_TIERS[i].lightColor));
  });

  it('does not trip when routedDaily equals hardCapUsd exactly, and trips strictly above', () => {
    // 1M input + 0 output on Opus = $15.00 exactly
    const atCap = computeProjection({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: 0,
      hardCapUsd: 15,
    });
    assert.equal(atCap[3].routedDaily, 15);
    assert.equal(atCap[3].tripped, false);

    const overCap = computeProjection({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: 0,
      hardCapUsd: 14.99,
    });
    assert.equal(overCap[3].tripped, true);
  });

  it('clamps offload to [0, 95] and sanitizes negative/NaN/missing inputs', () => {
    const overOffload = computeProjection({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: 100,
      hardCapUsd: 100,
    });
    // Clamped to 95% -> 5% of $15 = $0.75
    assert.equal(overOffload[3].routedDaily, 0.75);

    const negativeOffload = computeProjection({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: -50,
      hardCapUsd: 100,
    });
    assert.equal(negativeOffload[3].routedDaily, 15);

    const badInputs = computeProjection({
      dailyCalls: -500,
      avgInputTokens: Number.NaN,
      avgOutputTokens: undefined,
      localOffloadPct: 'not-a-number',
      hardCapUsd: -10,
    });
    for (const row of badInputs) {
      assert.equal(row.rawDaily, 0);
      assert.equal(row.routedDaily, 0);
      assert.equal(row.monthly, 0);
      assert.equal(row.tripped, false);
    }
  });
});

describe('computeOffloadOptimal', () => {
  it('returns 0% offload with zero routed spend when spend or cap is zero', () => {
    const zeroSpend = computeOffloadOptimal({
      dailyCalls: 0,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      targetDailyUsd: 25,
    });
    assert.equal(zeroSpend.feasible, true);
    assert.equal(zeroSpend.recommendedOffloadPct, 0);
    assert.equal(zeroSpend.routedDailyAtRecommendation, 0);
    assert.equal(zeroSpend.headroomUsd, 25);
    assert.equal(zeroSpend.fullCloudDaily, 0);
    assert.equal(zeroSpend.priciestTier, MODEL_TIERS[3].name);

    const zeroCap = computeOffloadOptimal({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      targetDailyUsd: 0,
    });
    assert.equal(zeroCap.feasible, true);
    assert.equal(zeroCap.recommendedOffloadPct, 0);
    assert.equal(zeroCap.capDailyUsd, 0);
    assert.equal(zeroCap.routedDailyAtRecommendation, 0);
    assert.equal(zeroCap.fullCloudDaily, 15);
  });

  it('returns 0% offload when priciest tier is already under target cap', () => {
    // 1M input on Opus = $15 < default targetDailyUsd ($20)
    const res = computeOffloadOptimal({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
    });
    assert.equal(res.feasible, true);
    assert.equal(res.recommendedOffloadPct, 0);
    assert.equal(res.capDailyUsd, 20);
    assert.equal(res.routedDailyAtRecommendation, 15);
    assert.equal(res.headroomUsd, 5);
    assert.match(res.note, /already under cap/i);
  });

  it('handles exact boundary where fullCloudDaily equals targetDailyUsd', () => {
    // 1M input on Opus = $15, target = $15 -> neededOffload = 0
    const res = computeOffloadOptimal({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      targetDailyUsd: 15,
      hardCapUsd: 20,
    });
    assert.equal(res.feasible, true);
    assert.equal(res.recommendedOffloadPct, 0);
    assert.equal(res.routedDailyAtRecommendation, 15);
    assert.equal(res.headroomUsd, 0);
    assert.equal(res.hardHeadroomUsd, 5);
  });

  it('rounds recommended offload UP so routed spend never overshoots target cap', () => {
    // 1M input + 0.5M output on Opus = $45/day. Target = $20/day.
    // neededCloudFraction = 20/45 = 0.4444... -> neededOffload = 55.555...% -> ceil = 56%
    // routedAtRec = 45 * 0.44 = $19.80 <= $20
    const res = computeOffloadOptimal({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      targetDailyUsd: 20,
      hardCapUsd: 25,
    });
    assert.equal(res.feasible, true);
    assert.equal(res.recommendedOffloadPct, 56);
    assert.equal(res.fullCloudDaily, 45);
    assert.equal(res.routedDailyAtRecommendation, 19.8);
    assert.equal(res.headroomUsd, 0.2);
    assert.equal(res.hardHeadroomUsd, 5.2);
    assert.ok(res.routedDailyAtRecommendation <= res.capDailyUsd);
  });

  it('flags infeasible when even 95% offload cannot meet targetDailyUsd', () => {
    // 10M input + 10M output on Opus = 150 + 600 = $750/day
    // 5% left in cloud = $37.50/day > $10 cap
    const res = computeOffloadOptimal({
      dailyCalls: 10000,
      avgInputTokens: 1000,
      avgOutputTokens: 1000,
      targetDailyUsd: 10,
    });
    assert.equal(res.feasible, false);
    assert.equal(res.recommendedOffloadPct, OFFLOAD_PCT_MAX);
    assert.equal(res.fullCloudDaily, 750);
    assert.equal(res.routedDailyAtRecommendation, 37.5);
    assert.equal(res.headroomUsd, -27.5);
    assert.equal(res.hardHeadroomUsd, -27.5);
    assert.match(res.note, /95%/);
  });

  it('respects explicit zero hardCapUsd without falling back to targetDailyUsd', () => {
    const res = computeOffloadOptimal({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      targetDailyUsd: 20,
      hardCapUsd: 0,
    });
    assert.equal(res.hardHeadroomUsd, -19.8);
  });
});

describe('computeForecast30d', () => {
  it('produces a 30-day cumulative series per tier and flags exact firstTripDay', () => {
    // 1000 calls * 1000 in = 1M input tokens, 0 output, 0% offload
    // Tier 0 (Local): $0/day -> never trips
    // Tier 1 (Flash): $0.15/day -> 30d = $4.50 -> never trips under $10
    // Tier 2 (Sonnet): $2.00/day -> day 5 = $10.00 (not > 10), day 6 = $12.00 (> 10) -> firstTripDay = 6
    // Tier 3 (Opus): $15.00/day -> day 1 = $15.00 (> 10) -> firstTripDay = 1
    const fc = computeForecast30d({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: 0,
      hardCapUsd: 10,
    });

    assert.equal(fc.days, FORECAST_DAYS);
    assert.equal(fc.hardCapUsd, 10);
    assert.equal(fc.rows.length, MODEL_TIERS.length);

    for (const row of fc.rows) {
      assert.equal(row.series.length, FORECAST_DAYS);
      assert.equal(row.series[0].day, 1);
      assert.equal(row.series[29].day, 30);
      for (let i = 1; i < row.series.length; i += 1) {
        assert.ok(row.series[i].cumulativeUsd >= row.series[i - 1].cumulativeUsd);
      }
    }

    assert.equal(fc.rows[0].firstTripDay, null);
    assert.equal(fc.rows[0].cumulativeAfter30dUsd, 0);

    assert.equal(fc.rows[1].dailyRoutedUsd, 0.15);
    assert.equal(fc.rows[1].firstTripDay, null);
    assert.equal(fc.rows[1].cumulativeAfter30dUsd, 4.5);

    assert.equal(fc.rows[2].dailyRoutedUsd, 2);
    assert.equal(fc.rows[2].firstTripDay, 6);
    assert.equal(fc.rows[2].series[4].crossesCap, false);
    assert.equal(fc.rows[2].series[5].crossesCap, true);
    assert.equal(fc.rows[2].cumulativeAfter30dUsd, 60);

    assert.equal(fc.rows[3].dailyRoutedUsd, 15);
    assert.equal(fc.rows[3].firstTripDay, 1);
    assert.equal(fc.rows[3].cumulativeAfter30dUsd, 450);
  });

  it('clamps offload to [0, 95] and defaults localOffloadPct to 0', () => {
    const fcDefault = computeForecast30d({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      hardCapUsd: 1000,
    });
    assert.equal(fcDefault.rows[3].dailyRoutedUsd, 15);

    const fcMaxOffload = computeForecast30d({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: 120,
      hardCapUsd: 1000,
    });
    assert.equal(fcMaxOffload.rows[3].dailyRoutedUsd, 0.75);
    assert.equal(fcMaxOffload.rows[3].cumulativeAfter30dUsd, 22.5);
  });
});

describe('computeCapacityCeiling', () => {
  it('solves per-tier call ceilings and fleet-wide binding tier', () => {
    // 1000 in, 500 out per call, 0% offload, cap $45
    // Opus perCall = (1000*15 + 500*60)/1e6 = 0.045 -> maxCallsDaily = floor(45 / 0.045) = 1000
    // Sonnet perCall = (1000*2 + 500*10)/1e6 = 0.007 -> maxCallsDaily = floor(45 / 0.007) = 6428
    // Flash perCall = (1000*0.15 + 500*0.6)/1e6 = 0.00045 -> maxCallsDaily = floor(45 / 0.00045) = 100000
    const capRes = computeCapacityCeiling({
      dailyCalls: 800,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      localOffloadPct: 0,
      hardCapUsd: 45,
    });

    assert.equal(capRes.hardCapUsd, 45);
    assert.equal(capRes.localOffloadPct, 0);
    assert.equal(capRes.cloudFraction, 1);

    assert.equal(capRes.tiers[0].capped, false);
    assert.equal(capRes.tiers[0].maxCallsDaily, null);

    assert.equal(capRes.tiers[1].perCallUsd, 0.00045);
    assert.equal(capRes.tiers[1].maxCallsDaily, 100000);

    assert.equal(capRes.tiers[2].perCallUsd, 0.007);
    assert.equal(capRes.tiers[2].maxCallsDaily, 6428);

    assert.equal(capRes.tiers[3].perCallUsd, 0.045);
    assert.equal(capRes.tiers[3].maxCallsDaily, 1000);

    assert.equal(capRes.bindingTier, MODEL_TIERS[3].name);
    assert.equal(capRes.fleetSafeCallsDaily, 1000);
    assert.equal(capRes.feasible, true);
    assert.equal(capRes.headroomCalls, 200);
  });

  it('matches computeProjection trip boundary at maxCallsDaily vs maxCallsDaily + 1', () => {
    const params = {
      avgInputTokens: 1200,
      avgOutputTokens: 400,
      localOffloadPct: 40,
      hardCapUsd: 25,
    };
    const ceiling = computeCapacityCeiling({ dailyCalls: 1, ...params });

    ceiling.tiers.forEach((tier, idx) => {
      if (!tier.capped) return;
      const atMax = computeProjection({ dailyCalls: tier.maxCallsDaily, ...params });
      const overMax = computeProjection({ dailyCalls: tier.maxCallsDaily + 1, ...params });
      assert.equal(atMax[idx].tripped, false, `${tier.name} must not trip at ceiling`);
      assert.equal(overMax[idx].tripped, true, `${tier.name} must trip at ceiling + 1`);
    });
  });

  it('handles zero tokens (all tiers uncapped), zero cap, and overloaded call volume', () => {
    const zeroTokens = computeCapacityCeiling({
      dailyCalls: 100,
      avgInputTokens: 0,
      avgOutputTokens: 0,
      localOffloadPct: 0,
      hardCapUsd: 50,
    });
    assert.equal(zeroTokens.fleetSafeCallsDaily, null);
    assert.equal(zeroTokens.bindingTier, null);
    assert.equal(zeroTokens.feasible, false);
    assert.equal(zeroTokens.headroomCalls, null);
    for (const t of zeroTokens.tiers) {
      assert.equal(t.capped, false);
      assert.equal(t.maxCallsDaily, null);
    }

    const zeroCapZeroCalls = computeCapacityCeiling({
      dailyCalls: 0,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      hardCapUsd: 0,
    });
    assert.equal(zeroCapZeroCalls.fleetSafeCallsDaily, 0);
    assert.equal(zeroCapZeroCalls.feasible, true);
    assert.equal(zeroCapZeroCalls.headroomCalls, 0);

    const overloaded = computeCapacityCeiling({
      dailyCalls: 1500,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      localOffloadPct: 0,
      hardCapUsd: 45,
    });
    assert.equal(overloaded.feasible, false);
    assert.equal(overloaded.headroomCalls, -500);
  });

  it('scales capacity by cloudFraction and clamps offload to 95%', () => {
    const res = computeCapacityCeiling({
      dailyCalls: 500,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: 100,
      hardCapUsd: 15,
    });
    // Clamped to 95% offload -> cloudFraction = 0.05 -> Opus effectivePerCall = 0.015 * 0.05 = 0.00075
    // floor(15 / 0.00075) = 20000
    assert.equal(res.localOffloadPct, 95);
    assert.equal(res.cloudFraction, 0.05);
    assert.equal(res.fleetSafeCallsDaily, 20000);
    assert.equal(res.feasible, true);
    assert.equal(res.headroomCalls, 19500);
  });
});

describe('forecastToCsv', () => {
  it('returns empty string for null, undefined, or malformed forecast objects', () => {
    assert.equal(forecastToCsv(null), '');
    assert.equal(forecastToCsv(undefined), '');
    assert.equal(forecastToCsv({}), '');
    assert.equal(forecastToCsv({ rows: 'not-an-array' }), '');
  });

  it('serializes a 30-day forecast with header, per-tier rows, and ALL TIERS COMBINED totals', () => {
    const fc = computeForecast30d({
      dailyCalls: 1000,
      avgInputTokens: 1000,
      avgOutputTokens: 0,
      localOffloadPct: 0,
      hardCapUsd: 10,
    });
    const csv = forecastToCsv(fc);
    const lines = csv.split('\n');

    // 1 header + (4 tiers * 30 days) + 30 fleet total rows = 151 lines
    assert.equal(lines.length, 1 + MODEL_TIERS.length * FORECAST_DAYS + FORECAST_DAYS);
    assert.equal(lines[0], '"Day","Tier","Daily USD","Running USD","Crosses Cap"');

    // Check Opus day 1 (trips cap of $10)
    const opusDay1 = lines.find((l) => l.startsWith('"1","Claude Opus 4 / o1 Reasoning Tier"'));
    assert.equal(opusDay1, '"1","Claude Opus 4 / o1 Reasoning Tier","15.00","15.00","YES"');

    // Check Sonnet day 5 (NO) and day 6 (YES)
    const sonnetDay5 = lines.find((l) => l.startsWith('"5","Claude Sonnet 4 / GPT-4.1 / GPT-5"'));
    const sonnetDay6 = lines.find((l) => l.startsWith('"6","Claude Sonnet 4 / GPT-4.1 / GPT-5"'));
    assert.equal(sonnetDay5, '"5","Claude Sonnet 4 / GPT-4.1 / GPT-5","2.00","10.00","NO"');
    assert.equal(sonnetDay6, '"6","Claude Sonnet 4 / GPT-4.1 / GPT-5","2.00","12.00","YES"');

    // Check fleet total on day 1: 0 + 0.15 + 2.00 + 15.00 = 17.15
    assert.equal(lines[lines.length - 30], '"1","ALL TIERS COMBINED","—","17.15",""');
    // Check fleet total on day 30: 0 + 4.50 + 60.00 + 450.00 = 514.50
    assert.equal(lines[lines.length - 1], '"30","ALL TIERS COMBINED","—","514.50",""');
  });

  it('escapes double quotes inside tier names', () => {
    const csv = forecastToCsv({
      days: 1,
      rows: [
        {
          name: 'Custom "Quoted" Tier',
          dailyRoutedUsd: 1.5,
          series: [{ day: 1, cumulativeUsd: 1.5, crossesCap: false }],
        },
      ],
    });
    const lines = csv.split('\n');
    assert.equal(lines[1], '"1","Custom ""Quoted"" Tier","1.50","1.50","NO"');
    assert.equal(lines[2], '"1","ALL TIERS COMBINED","—","1.50",""');
  });
});

describe('formatRunway', () => {
  it('formats extended, day, hour, critical slack, and minute labels accurately', () => {
    assert.equal(formatRunway(1440 * 7, 100), 'EXTENDED');
    assert.equal(formatRunway(1440 * 14, 0), 'EXTENDED');

    assert.equal(formatRunway(1440, 10), '1d RUNWAY');
    assert.equal(formatRunway(1440 * 3, 2), '3d RUNWAY');
    assert.equal(formatRunway(1440 * 7 - 1, 50), '7d RUNWAY');

    assert.equal(formatRunway(60, 50), '1h RUNWAY');
    assert.equal(formatRunway(90, 0), '2h RUNWAY');
    assert.equal(formatRunway(1439, 50), '24h RUNWAY');

    assert.equal(formatRunway(45, 5), 'CRITICAL SLACK');
    assert.equal(formatRunway(0, 0), 'CRITICAL SLACK');
    assert.equal(formatRunway(30, -1), 'CRITICAL SLACK');

    assert.equal(formatRunway(45, 6), '45m RUNWAY');
    assert.equal(formatRunway(45, undefined), '45m RUNWAY');
    assert.equal(formatRunway(45, Number.NaN), '45m RUNWAY');
    assert.equal(formatRunway(-15, 20), '0m RUNWAY');
    assert.equal(formatRunway(Number.NaN, 20), '0m RUNWAY');
  });
});

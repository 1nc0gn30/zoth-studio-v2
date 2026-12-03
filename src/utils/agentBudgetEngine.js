/**
 * Agent Budget Sentinel — Pure In-Browser Spend Projection & Offload Optimizer Engine (v2.6.1)
 *
 * 100% client-side, zero egress. Extracted from the GodModeTool component so the
 * burn-rate projection, circuit-breaker tripping, and offload math are deterministic,
 * unit-testable, and shared between the React tool and the standalone dist page.
 *
 * 1. computeProjection()    — per-tier daily/monthly burn + trip status (existing behavior, now pure)
 * 2. computeOffloadOptimal()— NEW: minimum % local offload that keeps the priciest cloud
 *                             tier under a target daily routed-cap (answers "what should
 *                             my slider be set to?" instead of guessing)
 * 3. computeForecast30d()   — NEW: day-by-day cumulative spend trajectory across tiers,
 *                             flagging the first day any tier crosses the cap threshold
 *
 * Pipeline-free (Plain JS) so node:test can import it directly.
 */

export const AGENT_BUDGET_ENGINE_VERSION = '2.7.0';

// Overhead of routed requests left in the cloud after local offload, applied to the
// most expensive tier to prevent pathological routing of heavyweight models.
export const OFFLOAD_PCT_MIN = 0;
export const OFFLOAD_PCT_MAX = 95;
export const FORECAST_DAYS = 30;

export const MODEL_TIERS = [
  { name: 'Local Sovereign Ollama / AGY / Hermes', inCostPer1M: 0.0, outCostPer1M: 0.0, darkColor: '#34D399', lightColor: '#047857' },
  { name: 'Gemini 3.8 Flash / DeepSeek V3', inCostPer1M: 0.15, outCostPer1M: 0.6, darkColor: '#38BDF8', lightColor: '#0369A1' },
  { name: 'Claude Sonnet 4 / GPT-4.1 / GPT-5', inCostPer1M: 2.0, outCostPer1M: 10.0, darkColor: '#D4AF37', lightColor: '#8A620C' },
  { name: 'Claude Opus 4 / o1 Reasoning Tier', inCostPer1M: 15.0, outCostPer1M: 60.0, darkColor: '#EF4444', lightColor: '#B91C1C' },
];

/** Clamp to [min, max]. */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Per-tier burn projection. Mirrors the tool's historical inline math but as a pure
 * function operating on immutable tier definitions.
 *
 * @param {{dailyCalls:number, avgInputTokens:number, avgOutputTokens:number,
 *          localOffloadPct:number, hardCapUsd:number, isDark?:boolean}} input
 * @returns {{name:string, inCostPer1M:number, outCostPer1M:number, color:string,
 *            rawDaily:number, routedDaily:number, monthly:number, tripped:boolean}[]}
 */
export function computeProjection({ dailyCalls, avgInputTokens, avgOutputTokens, localOffloadPct, hardCapUsd, isDark = false }) {
  const calls = Math.max(0, Number(dailyCalls) || 0);
  const inputTok = Math.max(0, Number(avgInputTokens) || 0);
  const outputTok = Math.max(0, Number(avgOutputTokens) || 0);
  const offload = clamp(Number(localOffloadPct) || 0, OFFLOAD_PCT_MIN, OFFLOAD_PCT_MAX);
  const cap = Math.max(0, Number(hardCapUsd) || 0);

  const totalInM = (calls * inputTok) / 1_000_000;
  const totalOutM = (calls * outputTok) / 1_000_000;
  const cloudFraction = (100 - offload) / 100;

  const round2 = (n) => Number(n.toFixed(2));

  return MODEL_TIERS.map((m) => {
    const rawDaily = totalInM * m.inCostPer1M + totalOutM * m.outCostPer1M;
    const routedDaily = rawDaily * cloudFraction;
    const monthly = routedDaily * 30;
    const tripped = routedDaily > cap;
    return {
      ...m,
      color: isDark ? m.darkColor : m.lightColor,
      rawDaily: round2(rawDaily),
      routedDaily: round2(routedDaily),
      monthly: round2(monthly),
      tripped,
    };
  });
}

/**
 * NEW — Solve for the minimum local offload % that keeps the PRICIEST cloud tier's
 * routed daily under `targetDailyUsd`. Returns a recommendation + the resulting
 * headroom at that offload level.
 */
export function computeOffloadOptimal({
  dailyCalls,
  avgInputTokens,
  avgOutputTokens,
  targetDailyUsd = 20,
  hardCapUsd,
}) {
  const cap = Math.max(0, Number(targetDailyUsd) || 0);
  const hard = Number.isFinite(Number(hardCapUsd)) ? Number(hardCapUsd) : cap;
  const calls = Math.max(0, Number(dailyCalls) || 0);
  const inputTok = Math.max(0, Number(avgInputTokens) || 0);
  const outputTok = Math.max(0, Number(avgOutputTokens) || 0);

  const totalInM = (calls * inputTok) / 1_000_000;
  const totalOutM = (calls * outputTok) / 1_000_000;

  // Priciest non-free tier (the one that dictates the aggressive offload arm).
  const priciest = [...MODEL_TIERS].sort(
    (a, b) => b.inCostPer1M + b.outCostPer1M - (a.inCostPer1M + a.outCostPer1M),
  )[0];
  const fullCloudDaily = totalInM * priciest.inCostPer1M + totalOutM * priciest.outCostPer1M;

  if (fullCloudDaily <= 0 || cap <= 0) {
    return {
      feasible: true,
      recommendedOffloadPct: OFFLOAD_PCT_MIN,
      capDailyUsd: cap,
      routedDailyAtRecommendation: 0,
      headroomUsd: cap,
      priciestTier: priciest.name,
      fullCloudDaily: Number(fullCloudDaily.toFixed(2)),
      note: 'No spend on the priciest tier, or cap is zero — no offload required.',
    };
  }

  // cloudFraction needed so that fullCloudDaily * frac <= cap  =>  frac = cap / fullCloudDaily
  const neededCloudFraction = cap / fullCloudDaily;
  const neededOffload = (1 - neededCloudFraction) * 100;

  if (neededOffload < OFFLOAD_PCT_MIN) {
    // Even at 0% offload the priciest tier is already under cap.
    return {
      feasible: true,
      recommendedOffloadPct: OFFLOAD_PCT_MIN,
      capDailyUsd: cap,
      routedDailyAtRecommendation: Number(fullCloudDaily.toFixed(2)),
      headroomUsd: Number((cap - fullCloudDaily).toFixed(2)),
      priciestTier: priciest.name,
      fullCloudDaily: Number(fullCloudDaily.toFixed(2)),
      note: `Priciest tier already under cap by $${(cap - fullCloudDaily).toFixed(2)}/day — 0% offload is safe.`,
    };
  }

  // Round UP so the returned integer offload genuinely keeps the priciest tier under cap.
  // (Rounding down on a tight headroom would overshoot the cap and defeat the promise.)
  const recommended = Math.ceil(clamp(neededOffload, OFFLOAD_PCT_MIN, OFFLOAD_PCT_MAX));
  const routedAtRec = fullCloudDaily * ((100 - recommended) / 100);
  const hardHeadroom = hard - routedAtRec;
  const feasible = neededOffload <= OFFLOAD_PCT_MAX;

  return {
    feasible,
    recommendedOffloadPct: Number(recommended),
    capDailyUsd: cap,
    routedDailyAtRecommendation: Number(routedAtRec.toFixed(2)),
    headroomUsd: Number((cap - routedAtRec).toFixed(2)),
    hardHeadroomUsd: Number(hardHeadroom.toFixed(2)),
    priciestTier: priciest.name,
    fullCloudDaily: Number(fullCloudDaily.toFixed(2)),
    note: feasible
      ? `Route ~${recommended.toFixed(0)}% of token-heavy traffic to $0.00 local models to pin the priciest tier under $${cap}/day.`
      : `Even 95% local offload cannot fully cover the priciest tier under $${cap}/day — reduce call volume or raise the cap.`,
  };
}

/**
 * NEW — Cumulative 30-day spend trajectory per tier (routed, post-offload). Used to
 * show when each tier crosses the cap-threshold and to render a hangover forecast.
 */
export function computeForecast30d({
  dailyCalls,
  avgInputTokens,
  avgOutputTokens,
  localOffloadPct = 0,
  hardCapUsd,
}) {
  const calls = Math.max(0, Number(dailyCalls) || 0);
  const cap = Math.max(0, Number(hardCapUsd) || 0);
  const offload = clamp(Number(localOffloadPct) || 0, OFFLOAD_PCT_MIN, OFFLOAD_PCT_MAX);
  const totalInM = (calls * Math.max(0, Number(avgInputTokens) || 0)) / 1_000_000;
  const totalOutM = (calls * Math.max(0, Number(avgOutputTokens) || 0)) / 1_000_000;
  const cloudFraction = (100 - offload) / 100;

  const rows = [];
  for (const m of MODEL_TIERS) {
    const daily = (totalInM * m.inCostPer1M + totalOutM * m.outCostPer1M) * cloudFraction;
    const series = [];
    let cumulative = 0;
    for (let d = 1; d <= FORECAST_DAYS; d += 1) {
      cumulative += daily;
      const day = d;
      series.push({
        day,
        cumulativeUsd: Number(cumulative.toFixed(2)),
        crossesCap: Number.isFinite(day) && day === d && cumulative > cap,
      });
    }
    // First day the tier's cumulative crosses the hard cap (if it ever does).
    const firstTripDay = series.find((s) => s.crossesCap)?.day ?? null;
    rows.push({
      name: m.name,
      color: m.darkColor,
      dailyRoutedUsd: Number(daily.toFixed(2)),
      firstTripDay,
      cumulativeAfter30dUsd: Number(series[series.length - 1].cumulativeUsd.toFixed(2)),
      series,
    });
  }
  return { days: FORECAST_DAYS, hardCapUsd: cap, rows };
}

/**
 * NEW — Inverse capacity solver. Given the workload shape (calls per day, token
 * sizes), the local-offload split, and the hard daily cap, answer the exact
 * question an operator asks instead of is-projecting-still-on-fire: "how many
 * calls/day can I actually run on each tier before the breaker trips, and what
 * is the fleet-wide safe ceiling?"
 *
 * For a tier with per-call cost C (USD), routedDaily = C * calls * cloudFraction.
 * Solving routedDaily <= cap for calls gives the per-tier integer ceiling.
 */
export function computeCapacityCeiling({
  dailyCalls,
  avgInputTokens,
  avgOutputTokens,
  localOffloadPct = 0,
  hardCapUsd,
}) {
  const cap = Math.max(0, Number(hardCapUsd) || 0);
  const offload = clamp(Number(localOffloadPct) || 0, OFFLOAD_PCT_MIN, OFFLOAD_PCT_MAX);
  const cloudFraction = (100 - offload) / 100;
  const inTok = Math.max(0, Number(avgInputTokens) || 0);
  const outTok = Math.max(0, Number(avgOutputTokens) || 0);

  const tiers = MODEL_TIERS.map((m) => {
    const perCallUsd = (inTok * m.inCostPer1M + outTok * m.outCostPer1M) / 1_000_000;
    const effectivePerCall = perCallUsd * cloudFraction;
    // $0.00 local tier: technically unbounded; report Infinity handled below.
    const maxCallsDaily = effectivePerCall <= 0 ? null : Math.floor(cap / effectivePerCall);
    return {
      name: m.name,
      color: m.darkColor,
      perCallUsd: Number(perCallUsd.toFixed(6)),
      effectivePerCall: Number(effectivePerCall.toFixed(6)),
      maxCallsDaily,
      capped: effectivePerCall > 0, // false => free tier, no hard ceiling
    };
  });

  // Fleet-wide safe ceiling = min ceiling across ALL paid tiers, so any single
  // shared workload routed entirely to one tier cannot trip the breaker.
  const paid = tiers.filter((t) => t.capped && t.maxCallsDaily !== null);
  let fleetSafeCallsDaily = null;
  let bindingTier = null;
  if (paid.length) {
    const mostConstrained = paid.reduce((a, b) =>
      (b.maxCallsDaily === null ? a : (a.maxCallsDaily === null || b.maxCallsDaily < a.maxCallsDaily) ? b : a));
    fleetSafeCallsDaily = mostConstrained.maxCallsDaily;
    bindingTier = mostConstrained.name;
  }

  // Feasibility for the current workload: the configured dailyCalls must not
  // exceed the fleet-safe ceiling (a loud guardrail, not a silent trip).
  const configured = Math.max(0, Number(dailyCalls) || 0);
  const feasible = !(fleetSafeCallsDaily === null) && configured <= fleetSafeCallsDaily;
  const headroomCalls = fleetSafeCallsDaily === null ? null : fleetSafeCallsDaily - configured;

  return {
    hardCapUsd: cap,
    localOffloadPct: offload,
    cloudFraction: Number(cloudFraction.toFixed(4)),
    tiers,
    fleetSafeCallsDaily,
    bindingTier,
    feasible,
    headroomCalls,
  };
}

/**
 * NEW — Serialize a computeForecast30d() result to a download-ready CSV budget
 * table (per-tier daily + running USD per day), with a closing fleet-total row.
 */
export function forecastToCsv(fc) {
  if (!fc || !Array.isArray(fc.rows)) return '';
  const esc = (s) => String(s ?? '').replace(/"/g, '""');
  const lines = [
    ['"Day"', '"Tier"', '"Daily USD"', '"Running USD"', '"Crosses Cap"'].join(','),
  ];
  const fleetRunning = Array(fc.days || 0).fill(0);
  for (const r of fc.rows) {
    for (const s of r.series) {
      const running = Number(s.cumulativeUsd || 0);
      if (s.day >= 1 && s.day <= fleetRunning.length) fleetRunning[s.day - 1] += running;
      lines.push(['"' + s.day + '"', '"' + esc(r.name) + '"', '"' + Number(r.dailyRoutedUsd || 0).toFixed(2) + '"', '"' + running.toFixed(2) + '"', s.crossesCap ? '"YES"' : '"NO"'].join(','));
    }
  }
  // Fleet totals row.
  fleetRunning.forEach((v, i) => {
    lines.push(['"' + String(i + 1) + '"', '"ALL TIERS COMBINED"', '"—"', '"' + Number(v).toFixed(2) + '"', '""' ].join(','));
  });
  return lines.join('\n');
}

/** Short human runway label for the live telemetry readout (extracted from component). */
export function formatRunway(runwayMinutes, slack) {
  const mins = Number(runwayMinutes) || 0;
  if (mins >= 1440 * 7) return 'EXTENDED';
  if (mins >= 1440) return `${Math.round(mins / 1440)}d RUNWAY`;
  if (mins >= 60) return `${Math.round(mins / 60)}h RUNWAY`;
  const pct = Number(slack);
  if (Number.isFinite(pct) && pct <= 5) return 'CRITICAL SLACK';
  return `${Math.max(0, Math.round(mins))}m RUNWAY`;
}

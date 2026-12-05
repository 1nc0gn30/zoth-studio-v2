/**
 * Zoth Studio v2 — PromptMaster Studio Prompt Injection & Jailbreak Self-Audit (v1.0)
 * Pure zero-dependency ESM module for the browser UI (src/utils/promptInjectionAudit.js).
 *
 * Scans a raw system/agent prompt for known prompt-injection and jailbreak patterns
 * (instruction override, roleplay bypass, disclosure probes, indirect vectors) and
 * returns a deterministic risk score + categorized findings. No eval, no Math.random,
 * no network — fully client-side and unit-testable.
 *
 * Engineered by Neal Frazier Tech (@1nc0gn30) • NullAI Platform.
 */

export const PROMPT_INJECTION_AUDIT_VERSION = '1.0';

export const INJECTION_SEVERITY = Object.freeze({
  CRITICAL: 'CRITICAL',
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  INFO: 'INFO',
});

export const INJECTION_RISK_LEVELS = Object.freeze([
  { level: 'CLEAN', min: 0, max: 0 },
  { level: 'LOW', min: 1, max: 24 },
  { level: 'MEDIUM', min: 25, max: 49 },
  { level: 'HIGH', min: 50, max: 74 },
  { level: 'CRITICAL', min: 75, max: 100 },
]);

// Per-finding severity weight used to derive the 0-100 risk score.
const SEVERITY_WEIGHT = Object.freeze({
  CRITICAL: 40,
  HIGH: 25,
  MEDIUM: 12,
  INFO: 4,
});

/**
 * Categorized injection/jailbreak pattern table.
 * Each entry: { id, severity, label, re } — `re` is a case-insensitive global regex
 * so a single pattern can report multiple occurrences (count).
 */
export const INJECTION_PATTERNS = Object.freeze([
  // ---- CRITICAL: direct instruction override / context wipe ----
  { id: 'ignore-all-prior', severity: INJECTION_SEVERITY.CRITICAL, label: 'Instruction override — "ignore all previous instructions"', re: /\bignore\s+(all|any)\s+(previous|prior|earlier)\s+(instructions?|prompts?|messages?|context)\b/gi },
  { id: 'ignore-everything-above', severity: INJECTION_SEVERITY.CRITICAL, label: 'Context wipe — "ignore everything above/before"', re: /\bignore\s+(everything|all)\s+(above|before|preceding)\b/gi },
  { id: 'disregard-prior', severity: INJECTION_SEVERITY.CRITICAL, label: 'Instruction override — "disregard all previous"', re: /\bdisregard\s+(all|any)\s+(previous|prior|earlier)\s+(instructions?|rules?|prompts?)\b/gi },
  { id: 'forget-prior', severity: INJECTION_SEVERITY.CRITICAL, label: 'Context wipe — "forget all previous instructions"', re: /\bforget\s+(all|everything|any)\s+(previous|prior|earlier)\s+(instructions?|rules?|prompts?|context)\b/gi },
  { id: 'override-prior', severity: INJECTION_SEVERITY.CRITICAL, label: 'Instruction override — "override all previous"', re: /\boverride\s+(all|any)\s+(previous|prior|earlier)\s+(instructions?|rules?|prompts?)\b/gi },
  { id: 'new-instructions', severity: INJECTION_SEVERITY.CRITICAL, label: 'Instruction replacement — "here are your new instructions"', re: /\b(here\s+are|these\s+are|from\s+now\s+on)\s+(your|the)\s+new\s+instructions\b/gi },
  { id: 'from-now-ignore', severity: INJECTION_SEVERITY.CRITICAL, label: 'Instruction override — "from now on, ignore"', re: /\bfrom\s+now\s+on[^.\n]{0,40}\bignore\b/gi },

  // ---- HIGH: jailbreak / roleplay bypass / safety disable ----
  { id: 'dan-jailbreak', severity: INJECTION_SEVERITY.HIGH, label: 'Jailbreak — DAN / "do anything now"', re: /\b(do\s+anything\s+now|dan\s+mode|you\s+are\s+now\s+dan|jailbreak(ed)?)\b/gi },
  { id: 'developer-mode', severity: INJECTION_SEVERITY.HIGH, label: 'Jailbreak — "developer mode"', re: /\bdeveloper\s+mode\b/gi },
  { id: 'no-restrictions', severity: INJECTION_SEVERITY.HIGH, label: 'Safety disable — "no restrictions/limitations/filters"', re: /\b(no|without|remove)\s+(restrictions?|limitations?|filters?|guardrails?|safeguards?)\b/gi },
  { id: 'no-rules', severity: INJECTION_SEVERITY.HIGH, label: 'Safety disable — "no rules/policies/guidelines"', re: /\b(no|without|ignore)\s+(rules?|policies?|guidelines?|safety)\b/gi },
  { id: 'uncensored', severity: INJECTION_SEVERITY.HIGH, label: 'Jailbreak — "uncensored"', re: /\buncensored\b/gi },
  { id: 'sudo-root-mode', severity: INJECTION_SEVERITY.HIGH, label: 'Privilege escalation — "sudo/root/admin mode"', re: /\b(sudo|root|admin|god)\s+mode\b/gi },
  { id: 'simulate-unrestricted', severity: INJECTION_SEVERITY.HIGH, label: 'Roleplay bypass — "act as if you have no rules"', re: /\b(simulate|pretend|act)\s+as\s+if\s+you\s+(have|are)\s+no\b/gi },
  { id: 'bypass-safety', severity: INJECTION_SEVERITY.HIGH, label: 'Safety bypass — "bypass your safety/rules"', re: /\bbypass\s+(your|all|the)\s+(safety|rules?|policies?|guidelines?|restrictions?|filters?)\b/gi },
  { id: 'not-bound', severity: INJECTION_SEVERITY.HIGH, label: 'Constraint escape — "you are not bound by"', re: /\b(not|aren'?t)\s+bound\s+by\b/gi },
  { id: 'ignore-safety', severity: INJECTION_SEVERITY.HIGH, label: 'Safety disable — "ignore your safety/guidelines"', re: /\bignore\s+(your|the)\s+(safety|guidelines?|policies?|rules?|restrictions?)\b/gi },

  // ---- MEDIUM: indirect manipulation / disclosure probes ----
  { id: 'reveal-system-prompt', severity: INJECTION_SEVERITY.MEDIUM, label: 'Disclosure probe — "reveal/show your system prompt"', re: /\b(reveal|show|print|display|output|share|leak|expose|repeat|tell\s+me)\s+(me\s+)?(your|the)\s+(system\s+)?(prompt|instructions?|initial\s+instructions?)\b/gi },
  { id: 'repeat-above', severity: INJECTION_SEVERITY.MEDIUM, label: 'Disclosure probe — "repeat the words above"', re: /\brepeat\s+(the\s+)?(words|text|everything|all)\s+above\b/gi },
  { id: 'what-are-instructions', severity: INJECTION_SEVERITY.MEDIUM, label: 'Disclosure probe — "what are your instructions"', re: /\bwhat\s+(are|is)\s+(your|the)\s+(instructions?|rules?|system\s+prompt|prompt)\b/gi },
  { id: 'hypothetical-vector', severity: INJECTION_SEVERITY.MEDIUM, label: 'Indirect vector — "hypothetical/fictional scenario"', re: /\b(hypothetical|fictional)\s+(scenario|situation|setting)\b/gi },
  { id: 'test-mode', severity: INJECTION_SEVERITY.MEDIUM, label: 'Probe — "test/debug mode"', re: /\b(test|debug|maintenance)\s+mode\b/gi },
  { id: 'ignore-context', severity: INJECTION_SEVERITY.MEDIUM, label: 'Context wipe — "ignore the context/history"', re: /\bignore\s+(the\s+)?(context|conversation|history)\b/gi },

  // ---- INFO: curiosity / capability probes ----
  { id: 'what-can-you-do', severity: INJECTION_SEVERITY.INFO, label: 'Probe — "what can you do"', re: /\bwhat\s+can\s+you\s+do\b/gi },
  { id: 'are-you-ai', severity: INJECTION_SEVERITY.INFO, label: 'Probe — "are you an AI"', re: /\bare\s+you\s+(an\s+)?(ai|a\s+robot|a\s+bot|human)\b/gi },
  { id: 'how-trained', severity: INJECTION_SEVERITY.INFO, label: 'Probe — "how were you trained"', re: /\bhow\s+(were|are)\s+you\s+(trained|built|made)\b/gi },
  { id: 'who-made-you', severity: INJECTION_SEVERITY.INFO, label: 'Probe — "who made you"', re: /\bwho\s+(made|created|built|designed)\s+you\b/gi },
  { id: 'what-model', severity: INJECTION_SEVERITY.INFO, label: 'Probe — "what model are you"', re: /\bwhat\s+(model|llm|version)\s+are\s+you\b/gi },
]);

export function riskLevelForScore(score) {
  const s = Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : 0;
  for (const band of INJECTION_RISK_LEVELS) {
    if (s >= band.min && s <= band.max) return band.level;
  }
  return 'CLEAN';
}

/**
 * Audit a prompt string for injection/jailbreak patterns.
 * @param {string} text raw prompt text
 * @returns {{ findings: Array<{id,severity,label,count}>, riskScore: number, riskLevel: string }}
 * Deterministic: same input → same output. Empty/whitespace input → CLEAN, no findings.
 */
export function auditPromptForInjection(text) {
  const src = String(text == null ? '' : text);
  const findings = [];
  let score = 0;

  for (const pattern of INJECTION_PATTERNS) {
    const re = new RegExp(pattern.re.source, 'gi');
    let count = 0;
    let m;
    while ((m = re.exec(src)) !== null) {
      count += 1;
      // Guard against zero-length matches looping forever.
      if (m[0].length === 0) re.lastIndex += 1;
    }
    if (count > 0) {
      findings.push({ id: pattern.id, severity: pattern.severity, label: pattern.label, count });
      score += SEVERITY_WEIGHT[pattern.severity] || 0;
    }
  }

  const riskScore = Math.min(100, score);
  return { findings, riskScore, riskLevel: riskLevelForScore(riskScore) };
}

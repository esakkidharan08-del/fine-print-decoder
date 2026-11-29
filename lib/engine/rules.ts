import rentalRules from "@/data/rules/rental.json";
import employmentRules from "@/data/rules/employment.json";
import termsRules from "@/data/rules/terms.json";
import loanRules from "@/data/rules/loan.json";
import commonRules from "@/data/rules/common.json";
import { getRuleCopy, interpolate } from "@/lib/content";
import { normalizeWithMap } from "./normalize";
import { parseAmount } from "./extract";
import type {
  Clause,
  DocType,
  Finding,
  NumericCheck,
  RuleSpec,
  Severity
} from "./types";
import { SEVERITY_RANK } from "./types";

export const RULE_SET_VERSION = "1.0.0";

const ALL_RULES = [
  ...(rentalRules as RuleSpec[]),
  ...(employmentRules as RuleSpec[]),
  ...(termsRules as RuleSpec[]),
  ...(loanRules as RuleSpec[]),
  ...(commonRules as RuleSpec[])
];

const patternCache = new Map<string, RegExp>();

function pattern(source: string): RegExp {
  const cached = patternCache.get(source);
  if (cached) return cached;
  const compiled = new RegExp(source, "i");
  patternCache.set(source, compiled);
  return compiled;
}

interface MatchHit {
  index: number;
  length: number;
  value: string;
}

function findAny(patterns: string[] | undefined, text: string): MatchHit | null {
  if (!patterns?.length) return null;
  for (const source of patterns) {
    const match = pattern(source).exec(text);
    if (match) {
      return { index: match.index, length: match[0].length, value: match[0] };
    }
  }
  return null;
}

function matchesAll(patterns: string[] | undefined, text: string): boolean {
  if (!patterns?.length) return true;
  return patterns.every((source) => pattern(source).test(text));
}

function matchesNone(patterns: string[] | undefined, text: string): boolean {
  if (!patterns?.length) return true;
  return patterns.every((source) => !pattern(source).test(text));
}

function compareNumber(
  value: number,
  compare: NumericCheck["compare"],
  target: number | [number, number]
): boolean {
  if (Array.isArray(target)) {
    return value >= target[0] && value <= target[1];
  }
  switch (compare) {
    case "gt":
      return value > target;
    case "gte":
      return value >= target;
    case "lt":
      return value < target;
    case "lte":
      return value <= target;
    case "between":
      return value >= target;
    default:
      return false;
  }
}

function numericValue(check: NumericCheck, text: string): number | null {
  const match = pattern(check.pattern).exec(text);
  if (!match?.[1]) return null;
  const value = parseAmount(match[1]);
  return Number.isFinite(value) ? value : null;
}

interface CustomHit {
  clauseIndex: number;
  start: number;
  end: number;
  params: Record<string, string | number>;
}

type CustomEvaluator = (clauses: Clause[], fullText: string) => CustomHit | null;

function clauseHit(
  clauses: Clause[],
  clauseIndex: number,
  match: RegExpExecArray,
  params: Record<string, string | number>
): CustomHit {
  const clause = clauses[clauseIndex];
  return {
    clauseIndex,
    start: clause.start + match.index,
    end: clause.start + match.index + match[0].length,
    params
  };
}

function findClauseMatch(
  clauses: Clause[],
  source: string | RegExp
): { clauseIndex: number; match: RegExpExecArray } | null {
  const regex = typeof source === "string" ? pattern(source) : source;
  for (let i = 0; i < clauses.length; i += 1) {
    const match = regex.exec(clauses[i].text);
    if (match) return { clauseIndex: i, match };
  }
  return null;
}

function monthsFromCapture(value: string, unit: string): number {
  const number = parseAmount(value);
  if (unit.startsWith("day")) return Math.round((number / 30) * 10) / 10;
  if (unit.startsWith("week")) return Math.round((number / 4.345) * 10) / 10;
  if (unit.startsWith("year")) return number * 12;
  return number;
}

const CUSTOM_EVALUATORS: Record<string, CustomEvaluator> = {
  "rental-notice-asymmetry": (clauses) => {
    const tenant = findClauseMatch(
      clauses,
      /tenant[^.]{0,140}?(?:notice|vacate|terminate)[^.]{0,120}?([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)/i
    );
    const tenantReverse = findClauseMatch(
      clauses,
      /([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)[^.]{0,120}?(?:notice|vacate)[^.]{0,80}?tenant/i
    );
    const tenantHit = tenant ?? tenantReverse;
    if (!tenantHit) return null;

    const tenantMonths = monthsFromCapture(
      tenantHit.match[1],
      tenantHit.match[2].toLowerCase()
    );

    const landlord = findClauseMatch(
      clauses,
      /landlord[^.]{0,140}?(?:notice|terminate|evict)[^.]{0,120}?([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)/i
    );
    const landlordReverse = findClauseMatch(
      clauses,
      /([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)[^.]{0,120}?(?:notice|terminate)[^.]{0,80}?landlord/i
    );
    const landlordHit = landlord ?? landlordReverse;
    const landlordMonths = landlordHit
      ? monthsFromCapture(landlordHit.match[1], landlordHit.match[2].toLowerCase())
      : null;

    const hasNoLandlordNotice = /landlord[^.]{0,100}(?:at any time|without notice|immediately|sole discretion)/i.test(
      clauses.map((clause) => clause.text).join(" ")
    );

    if (landlordMonths !== null && tenantMonths <= landlordMonths) return null;
    if (landlordMonths === null && !hasNoLandlordNotice) return null;

    return clauseHit(clauses, tenantHit.clauseIndex, tenantHit.match, {
      tenantMonths,
      landlordMonths: landlordMonths ?? "none"
    });
  },
  "employment-bond": (clauses) => {
    const hit = findClauseMatch(
      clauses,
      /(?:service\s+bond|training\s+cost|bond\s+amount|minimum\s+service|recover(?:y)?\s+of\s+training)/i
    );
    if (!hit) return null;

    const clauseText = clauses[hit.clauseIndex].text;
    const monthsMatch = /([0-9]+(?:\.[0-9]+)?)\s*(months?|years?)/i.exec(clauseText);
    const months = monthsMatch
      ? monthsFromCapture(monthsMatch[1], monthsMatch[2].toLowerCase())
      : null;
    const amountMatch = /(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i.exec(
      clauseText
    );
    const amount = amountMatch ? parseAmount(amountMatch[1]) : null;
    const harsh =
      /non-refundable|forfeit|entire\s+amount|original\s+documents|no\s+proportionate/i.test(
        clauseText
      );

    if ((months !== null && months >= 12) || harsh || (amount !== null && amount >= 100000)) {
      return clauseHit(clauses, hit.clauseIndex, hit.match, {
        months: months ?? "not stated",
        amount: amount ?? "not stated"
      });
    }
    return null;
  },
  "employment-noncompete": (clauses) => {
    const hit = findClauseMatch(clauses, /non[-\s]?compete|non[-\s]?solicit|restraint\s+of\s+trade/i);
    if (!hit) return null;

    const clauseText = clauses[hit.clauseIndex].text;
    const monthsMatch = /([0-9]+(?:\.[0-9]+)?)\s*(months?|years?)/i.exec(clauseText);
    const months = monthsMatch
      ? monthsFromCapture(monthsMatch[1], monthsMatch[2].toLowerCase())
      : null;
    const broad = /anywhere|worldwide|any\s+competitor|all\s+of\s+india|any\s+business|any\s+city|entire\s+industry|during\s+and\s+after/i.test(
      clauseText
    );

    if ((months !== null && months > 12) || broad) {
      return clauseHit(clauses, hit.clauseIndex, hit.match, {
        months: months ?? "not stated"
      });
    }
    return null;
  },
  "employment-variable-pay": (clauses) => {
    const hit = findClauseMatch(
      clauses,
      /variable\s+pay|performance\s+(?:pay|bonus)|incentive|bonus|stock\s+options/i
    );
    if (!hit) return null;

    const clauseText = clauses[hit.clauseIndex].text;
    const percentMatch = /([0-9]+(?:\.[0-9]+)?)\s*%/.exec(clauseText);
    const percent = percentMatch ? parseAmount(percentMatch[1]) : null;
    const discretionary =
      /sole\s+discretion|not\s+guaranteed|may\s+be\s+modified|subject\s+to\s+performance|company\s+may\s+change|no\s+entitlement/i.test(
        clauseText
      );

    if ((percent !== null && percent >= 20) || discretionary) {
      return clauseHit(clauses, hit.clauseIndex, hit.match, {
        percent: percent ?? "not stated"
      });
    }
    return null;
  },
  "employment-fnf": (clauses) => {
    const hit = findClauseMatch(clauses, /full\s+(?:and|&)\s+final|fnf|final\s+settlement/i);
    if (!hit) return null;

    const clauseText = clauses[hit.clauseIndex].text;
    const daysMatch = /([0-9]+)\s*days?/i.exec(clauseText);
    const days = daysMatch ? parseAmount(daysMatch[1]) : null;
    const conditional =
      /subject\s+to|after\s+(?:completion|clearance)|at\s+the\s+(?:company'?s\s+)?discretion|until\s+all/i.test(
        clauseText
      );

    if ((days !== null && days > 45) || conditional) {
      return clauseHit(clauses, hit.clauseIndex, hit.match, {
        days: days ?? "not stated"
      });
    }
    return null;
  },
  "rental-lockin": (clauses) => {
    const hit = findClauseMatch(clauses, /lock[-\s]?in|early\s+(?:exit|termination)|premature\s+termination|break(?:ing)?\s+the\s+lease/i);
    if (!hit) return null;

    const clauseText = clauses[hit.clauseIndex].text;
    const monthsMatch = /([0-9]+(?:\.[0-9]+)?)\s*months?/i.exec(clauseText);
    const months = monthsMatch ? parseAmount(monthsMatch[1]) : null;
    const penalty = /penalty|forfeit|payable|liable|deduct/i.test(clauseText);

    if ((months !== null && months > 6) || penalty) {
      return clauseHit(clauses, hit.clauseIndex, hit.match, {
        months: months ?? "not stated"
      });
    }
    return null;
  }
};

function buildFinding(
  rule: RuleSpec,
  clause: Clause | null,
  span: { start: number; end: number } | null,
  matchedText: string,
  params: Record<string, string | number>
): Finding {
  const copy = getRuleCopy(rule.id, "en");
  return {
    ruleId: rule.id,
    family: rule.family,
    severity: rule.severity,
    weight: rule.weight,
    kind: clause ? "present" : "missing",
    clauseId: clause?.id ?? null,
    clauseIndex: clause?.index ?? null,
    matchedText,
    span,
    explanation: interpolate(copy.plain, params),
    why: interpolate(copy.why, params),
    ask: interpolate(copy.ask, params),
    playbookId: rule.playbookId,
    params,
    legalNote: Boolean(rule.legalNote)
  };
}

function evaluatePresentRule(rule: RuleSpec, clause: Clause): Finding | null {
  const normalized = normalizeWithMap(clause.text);
  const text = normalized.text;

  if (rule.excludeIfAny?.some((source) => pattern(source).test(text))) return null;
  if (!matchesAll(rule.match?.allOf, text)) return null;
  if (!matchesNone(rule.match?.noneOf, text)) return null;

  const anyHit = findAny(rule.match?.anyOf, text);
  if (rule.match?.anyOf?.length && !anyHit) return null;

  let params: Record<string, string | number> = {};
  let hitIndex = anyHit?.index ?? 0;
  let hitLength = anyHit?.length ?? 0;

  if (rule.numeric) {
    const value = numericValue(rule.numeric, clause.text);
    if (value === null) return null;
    if (!compareNumber(value, rule.numeric.compare, rule.numeric.value)) return null;
    params = {
      value,
      unit: rule.numeric.label ?? rule.numeric.extract
    };
    if (!anyHit) {
      const numericMatch = pattern(rule.numeric.pattern).exec(clause.text);
      if (numericMatch) {
        hitIndex = numericMatch.index;
        hitLength = numericMatch[0].length;
      }
    }
  }

  if (rule.match?.anyOf?.length === 0 && !rule.numeric) return null;
  if (!anyHit && !rule.numeric) return null;

  if (rule.evaluator) return null;

  const normalizedStart = hitIndex;
  const normalizedEnd = hitIndex + hitLength;
  const originalStart =
    normalized.map[normalizedStart] !== undefined
      ? normalized.map[normalizedStart]
      : 0;
  const originalEnd =
    normalizedEnd > 0 && normalized.map[normalizedEnd - 1] !== undefined
      ? normalized.map[normalizedEnd - 1] + 1
      : originalStart + hitLength;

  const span = {
    start: clause.start + originalStart,
    end: clause.start + originalEnd
  };
  const matchedText = clause.text.slice(originalStart, originalEnd);

  return buildFinding(rule, clause, span, matchedText, params);
}

function evaluateCustomRule(rule: RuleSpec, clauses: Clause[]): Finding | null {
  const evaluator = rule.evaluator ? CUSTOM_EVALUATORS[rule.evaluator] : null;
  if (!evaluator) return null;
  const hit = evaluator(clauses, clauses.map((clause) => clause.text).join("\n"));
  if (!hit) return null;
  const clause = clauses[hit.clauseIndex];
  const matchedText = clause.text.slice(hit.start - clause.start, hit.end - clause.start);
  return buildFinding(rule, clause, { start: hit.start, end: hit.end }, matchedText, hit.params);
}

function evaluateMissingRule(rule: RuleSpec, fullText: string): Finding | null {
  const normalized = normalizeWithMap(fullText).text;
  if (rule.requiresAny?.length && !rule.requiresAny.some((source) => pattern(source).test(normalized))) {
    return null;
  }
  if (!rule.absent?.length) return null;
  const protectionFound = rule.absent.some((source) => pattern(source).test(normalized));
  if (protectionFound) return null;
  return buildFinding(rule, null, null, "", {});
}

export function evaluateRules(
  fullText: string,
  clauses: Clause[],
  documentType: DocType
): Finding[] {
  const findings: Finding[] = [];
  const seen = new Set<string>();
  const rules = ALL_RULES.filter(
    (rule) => rule.docTypes.includes(documentType) || rule.docTypes.length === 0
  );

  for (const rule of rules) {
    if (rule.kind === "missing") {
      const finding = evaluateMissingRule(rule, fullText);
      if (finding && !seen.has(finding.ruleId)) {
        seen.add(finding.ruleId);
        findings.push(finding);
      }
      continue;
    }

    if (rule.evaluator) {
      const finding = evaluateCustomRule(rule, clauses);
      if (finding && !seen.has(finding.ruleId)) {
        seen.add(finding.ruleId);
        findings.push(finding);
      }
      continue;
    }

    for (const clause of clauses) {
      const finding = evaluatePresentRule(rule, clause);
      if (finding) {
        const key = `${finding.ruleId}:${finding.clauseId}`;
        if (!seen.has(key)) {
          seen.add(key);
          findings.push(finding);
        }
        break;
      }
    }
  }

  return findings.sort((a, b) => {
    const severity = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (severity !== 0) return severity;
    if (a.clauseIndex === null && b.clauseIndex !== null) return 1;
    if (b.clauseIndex === null && a.clauseIndex !== null) return -1;
    return (a.clauseIndex ?? 0) - (b.clauseIndex ?? 0) || b.weight - a.weight;
  });
}

export function getRulesForType(documentType: DocType): RuleSpec[] {
  return ALL_RULES.filter(
    (rule) => rule.docTypes.includes(documentType) || rule.docTypes.length === 0
  );
}

export function getRule(ruleId: string): RuleSpec | undefined {
  return ALL_RULES.find((rule) => rule.id === ruleId);
}

export function severityLabel(severity: Severity): string {
  switch (severity) {
    case "critical":
      return "Critical";
    case "high":
      return "High";
    case "caution":
      return "Caution";
    default:
      return "Note";
  }
}

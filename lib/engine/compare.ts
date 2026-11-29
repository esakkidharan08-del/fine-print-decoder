import { similarity } from "./normalize";
import { SEVERITY_RANK, type Clause, type ClauseChange, type CompareResult, type Severity } from "./types";
import type { Analysis } from "./types";

const MATCH_THRESHOLD = 0.34;

function worstSeverity(analysis: Analysis, clauseId: string): Severity | null {
  const related = [...analysis.findings, ...analysis.missing].filter(
    (finding) => finding.clauseId === clauseId
  );
  if (related.length === 0) return null;
  return related.reduce<Severity>((worst, finding) => {
    return SEVERITY_RANK[finding.severity] > SEVERITY_RANK[worst] ? finding.severity : worst;
  }, "info");
}

function ruleIds(analysis: Analysis, clauseId: string): string[] {
  return [...analysis.findings, ...analysis.missing]
    .filter((finding) => finding.clauseId === clauseId)
    .map((finding) => finding.ruleId);
}

function direction(
  before: Clause | null,
  after: Clause | null,
  beforeSeverity: Severity | null,
  afterSeverity: Severity | null
): ClauseChange["direction"] {
  if (!before && after) return "added";
  if (before && !after) return "removed";
  const left = beforeSeverity ? SEVERITY_RANK[beforeSeverity] : -1;
  const right = afterSeverity ? SEVERITY_RANK[afterSeverity] : -1;
  if (right < left) return "improved";
  if (right > left) return "worsened";
  return "neutral";
}

function matchClauses(before: Clause[], after: Clause[]): Array<{ before: Clause | null; after: Clause | null; score: number }> {
  const usedAfter = new Set<number>();
  const pairs: Array<{ before: Clause | null; after: Clause | null; score: number }> = [];

  for (const left of before) {
    let bestIndex = -1;
    let bestScore = 0;
    for (let i = 0; i < after.length; i += 1) {
      if (usedAfter.has(i)) continue;
      const score = similarity(left.text, after[i].text);
      if (score > bestScore) {
        bestScore = score;
        bestIndex = i;
      }
    }
    if (bestIndex >= 0 && bestScore >= MATCH_THRESHOLD) {
      usedAfter.add(bestIndex);
      pairs.push({ before: left, after: after[bestIndex], score: bestScore });
    } else {
      pairs.push({ before: left, after: null, score: 0 });
    }
  }

  for (let i = 0; i < after.length; i += 1) {
    if (!usedAfter.has(i)) pairs.push({ before: null, after: after[i], score: 0 });
  }

  return pairs;
}

export function compareAnalyses(before: Analysis, after: Analysis): CompareResult {
  const pairs = matchClauses(before.clauses, after.clauses);
  const changes: ClauseChange[] = pairs.map((pair) => {
    const beforeId = pair.before?.id ?? "";
    const afterId = pair.after?.id ?? "";
    const beforeSeverity = pair.before ? worstSeverity(before, beforeId) : null;
    const afterSeverity = pair.after ? worstSeverity(after, afterId) : null;
    return {
      clauseId: pair.after?.id ?? pair.before?.id ?? "",
      before: pair.before,
      after: pair.after,
      similarity: pair.score,
      direction: direction(pair.before, pair.after, beforeSeverity, afterSeverity),
      beforeRules: pair.before ? ruleIds(before, beforeId) : [],
      afterRules: pair.after ? ruleIds(after, afterId) : [],
      beforeSeverity,
      afterSeverity
    };
  });

  const summary = {
    improved: changes.filter((change) => change.direction === "improved").length,
    worsened: changes.filter((change) => change.direction === "worsened").length,
    added: changes.filter((change) => change.direction === "added").length,
    removed: changes.filter((change) => change.direction === "removed").length,
    unchanged: changes.filter((change) => change.direction === "neutral").length
  };

  return {
    before,
    after,
    scoreDelta: after.score - before.score,
    bandBefore: before.band,
    bandAfter: after.band,
    changes,
    summary
  };
}

export function meaningfulChanges(result: CompareResult): ClauseChange[] {
  return result.changes.filter((change) => change.direction !== "neutral");
}

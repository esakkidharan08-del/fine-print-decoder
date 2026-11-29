import type {
  Analysis,
  Band,
  Confidence,
  ConfidenceLevel,
  Finding,
  Severity
} from "./types";
import { bandForScore, SEVERITY_RANK } from "./types";

const MAX_DEDUCTION = 100;
const CRITICAL_CAP = 42;

export interface ScoreResult {
  score: number;
  band: Band;
  confidence: Confidence;
  dealBreakers: Finding[];
  counts: Record<Severity, number>;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function emptyCounts(): Record<Severity, number> {
  return { info: 0, caution: 0, high: 0, critical: 0 };
}

export function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    const rank = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    if (rank !== 0) return rank;
    if (a.kind !== b.kind) return a.kind === "present" ? -1 : 1;
    return b.weight - a.weight || (a.clauseIndex ?? 999) - (b.clauseIndex ?? 999);
  });
}

export function pickDealBreakers(findings: Finding[]): Finding[] {
  const sorted = sortFindings(findings);
  const picked: Finding[] = [];
  const families = new Set<string>();

  for (const finding of sorted) {
    if (SEVERITY_RANK[finding.severity] < 1) continue;
    if (families.has(finding.family)) continue;
    families.add(finding.family);
    picked.push(finding);
    if (picked.length === 3) break;
  }

  for (const finding of sorted) {
    if (picked.length >= 3) break;
    if (SEVERITY_RANK[finding.severity] < 1) continue;
    if (!picked.some((item) => item.ruleId === finding.ruleId)) picked.push(finding);
  }

  return picked;
}

function confidenceFor(
  text: string,
  clauseCount: number,
  numericCount: number,
  typeConfidence: ConfidenceLevel,
  findingCount: number
): Confidence {
  const reasons: string[] = [];
  let points = 0;

  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words >= 500) points += 2;
  else if (words >= 180) points += 1;
  else reasons.push("The document is short, so some protections may not be visible.");

  if (clauseCount >= 8) points += 2;
  else if (clauseCount >= 4) points += 1;
  else reasons.push("Few separate clauses were found, so the reading is less reliable.");

  if (numericCount >= 4) points += 1;
  else reasons.push("Few amounts or durations were found in the text.");

  if (typeConfidence === "high") points += 2;
  else if (typeConfidence === "medium") points += 1;
  else reasons.push("The document type was hard to identify from keyword cues.");

  if (findingCount >= 3) points += 1;

  const level: ConfidenceLevel = points >= 6 ? "high" : points >= 3 ? "medium" : "low";
  if (level === "high") reasons.push("Enough structure and detail were present for a steadier reading.");
  if (level === "medium") reasons.push("The reading is useful, but a full document may reveal more.");

  return { level, reasons };
}

export function scoreAnalysis(
  text: string,
  findings: Finding[],
  clauseCount: number,
  numericCount: number,
  typeConfidence: ConfidenceLevel
): ScoreResult {
  const counts = emptyCounts();
  for (const finding of findings) counts[finding.severity] += 1;

  const deduction = findings.reduce((total, finding) => {
    const multiplier = finding.kind === "missing" ? 0.7 : 1;
    return total + finding.weight * multiplier;
  }, 0);

  let score = clamp(Math.round(100 - Math.min(MAX_DEDUCTION, deduction)), 0, 100);
  let band = bandForScore(score);

  if (counts.critical > 0) {
    score = Math.min(score, CRITICAL_CAP - (counts.critical - 1) * 3);
    score = clamp(score, 0, 100);
    band = "one-sided";
  }

  return {
    score,
    band,
    confidence: confidenceFor(text, clauseCount, numericCount, typeConfidence, findings.length),
    dealBreakers: pickDealBreakers(findings),
    counts
  };
}

export function scoreFromAnalysis(analysis: Analysis): ScoreResult {
  return scoreAnalysis(
    analysis.clauses.map((clause) => clause.text).join("\n\n"),
    [...analysis.findings, ...analysis.missing],
    analysis.clauses.length,
    analysis.numericFacts.length,
    analysis.typeConfidence
  );
}

export function bandLabel(band: Band, locale: "en" | "ta" | "hi" = "en"): string {
  const labels: Record<"en" | "ta" | "hi", Record<Band, string>> = {
    en: {
      balanced: "Looks Balanced",
      negotiate: "Negotiate These",
      "one-sided": "One-Sided: Think Twice"
    },
    ta: {
      balanced: "சமநிலையாக தெரிகிறது",
      negotiate: "இவற்றை பேசி மாற்றுங்கள்",
      "one-sided": "ஒருதலைப்பட்சம்: மீண்டும் யோசிக்கவும்"
    },
    hi: {
      balanced: "संतुलित लगता है",
      negotiate: "इन बातों पर बातचीत करें",
      "one-sided": "एकतरफ़ा: दोबारा सोचें"
    }
  };
  return labels[locale][band];
}

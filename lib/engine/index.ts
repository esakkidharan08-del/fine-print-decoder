import { detectDocumentType } from "./detect";
import { extractEconomics, extractNumericFacts } from "./extract";
import { evaluateRules, RULE_SET_VERSION } from "./rules";
import { scoreAnalysis } from "./score";
import { segmentClauses } from "./segment";
import type { Analysis, AnalysisOptions, DocType, Finding } from "./types";

const EMPTY_ANALYSIS_TEXT = "No document text was provided.";

export function analyzeText(input: string, options: AnalysisOptions = {}): Analysis {
  const text = input.trim() ? input : EMPTY_ANALYSIS_TEXT;
  const clauses = segmentClauses(text);
  const detected = detectDocumentType(text);
  const documentType: DocType = options.documentType && options.documentType !== "auto"
    ? options.documentType
    : detected.type;
  const allFindings = evaluateRules(text, clauses, documentType);
  const findings: Finding[] = allFindings.filter((finding) => finding.kind === "present");
  const missing: Finding[] = allFindings.filter((finding) => finding.kind === "missing");
  const numericFacts = extractNumericFacts(text);
  const scored = scoreAnalysis(
    text,
    allFindings,
    clauses.length,
    numericFacts.length,
    detected.confidence
  );

  return {
    documentType,
    detectedType: detected.type,
    typeConfidence: detected.confidence,
    typeScores: detected.scores,
    clauses,
    findings,
    missing,
    score: scored.score,
    band: scored.band,
    confidence: scored.confidence,
    dealBreakers: scored.dealBreakers,
    economics: extractEconomics(text, documentType),
    counts: scored.counts,
    wordCount: text.trim().split(/\s+/).filter(Boolean).length,
    charCount: text.length,
    numericFacts,
    ruleSetVersion: RULE_SET_VERSION,
    source: options.source ?? "text"
  };
}

export { analyzeText as analyzeDocument };
export { bandForScore, BAND_LABEL, SEVERITY_RANK } from "./types";
export { buildExitCost, costSeries, formatMoney } from "./cost";
export { compareAnalyses, meaningfulChanges } from "./compare";
export { rewriteClause, rewriteDocument } from "./rewrite";
export { detectDocumentType } from "./detect";
export { segmentClauses } from "./segment";
export { extractEconomics, extractNumericFacts } from "./extract";
export { getRule, getRulesForType, severityLabel } from "./rules";
export * from "./types";

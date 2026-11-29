export const DOC_TYPES = ["rental", "employment", "terms", "loan"] as const;
export type DocType = (typeof DOC_TYPES)[number];
export type DocumentTypeChoice = DocType | "auto";

export const SEVERITIES = ["info", "caution", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export type Band = "balanced" | "negotiate" | "one-sided";
export type ConfidenceLevel = "high" | "medium" | "low";
export type Locale = "en" | "ta" | "hi";

export interface Clause {
  id: string;
  index: number;
  heading: string | null;
  headingEnd: number | null;
  text: string;
  start: number;
  end: number;
}

export type NumericKind = "money" | "percent" | "months" | "days" | "date";

export interface NumericFact {
  kind: NumericKind;
  value: number;
  unit: string;
  raw: string;
  start: number;
  end: number;
  currency?: string;
}

export interface Finding {
  ruleId: string;
  family: string;
  severity: Severity;
  weight: number;
  kind: "present" | "missing";
  clauseId: string | null;
  clauseIndex: number | null;
  matchedText: string;
  span: { start: number; end: number } | null;
  explanation: string;
  why: string;
  ask: string;
  playbookId: string;
  params: Record<string, string | number>;
  legalNote: boolean;
}

export interface Economics {
  currency: string | null;
  basis: DocType;
  monthlyRent: number | null;
  depositAmount: number | null;
  depositMonths: number | null;
  lockInMonths: number | null;
  noticeMonths: number | null;
  penaltyMonths: number | null;
  penaltyAmount: number | null;
  paintingFee: number | null;
  bondAmount: number | null;
  bondMonths: number | null;
  monthlySalary: number | null;
  annualSalary: number | null;
  variablePayPercent: number | null;
  variablePayAmount: number | null;
  probationMonths: number | null;
  subscriptionFee: number | null;
  annualPrepaid: boolean;
  terminationFee: number | null;
  loanPrincipal: number | null;
  prepaymentPercent: number | null;
  assumptionKeys: string[];
}

export interface CostLine {
  key: string;
  amount: number;
  kind: "forfeit" | "at-risk" | "recoverable";
  detailKey?: string;
}

export interface ExitCost {
  available: boolean;
  month: number;
  total: number;
  lines: CostLine[];
  currency: string | null;
  basis: DocType;
  reasonKey: string | null;
}

export interface Confidence {
  level: ConfidenceLevel;
  reasons: string[];
}

export interface Analysis {
  documentType: DocType;
  detectedType: DocType;
  typeConfidence: ConfidenceLevel;
  typeScores: Record<DocType, number>;
  clauses: Clause[];
  findings: Finding[];
  missing: Finding[];
  score: number;
  band: Band;
  confidence: Confidence;
  dealBreakers: Finding[];
  economics: Economics;
  counts: Record<Severity, number>;
  wordCount: number;
  charCount: number;
  numericFacts: NumericFact[];
  ruleSetVersion: string;
  source: "text" | "pdf" | "docx" | "ocr";
}

export interface AnalysisOptions {
  documentType?: DocumentTypeChoice;
  source?: Analysis["source"];
}

export interface NumericCheck {
  extract: "months" | "days" | "percent" | "money";
  pattern: string;
  compare: "gt" | "gte" | "lt" | "lte" | "between";
  value: number | [number, number];
  required?: boolean;
  label?: string;
}

export interface RuleSpec {
  id: string;
  docTypes: DocType[];
  family: string;
  severity: Severity;
  weight: number;
  playbookId: string;
  kind: "present" | "missing";
  match?: {
    anyOf?: string[];
    allOf?: string[];
    noneOf?: string[];
  };
  numeric?: NumericCheck;
  excludeIfAny?: string[];
  requiresAny?: string[];
  absent?: string[];
  evaluator?: string;
  evaluatorParams?: Record<string, string | number>;
  legalNote?: boolean;
  note?: string;
}

export interface RuleCopyEntry {
  en: RuleCopy;
  ta: RuleCopy;
  hi: RuleCopy;
}

export interface RuleCopy {
  title: string;
  plain: string;
  why: string;
  ask: string;
}

export interface PlaybookCopy {
  title: string;
  subtitle: string;
  how: string;
  spot: string;
  counter: string;
}

export interface Playbook {
  id: string;
  slug: string;
  docTypes: DocType[];
  severity: Severity;
  relatedRules: string[];
  example: string;
  copy: Record<Locale, PlaybookCopy>;
  reviewStatus?: string;
}

export interface ClauseChange {
  clauseId: string;
  before: Clause | null;
  after: Clause | null;
  similarity: number;
  direction: "improved" | "worsened" | "neutral" | "added" | "removed";
  beforeRules: string[];
  afterRules: string[];
  beforeSeverity: Severity | null;
  afterSeverity: Severity | null;
}

export interface CompareResult {
  before: Analysis;
  after: Analysis;
  scoreDelta: number;
  bandBefore: Band;
  bandAfter: Band;
  changes: ClauseChange[];
  summary: {
    improved: number;
    worsened: number;
    added: number;
    removed: number;
    unchanged: number;
  };
}

export const SEVERITY_RANK: Record<Severity, number> = {
  info: 0,
  caution: 1,
  high: 2,
  critical: 3
};

export const BAND_LABEL: Record<Band, string> = {
  balanced: "Looks Balanced",
  negotiate: "Negotiate These",
  "one-sided": "One-Sided: Think Twice"
};

export function bandForScore(score: number): Band {
  if (score >= 75) return "balanced";
  if (score >= 45) return "negotiate";
  return "one-sided";
}

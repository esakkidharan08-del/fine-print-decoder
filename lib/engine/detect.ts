import type { ConfidenceLevel, DocType } from "./types";
import { normalize } from "./normalize";

const KEYWORDS: Record<DocType, Array<[string, number]>> = {
  rental: [
    ["landlord", 3],
    ["tenant", 3],
    ["rent", 3],
    ["lease", 2],
    ["premises", 2],
    ["security deposit", 3],
    ["apartment", 1],
    ["flat", 1],
    ["eviction", 2],
    ["vacate", 1]
  ],
  employment: [
    ["employer", 3],
    ["employee", 3],
    ["salary", 2],
    ["notice period", 2],
    ["probation", 2],
    ["ctc", 2],
    ["designation", 1],
    ["appointment", 1],
    ["joining", 1],
    ["non-compete", 2],
    ["service bond", 2]
  ],
  terms: [
    ["subscription", 3],
    ["service", 2],
    ["account", 2],
    ["cancellation", 2],
    ["renewal", 2],
    ["terms and conditions", 3],
    ["user", 1],
    ["platform", 1],
    ["privacy", 1],
    ["auto-renew", 2]
  ],
  loan: [
    ["loan", 3],
    ["borrower", 3],
    ["lender", 3],
    ["interest", 2],
    ["emi", 2],
    ["repayment", 2],
    ["principal", 2],
    ["collateral", 2],
    ["prepayment", 2]
  ]
};

export interface Detection {
  type: DocType;
  confidence: ConfidenceLevel;
  scores: Record<DocType, number>;
}

export function detectDocumentType(text: string): Detection {
  const normalized = normalize(text);
  const scores = {
    rental: 0,
    employment: 0,
    terms: 0,
    loan: 0
  } as Record<DocType, number>;

  for (const [type, words] of Object.entries(KEYWORDS) as Array<
    [DocType, Array<[string, number]>]
  >) {
    for (const [word, weight] of words) {
      const matches = normalized.split(word).length - 1;
      scores[type] += matches * weight;
    }
  }

  const ranked = (Object.entries(scores) as Array<[DocType, number]>).sort(
    (a, b) => b[1] - a[1]
  );
  const [top, second] = ranked;
  const type = top[0];

  let confidence: ConfidenceLevel = "low";
  if (top[1] >= 6 && top[1] > second[1] * 1.4) confidence = "high";
  else if (top[1] >= 2 && top[1] > second[1]) confidence = "medium";

  return { type, confidence, scores };
}

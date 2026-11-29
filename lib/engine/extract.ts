import type { DocType, Economics, NumericFact } from "./types";

const MONEY_TOKEN =
  "(?:₹|rs\\.?|inr|\\$|usd|€|eur|£|gbp)\\s*([0-9][0-9,]*(?:\\.[0-9]+)?)";

export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/,/g, "").replace(/[^\d.]/g, "");
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : 0;
}

export function detectCurrency(text: string): string | null {
  const counts: Record<string, number> = {
    INR: (text.match(/₹|\brs\.?\b|\binr\b/gi) ?? []).length,
    USD: (text.match(/\$|\busd\b|\bdollars?\b/gi) ?? []).length,
    EUR: (text.match(/€|\beur\b|\beuros?\b/gi) ?? []).length,
    GBP: (text.match(/£|\bgbp\b|\bpounds?\b/gi) ?? []).length
  };
  const winner = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return winner && winner[1] > 0 ? winner[0] : null;
}

function firstMatch(pattern: RegExp, text: string): RegExpExecArray | null {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  const regex = new RegExp(pattern.source, flags);
  return regex.exec(text);
}

function captureNumber(pattern: RegExp, text: string, group = 1): number | null {
  const match = firstMatch(pattern, text);
  if (!match?.[group]) return null;
  const value = parseAmount(match[group]);
  return value > 0 ? value : null;
}

function captureText(pattern: RegExp, text: string, group = 1): string | null {
  const match = firstMatch(pattern, text);
  return match?.[group] ?? null;
}

function monthsFrom(value: number | null, unit: string | null): number | null {
  if (value === null || !unit) return null;
  const normalized = unit.toLowerCase();
  if (normalized.startsWith("day")) return Math.round((value / 30) * 10) / 10;
  if (normalized.startsWith("week")) return Math.round((value / 4.345) * 10) / 10;
  if (normalized.startsWith("year")) return value * 12;
  return value;
}

function durationNear(pattern: RegExp, text: string): number | null {
  const match = firstMatch(pattern, text);
  if (!match) return null;
  const value = parseAmount(match[1]);
  return monthsFrom(value, match[2] ?? "months");
}

function moneyNear(pattern: RegExp, text: string): number | null {
  const match = firstMatch(pattern, text);
  if (!match) return null;
  const value = parseAmount(match[1]);
  return value > 0 ? value : null;
}

function findMonthlyRent(text: string): number | null {
  const patterns = [
    /(?:monthly\s+rent|rent\s+per\s+month|rent\s+of|rent\s+is|rent\s+shall\s+be)\D{0,40}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
    /(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:per\s+month|monthly|\/\s*month|p\.m\.)/i,
    /(?:monthly\s+rent|rent\s+per\s+month)\D{0,20}?([0-9][0-9,]*(?:\.[0-9]+)?)/i
  ];

  for (const pattern of patterns) {
    const match = firstMatch(pattern, text);
    if (match) {
      const start = Math.max(0, (match.index ?? 0) - 50);
      const before = text.slice(start, match.index ?? 0).toLowerCase();
      if (before.includes("deposit")) continue;
      const value = parseAmount(match[1]);
      if (value > 0) return value;
    }
  }

  return null;
}

function findAnnualSalary(text: string): number | null {
  const lakh = firstMatch(
    /(?:ctc|annual\s+(?:salary|compensation)|per\s+annum|per\s+year)\D{0,40}?([0-9]+(?:\.[0-9]+)?)\s*(?:lpa|lakhs?|lakh)/i,
    text
  );
  if (lakh) return parseAmount(lakh[1]) * 100000;

  const money = firstMatch(
    /(?:ctc|annual\s+(?:salary|compensation)|per\s+annum|per\s+year)\D{0,50}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
    text
  );
  if (money) return parseAmount(money[1]);

  return null;
}

export function extractNumericFacts(text: string): NumericFact[] {
  const facts: NumericFact[] = [];
  const seen = new Set<string>();

  const push = (fact: NumericFact) => {
    const key = `${fact.kind}:${fact.start}:${fact.end}`;
    if (seen.has(key)) return;
    seen.add(key);
    facts.push(fact);
  };

  const moneyRegex =
    /(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)|([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:rupees?|inr|dollars?|usd|euros?|eur|pounds?|gbp)/gi;
  let match: RegExpExecArray | null;
  while ((match = moneyRegex.exec(text)) !== null) {
    const raw = match[0];
    const value = parseAmount(match[1] ?? match[2]);
    if (value > 0) {
      push({
        kind: "money",
        value,
        unit: detectCurrency(raw) ?? "money",
        raw,
        start: match.index,
        end: match.index + raw.length,
        currency: detectCurrency(raw) ?? undefined
      });
    }
  }

  const percentRegex = /([0-9]+(?:\.[0-9]+)?)\s*%/g;
  while ((match = percentRegex.exec(text)) !== null) {
    push({
      kind: "percent",
      value: parseAmount(match[1]),
      unit: "percent",
      raw: match[0],
      start: match.index,
      end: match.index + match[0].length
    });
  }

  const durationRegex =
    /([0-9]+(?:\.[0-9]+)?)\s*(calendar\s+)?(days?|weeks?|months?|years?)/gi;
  while ((match = durationRegex.exec(text)) !== null) {
    const unit = match[3].toLowerCase();
    const value = parseAmount(match[1]);
    push({
      kind: unit.startsWith("day") ? "days" : "months",
      value,
      unit,
      raw: match[0],
      start: match.index,
      end: match.index + match[0].length
    });
  }

  const dateRegex =
    /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|\d{4}-\d{2}-\d{2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2},?\s+\d{4})\b/gi;
  while ((match = dateRegex.exec(text)) !== null) {
    push({
      kind: "date",
      value: 0,
      unit: "date",
      raw: match[0],
      start: match.index,
      end: match.index + match[0].length
    });
  }

  return facts.sort((a, b) => a.start - b.start);
}

export function extractEconomics(text: string, basis: DocType): Economics {
  const currency = detectCurrency(text);
  const assumptionKeys: string[] = ["estimate_only"];

  let monthlyRent: number | null = null;
  let depositMonths: number | null = null;
  let depositAmount: number | null = null;
  let lockInMonths: number | null = null;
  let noticeMonths: number | null = null;
  let penaltyMonths: number | null = null;
  let penaltyAmount: number | null = null;
  let paintingFee: number | null = null;
  let monthlySalary: number | null = null;
  let annualSalary: number | null = null;
  let variablePayPercent: number | null = null;
  let variablePayAmount: number | null = null;
  let probationMonths: number | null = null;
  let bondMonths: number | null = null;
  let bondAmount: number | null = null;
  let subscriptionFee: number | null = null;
  let annualPrepaid = false;
  let terminationFee: number | null = null;
  let loanPrincipal: number | null = null;
  let prepaymentPercent: number | null = null;

  if (basis === "rental") {
    monthlyRent = findMonthlyRent(text);
    depositMonths =
      durationNear(/deposit[^.]{0,120}?([0-9]+(?:\.[0-9]+)?)\s*(months?|month'?s?)/i, text) ??
      durationNear(/([0-9]+(?:\.[0-9]+)?)\s*(months?|month'?s?)[^.]{0,50}?deposit/i, text);
    depositAmount =
      moneyNear(/deposit[^.]{0,120}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i, text) ??
      moneyNear(/(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)[^.]{0,60}?deposit/i, text);
    lockInMonths =
      durationNear(/lock[-\s]?in[^.]{0,100}?([0-9]+(?:\.[0-9]+)?)\s*(months?|month'?s?)/i, text) ??
      durationNear(/([0-9]+(?:\.[0-9]+)?)\s*(months?|month'?s?)[^.]{0,60}?lock[-\s]?in/i, text);
    noticeMonths =
      durationNear(/notice[^.]{0,100}?([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)/i, text) ??
      durationNear(/([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)[^.]{0,70}?notice/i, text);
    penaltyMonths = durationNear(
      /(?:penalty|early\s+exit|early\s+termination|premature\s+termination|break(?:ing)?\s+the\s+lease)[^.]{0,120}?([0-9]+(?:\.[0-9]+)?)\s*(months?|month'?s?)/i,
      text
    );
    penaltyAmount = moneyNear(
      /(?:penalty|early\s+exit|early\s+termination|premature\s+termination|break(?:ing)?\s+the\s+lease)[^.]{0,140}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
      text
    );
    paintingFee = moneyNear(
      /(?:painting|cleaning|repainting)[^.]{0,140}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
      text
    );

    if (!monthlyRent && depositAmount && depositMonths) {
      monthlyRent = depositAmount / depositMonths;
      assumptionKeys.push("rent_from_deposit");
    }
    if (!depositAmount && monthlyRent && depositMonths) {
      depositAmount = monthlyRent * depositMonths;
      assumptionKeys.push("deposit_from_rent");
    }
    if (depositAmount) assumptionKeys.push("deposit_at_risk");
    if (penaltyMonths && monthlyRent) assumptionKeys.push("penalty_from_months");
    if (noticeMonths) assumptionKeys.push("notice_assumed_unserved");
  } else if (basis === "employment") {
    annualSalary = findAnnualSalary(text);
    const monthlySalaryMatch = firstMatch(
      /(?:monthly\s+(?:salary|pay|compensation)|salary|stipend)\D{0,60}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
      text
    );
    monthlySalary = monthlySalaryMatch ? parseAmount(monthlySalaryMatch[1]) : null;
    bondMonths = durationNear(
      /(?:bond|minimum\s+service|service\s+agreement)[^.]{0,120}?([0-9]+(?:\.[0-9]+)?)\s*(months?|years?)/i,
      text
    );
    bondAmount = moneyNear(
      /(?:bond|training\s+cost|training\s+expense|recovery)[^.]{0,140}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
      text
    );
    variablePayPercent =
      captureNumber(/(?:variable|performance|incentive|bonus)[^.]{0,100}?([0-9]+(?:\.[0-9]+)?)\s*%/i, text) ??
      captureNumber(/([0-9]+(?:\.[0-9]+)?)\s*%[^.]{0,60}?(?:variable|performance|incentive|bonus)/i, text);
    variablePayAmount = moneyNear(
      /(?:variable|performance|incentive|bonus)[^.]{0,140}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
      text
    );
    probationMonths = durationNear(
      /probation[^.]{0,100}?([0-9]+(?:\.[0-9]+)?)\s*(months?|month'?s?)/i,
      text
    );
    noticeMonths =
      durationNear(/notice[^.]{0,100}?([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)/i, text) ??
      durationNear(/([0-9]+(?:\.[0-9]+)?)\s*(months?|days?|weeks?)[^.]{0,70}?notice/i, text);

    if (!bondAmount && bondMonths && monthlySalary) {
      bondAmount = bondMonths * monthlySalary;
      assumptionKeys.push("bond_from_salary");
    }
    if (!variablePayAmount && variablePayPercent && annualSalary) {
      variablePayAmount = (annualSalary * variablePayPercent) / 100;
      assumptionKeys.push("variable_from_ctc");
    }
    if (noticeMonths) assumptionKeys.push("notice_assumed_unserved");
  } else if (basis === "terms") {
    subscriptionFee =
      moneyNear(
        /(?:monthly|annual|yearly|subscription|membership|plan)[^.]{0,80}?(?:fee|price|charge|cost)?[^.]{0,40}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
        text
      ) ??
      moneyNear(
        /(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)\s*(?:per\s+month|monthly|\/\s*month|\/\s*mo)/i,
        text
      );
    annualPrepaid = /(?:annual|yearly|per\s+year|paid\s+in\s+advance|prepaid\s+annual)/i.test(text);
    terminationFee = moneyNear(
      /(?:early\s+termination|cancellation|termination)\s+(?:fee|charge|penalty)[^.]{0,100}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
      text
    );
    if (annualPrepaid) assumptionKeys.push("annual_prepaid");
  } else {
    loanPrincipal =
      moneyNear(
        /(?:loan\s+amount|principal|sanctioned\s+amount)[^.]{0,100}?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
        text
      ) ??
      moneyNear(
        /(?:loan|borrower\s+receives)[^.]{0,80}?(?:of\s+)?(?:₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/i,
        text
      );
    prepaymentPercent = captureNumber(
      /(?:prepayment|foreclosure|pre-closure)[^.]{0,100}?([0-9]+(?:\.[0-9]+)?)\s*%/i,
      text
    );
  }

  if (!currency) assumptionKeys.push("currency_missing");

  return {
    currency,
    basis,
    monthlyRent,
    depositAmount,
    depositMonths,
    lockInMonths,
    noticeMonths,
    penaltyMonths,
    penaltyAmount,
    paintingFee,
    bondAmount,
    bondMonths,
    monthlySalary,
    annualSalary,
    variablePayPercent,
    variablePayAmount,
    probationMonths,
    subscriptionFee,
    annualPrepaid,
    terminationFee,
    loanPrincipal,
    prepaymentPercent,
    assumptionKeys
  };
}

export function firstSentence(text: string): string {
  const match = text.match(/[^.!?]+[.!?]/);
  return (match?.[0] ?? text).trim();
}

export function excerpt(text: string, max = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, Math.max(0, lastSpace))}...`;
}

export function captureMoneyToken(text: string): string | null {
  return captureText(new RegExp(MONEY_TOKEN, "i"), text);
}

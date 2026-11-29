import type { CostLine, DocType, Economics, ExitCost } from "./types";

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function pushLine(lines: CostLine[], key: string, amount: number, kind: CostLine["kind"], detailKey?: string) {
  if (amount > 0) lines.push({ key, amount: round(amount), kind, detailKey });
}

export function buildExitCost(
  economics: Economics,
  month: number,
  basis: DocType
): ExitCost {
  const monthIndex = Math.max(1, Math.min(24, Math.round(month)));
  const lines: CostLine[] = [];
  let reasonKey: string | null = null;

  if (basis === "rental") {
    const rent = economics.monthlyRent ?? 0;
    const deposit = economics.depositAmount ?? 0;

    pushLine(lines, "deposit", deposit, "at-risk", "depositDetail");
    if (economics.penaltyAmount) {
      pushLine(lines, "earlyExitPenalty", economics.penaltyAmount, "forfeit", "penaltyDetail");
    } else if (economics.penaltyMonths && rent) {
      pushLine(lines, "earlyExitPenalty", economics.penaltyMonths * rent, "forfeit", "penaltyDetail");
    } else if (economics.lockInMonths && monthIndex <= economics.lockInMonths && rent) {
      pushLine(lines, "lockInRent", rent, "forfeit", "lockInDetail");
    }

    if (economics.noticeMonths && rent) {
      pushLine(lines, "unservedNotice", economics.noticeMonths * rent, "at-risk", "noticeDetail");
    }
    if (economics.paintingFee) {
      pushLine(lines, "exitCharges", economics.paintingFee, "forfeit", "exitDetail");
    }
    if (deposit && (!economics.lockInMonths || monthIndex > economics.lockInMonths)) {
      pushLine(lines, "recoverableDeposit", deposit, "recoverable", "recoverableDetail");
    }
    reasonKey = economics.lockInMonths && monthIndex <= economics.lockInMonths
      ? "withinLockIn"
      : "afterLockIn";
  } else if (basis === "employment") {
    const salary = economics.monthlySalary ?? (economics.annualSalary ? economics.annualSalary / 12 : 0);

    if (economics.bondAmount) {
      let bondAtRisk = economics.bondAmount;
      if (economics.bondMonths && economics.bondMonths > 0) {
        bondAtRisk = economics.bondAmount * Math.max(0, 1 - monthIndex / economics.bondMonths);
      }
      pushLine(lines, "bondRecovery", bondAtRisk, "forfeit", "bondDetail");
    }
    if (economics.noticeMonths && salary) {
      pushLine(lines, "unpaidNotice", economics.noticeMonths * salary, "at-risk", "unpaidNoticeDetail");
    }
    if (economics.variablePayAmount) {
      pushLine(lines, "variablePay", economics.variablePayAmount, "at-risk", "variableDetail");
    }
    reasonKey = economics.bondMonths && monthIndex < economics.bondMonths ? "insideBond" : "afterBond";
  } else if (basis === "terms") {
    if (economics.annualPrepaid && economics.subscriptionFee) {
      const remaining = economics.subscriptionFee * Math.max(0, 12 - monthIndex) / 12;
      pushLine(lines, "unusedPrepaid", remaining, "at-risk", "prepaidDetail");
    }
    if (economics.subscriptionFee && !economics.annualPrepaid) {
      pushLine(lines, "nextCharge", economics.subscriptionFee, "at-risk", "nextChargeDetail");
    }
    if (economics.terminationFee) {
      pushLine(lines, "terminationFee", economics.terminationFee, "forfeit", "terminationDetail");
    }
    reasonKey = economics.annualPrepaid ? "prepaidYear" : "monthlyPlan";
  } else {
    const principal = economics.loanPrincipal ?? 0;
    if (principal && economics.prepaymentPercent) {
      const charge = principal * economics.prepaymentPercent / 100;
      pushLine(lines, "prepaymentFee", charge, "forfeit", "prepaymentDetail");
    }
    if (economics.terminationFee) {
      pushLine(lines, "processingFee", economics.terminationFee, "forfeit", "terminationDetail");
    }
    reasonKey = "loanExit";
  }

  const total = round(
    lines.reduce((sum, line) => sum + (line.kind === "recoverable" ? 0 : line.amount), 0)
  );

  return {
    available: lines.length > 0,
    month: monthIndex,
    total,
    lines,
    currency: economics.currency,
    basis,
    reasonKey
  };
}

export function costSeries(
  economics: Economics,
  basis: DocType,
  months: number[] = Array.from({ length: 24 }, (_, index) => index + 1)
): ExitCost[] {
  return months.map((month) => buildExitCost(economics, month, basis));
}

export function formatMoney(amount: number, currency: string | null): string {
  const formatter = new Intl.NumberFormat("en-IN", {
    style: currency ? "currency" : "decimal",
    currency: currency ?? undefined,
    maximumFractionDigits: 0
  });
  return formatter.format(amount);
}

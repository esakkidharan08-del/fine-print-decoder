import { describe, expect, it } from "vitest";
import { analyzeText, buildExitCost, costSeries, formatMoney } from "@/lib/engine";
import type { Economics } from "@/lib/engine/types";
import { FIXTURES } from "./helpers";

function economicsFor(id: string): Economics {
  const fixture = FIXTURES.find((item) => item.id === id)!;
  return analyzeText(fixture.text, { documentType: fixture.docType }).economics;
}

describe("cost of leaving", () => {
  it("totals the stated rental exposures", () => {
    const cost = buildExitCost(economicsFor("rental-safe"), 1, "rental");
    expect(cost.currency).toBe("INR");
    expect(cost.lines.map((line) => line.key)).toContain("deposit");
    expect(cost.lines.map((line) => line.key)).toContain("unservedNotice");
    expect(cost.total).toBe(90000);
  });

  it("uses a three-month deposit and no notice assumption when notice is absent", () => {
    const cost = buildExitCost(economicsFor("rental-01"), 1, "rental");
    expect(cost.lines.find((line) => line.key === "deposit")?.amount).toBe(135000);
    expect(cost.lines.some((line) => line.key === "unservedNotice")).toBe(false);
  });

  it("does not count a recoverable deposit in the headline total", () => {
    const economics = { ...economicsFor("rental-safe"), lockInMonths: 2 } as Economics;
    const inside = buildExitCost(economics, 1, "rental");
    const outside = buildExitCost(economics, 3, "rental");
    expect(outside.lines.some((line) => line.key === "recoverableDeposit")).toBe(true);
    const lockInRent = inside.lines.find((line) => line.key === "lockInRent")!.amount;
    expect(outside.total).toBe(inside.total - lockInRent);
  });

  it("clamps the slider month to 1–24", () => {
    const economics = economicsFor("rental-safe");
    expect(buildExitCost(economics, -5, "rental").month).toBe(1);
    expect(buildExitCost(economics, 99, "rental").month).toBe(24);
    expect(costSeries(economics, "rental", [1, 2, 3]).map((entry) => entry.month)).toEqual([1, 2, 3]);
  });

  it("prices a percentage prepayment charge against the loan principal", () => {
    const economics = economicsFor("loan-01");
    expect(economics.loanPrincipal).toBe(500000);
    const cost = buildExitCost(economics, 6, "loan");
    expect(cost.lines.find((line) => line.key === "prepaymentFee")?.amount).toBe(25000);
  });

  it("formats INR amounts using Indian grouping", () => {
    expect(formatMoney(135000, "INR")).toContain("1,35,000");
  });
});

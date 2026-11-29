import { describe, expect, it } from "vitest";
import { analyzeText, compareAnalyses, meaningfulChanges } from "@/lib/engine";
import { FIXTURES } from "./helpers";

function analysis(id: string) {
  const fixture = FIXTURES.find((item) => item.id === id)!;
  return analyzeText(fixture.text, { documentType: fixture.docType });
}

describe("version comparison", () => {
  it("reports a worse score when a risky version replaces a safe one", () => {
    const result = compareAnalyses(analysis("rental-safe"), analysis("rental-04"));
    expect(result.scoreDelta).toBeLessThan(0);
    expect(result.bandBefore).not.toBe(result.bandAfter);
    expect(result.summary.worsened + result.summary.added).toBeGreaterThan(0);
  });

  it("reports improvements when a safe version replaces a risky one", () => {
    const result = compareAnalyses(analysis("rental-04"), analysis("rental-safe"));
    expect(result.scoreDelta).toBeGreaterThan(0);
    expect(meaningfulChanges(result).length).toBeGreaterThan(0);
  });

  it("marks identical documents as neutral", () => {
    const before = analysis("terms-safe");
    const after = analysis("terms-safe");
    const result = compareAnalyses(before, after);
    expect(result.scoreDelta).toBe(0);
    expect(result.summary).toEqual({
      improved: 0,
      worsened: 0,
      added: 0,
      removed: 0,
      unchanged: result.changes.length
    });
  });

  it("exposes clause spans and rule IDs on each change", () => {
    const result = compareAnalyses(analysis("loan-minimal"), analysis("loan-safe"));
    for (const change of result.changes) {
      const clause = change.after ?? change.before;
      expect(clause).not.toBeNull();
      expect(Array.isArray(change.beforeRules)).toBe(true);
      expect(Array.isArray(change.afterRules)).toBe(true);
      expect(["improved", "worsened", "neutral", "added", "removed"]).toContain(change.direction);
    }
  });
});

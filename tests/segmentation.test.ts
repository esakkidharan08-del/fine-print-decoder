import { describe, expect, it } from "vitest";
import { segmentClauses } from "@/lib/engine";
import { FIXTURES } from "./helpers";

describe("clause segmentation", () => {
  it("returns exact spans into the source text", () => {
    const text = FIXTURES[0].text;
    const clauses = segmentClauses(text);

    expect(clauses.length).toBeGreaterThan(1);
    clauses.forEach((clause, index) => {
      expect(clause.index).toBe(index);
      expect(clause.start).toBeGreaterThanOrEqual(0);
      expect(clause.end).toBeLessThanOrEqual(text.length);
      expect(text.slice(clause.start, clause.end)).toBe(clause.text);
      expect(clause.id).toBe(`C${index + 1}`);
    });
  });

  it("keeps separate numbered clauses apart", () => {
    const text = [
      "1. Deposit. The tenant pays a deposit of 1 month.",
      "",
      "2. Cancellation. You must call customer care to cancel.",
      "",
      "3. Law. This agreement is governed by the laws of the state."
    ].join("\n");
    const clauses = segmentClauses(text);

    expect(clauses).toHaveLength(3);
    expect(clauses[1].text).toContain("call customer care");
    expect(clauses[1].text).not.toContain("governed by");
  });

  it("handles empty and short input without throwing", () => {
    expect(segmentClauses("")).toEqual([]);
    expect(segmentClauses("Short line.")).toHaveLength(1);
  });

  it("segments every fixture into at least one clause", () => {
    for (const fixture of FIXTURES) {
      expect(segmentClauses(fixture.text).length, fixture.id).toBeGreaterThan(0);
    }
  });
});

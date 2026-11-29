import { describe, expect, it } from "vitest";
import { analyzeText, bandForScore } from "@/lib/engine";
import { FIXTURES } from "./helpers";

describe("scoring", () => {
  it("maps score bands at the stated boundaries", () => {
    expect(bandForScore(100)).toBe("balanced");
    expect(bandForScore(75)).toBe("balanced");
    expect(bandForScore(74)).toBe("negotiate");
    expect(bandForScore(45)).toBe("negotiate");
    expect(bandForScore(44)).toBe("one-sided");
    expect(bandForScore(0)).toBe("one-sided");
  });

  it("keeps score and confidence in their declared ranges", () => {
    for (const fixture of FIXTURES) {
      const analysis = analyzeText(fixture.text, { documentType: fixture.docType });
      expect(analysis.score, fixture.id).toBeGreaterThanOrEqual(0);
      expect(analysis.score, fixture.id).toBeLessThanOrEqual(100);
      expect(Number.isInteger(analysis.score), fixture.id).toBe(true);
      expect(["high", "medium", "low"], fixture.id).toContain(analysis.confidence.level);
    }
  });

  it("scores a safe document above its risky counterparts", () => {
    for (const docType of ["rental", "employment", "terms", "loan"] as const) {
      const safe = FIXTURES.find((item) => item.id === `${docType}-safe`)!;
      const risky = FIXTURES.find((item) => item.id === `${docType}-01`)!;
      const safeScore = analyzeText(safe.text, { documentType: safe.docType }).score;
      const riskyScore = analyzeText(risky.text, { documentType: risky.docType }).score;
      expect(safeScore, docType).toBeGreaterThan(riskyScore);
    }
  });

  it("returns at most three deal-breakers in severity order", () => {
    for (const fixture of FIXTURES.filter((item) => item.category === "risk")) {
      const analysis = analyzeText(fixture.text, { documentType: fixture.docType });
      expect(analysis.dealBreakers.length, fixture.id).toBeLessThanOrEqual(3);
      const ranks = { info: 0, caution: 1, high: 2, critical: 3 };
      const values = analysis.dealBreakers.map((finding) => ranks[finding.severity]);
      expect([...values].sort((a, b) => b - a), fixture.id).toEqual(values);
    }
  });

  it("counts findings by severity", () => {
    const analysis = analyzeText(FIXTURES[0].text, { documentType: FIXTURES[0].docType });
    const total = Object.values(analysis.counts).reduce((sum, count) => sum + count, 0);
    expect(total).toBe(analysis.findings.length + analysis.missing.length);
  });
});

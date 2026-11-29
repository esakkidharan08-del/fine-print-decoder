import { describe, expect, it } from "vitest";
import { analyzeText, rewriteClause, rewriteDocument } from "@/lib/engine";
import { FIXTURES } from "./helpers";

const fixture = FIXTURES.find((item) => item.id === "rental-01")!;
const analysis = analyzeText(fixture.text, { documentType: fixture.docType });

describe("clause X-ray rewrites", () => {
  it("returns plain language in every locale", () => {
    const clause = analysis.clauses[1];
    const en = rewriteClause(clause, "en");
    const ta = rewriteClause(clause, "ta");
    const hi = rewriteClause(clause, "hi");
    expect(en.length).toBeGreaterThan(20);
    expect(ta).not.toBe(en);
    expect(hi).not.toBe(en);
  });

  it("adds a watch point when a finding belongs to the clause", () => {
    const target = analysis.findings.find((finding) => finding.clauseId)!;
    const clause = analysis.clauses.find((item) => item.id === target.clauseId)!;
    const plain = rewriteClause(clause, "en", analysis.findings);
    expect(plain).toContain("Watch point:");
  });

  it("does not add a watch point for unrelated findings", () => {
    const clause = analysis.clauses[0];
    const plain = rewriteClause(clause, "en", []);
    expect(plain).not.toContain("Watch point:");
  });

  it("rewrites every clause in a document", () => {
    const rewrites = rewriteDocument(analysis.clauses, analysis.findings, "rental", "en");
    expect(rewrites).toHaveLength(analysis.clauses.length);
    rewrites.forEach((rewrite) => {
      expect(rewrite.original).toBeTruthy();
      expect(rewrite.plain.length).toBeGreaterThan(10);
    });
  });
});

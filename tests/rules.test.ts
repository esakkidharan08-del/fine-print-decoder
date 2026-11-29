import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyzeText, getRulesForType } from "@/lib/engine";
import type { RuleSpec } from "@/lib/engine/types";
import { FIXTURES, ids } from "./helpers";

const ruleFiles = ["common", "employment", "loan", "rental", "terms"] as const;
const ALL_RULES: RuleSpec[] = ruleFiles.flatMap((name) =>
  JSON.parse(
    readFileSync(new URL(`../data/rules/${name}.json`, import.meta.url), "utf8")
  ) as RuleSpec[]
);

describe("rule engine", () => {
  it("finds all labelled present rules across every fixture", () => {
    for (const fixture of FIXTURES) {
      const analysis = analyzeText(fixture.text, { documentType: fixture.docType });
      for (const ruleId of fixture.expectedPresent) {
        expect(ids(analysis.findings), `${fixture.id} / ${ruleId}`).toContain(ruleId);
      }
    }
  });

  it("does not fire labelled false positives", () => {
    for (const fixture of FIXTURES) {
      const analysis = analyzeText(fixture.text, { documentType: fixture.docType });
      for (const ruleId of fixture.expectedAbsent) {
        expect(ids(analysis.findings), `${fixture.id} / ${ruleId}`).not.toContain(ruleId);
      }
    }
  });

  it("detects all labelled missing protections", () => {
    for (const fixture of FIXTURES) {
      const analysis = analyzeText(fixture.text, { documentType: fixture.docType });
      for (const ruleId of fixture.expectedMissing) {
        expect(ids(analysis.missing), `${fixture.id} / ${ruleId}`).toContain(ruleId);
      }
    }
  });

  it("gives every finding an exact source span for present rules", () => {
    const fixture = FIXTURES.find((item) => item.id === "rental-01");
    expect(fixture).toBeDefined();
    const analysis = analyzeText(fixture!.text, { documentType: fixture!.docType });

    expect(analysis.findings.length).toBeGreaterThan(0);
    for (const finding of analysis.findings) {
      expect(finding.span, finding.ruleId).not.toBeNull();
      const span = finding.span!;
      expect(span.end).toBeGreaterThan(span.start);
      expect(fixture!.text.slice(span.start, span.end)).toBe(finding.matchedText);
      expect(finding.clauseId).not.toBeNull();
    }
  });

  it("keeps missing findings spanless", () => {
    const fixture = FIXTURES.find((item) => item.id === "rental-minimal");
    const analysis = analyzeText(fixture!.text, { documentType: fixture!.docType });
    expect(analysis.missing.length).toBeGreaterThan(0);
    analysis.missing.forEach((finding) => {
      expect(finding.span).toBeNull();
      expect(finding.clauseId).toBeNull();
    });
  });

  it("filters rules by document type", () => {
    for (const docType of ["rental", "employment", "terms", "loan"] as const) {
      const rules = getRulesForType(docType);
      expect(rules.length).toBeGreaterThan(0);
      rules.forEach((rule) =>
        expect(rule.docTypes.length === 0 || rule.docTypes.includes(docType)).toBe(true)
      );
    }
  });

  it("has unique rule IDs and compilable patterns", () => {
    const seen = new Set<string>();
    for (const rule of ALL_RULES) {
      expect(seen.has(rule.id), rule.id).toBe(false);
      seen.add(rule.id);
      const patterns = [
        ...(rule.match?.anyOf ?? []),
        ...(rule.match?.allOf ?? []),
        ...(rule.match?.noneOf ?? []),
        ...(rule.excludeIfAny ?? []),
        ...(rule.requiresAny ?? []),
        ...(rule.absent ?? []),
        ...(rule.numeric?.pattern ? [rule.numeric.pattern] : [])
      ];
      patterns.forEach((source) => expect(() => new RegExp(source, "i")).not.toThrow());
    }
  });
});

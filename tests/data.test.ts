import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getRulesForType } from "@/lib/engine";
import type { DocType, Locale, Playbook, RuleCopyEntry, RuleSpec } from "@/lib/engine/types";
import { LOCALES, UI } from "@/lib/i18n";

const ruleFiles = ["common", "employment", "loan", "rental", "terms"] as const;
const RULES: RuleSpec[] = ruleFiles.flatMap((name) =>
  JSON.parse(readFileSync(new URL(`../data/rules/${name}.json`, import.meta.url), "utf8")) as RuleSpec[]
);
const RULE_COPY = JSON.parse(
  readFileSync(new URL("../data/rule-copy.json", import.meta.url), "utf8")
) as Record<string, RuleCopyEntry>;
const PLAYBOOKS = JSON.parse(
  readFileSync(new URL("../data/playbooks.json", import.meta.url), "utf8")
) as Playbook[];
const LOCALE_VALUES: Locale[] = ["en", "ta", "hi"];

describe("content data", () => {
  it("has localized copy for every rule", () => {
    for (const rule of RULES) {
      const entry = RULE_COPY[rule.id];
      expect(entry, rule.id).toBeDefined();
      for (const locale of LOCALE_VALUES) {
        const copy = entry[locale];
        expect(copy, `${rule.id}/${locale}`).toBeDefined();
        for (const field of ["title", "plain", "why", "ask"] as const) {
          expect(copy[field].trim(), `${rule.id}/${locale}/${field}`).not.toBe("");
        }
      }
    }
  });

  it("links every rule to a real playbook", () => {
    const playbookIds = new Set(PLAYBOOKS.map((playbook) => playbook.id));
    for (const rule of RULES) {
      expect(playbookIds.has(rule.playbookId), `${rule.id} -> ${rule.playbookId}`).toBe(true);
    }
  });

  it("keeps playbooks unique, localized and internally consistent", () => {
    expect(PLAYBOOKS.length).toBeGreaterThanOrEqual(15);
    const seen = new Set<string>();
    const ruleIds = new Set(RULES.map((rule) => rule.id));
    for (const playbook of PLAYBOOKS) {
      expect(seen.has(playbook.id), playbook.id).toBe(false);
      seen.add(playbook.id);
      expect(playbook.slug).toBe(playbook.id);
      expect(playbook.reviewStatus).toBe("native review pending");
      for (const ruleId of playbook.relatedRules) {
        expect(ruleIds.has(ruleId), `${playbook.id} -> ${ruleId}`).toBe(true);
      }
      for (const locale of LOCALE_VALUES) {
        const copy = playbook.copy[locale];
        expect(copy, `${playbook.id}/${locale}`).toBeDefined();
        for (const field of ["title", "subtitle", "how", "spot", "counter"] as const) {
          expect(copy[field].trim(), `${playbook.id}/${locale}/${field}`).not.toBe("");
        }
      }
    }
  });

  it("marks legal notes for review rather than stating law as fact", () => {
    const noted = RULES.filter((rule) => rule.legalNote);
    expect(noted.length).toBeGreaterThan(0);
    expect(RULE_COPY._review).toBeDefined();
  });
});

describe("localization", () => {
  it("exposes the same UI keys in all three languages", () => {
    const englishKeys = Object.keys(UI.en).sort();
    expect(englishKeys.length).toBeGreaterThan(50);
    for (const locale of ["ta", "hi"] as const) {
      expect(Object.keys(UI[locale]).sort()).toEqual(englishKeys);
    }
    expect(LOCALES.map((item) => item.value)).toEqual(LOCALE_VALUES);
  });

  it("has no empty UI strings", () => {
    for (const locale of LOCALE_VALUES) {
      for (const [key, value] of Object.entries(UI[locale])) {
        expect(value.trim(), `${locale}/${key}`).not.toBe("");
      }
    }
  });

  it("states the real playbook count", () => {
    for (const locale of LOCALE_VALUES) {
      expect(UI[locale].playbooksHint).toMatch(/twenty-five|இருபத்தைந்து|पच्चीस/i);
    }
  });

  it("ships rules for every document type", () => {
    for (const docType of ["rental", "employment", "terms", "loan"] as DocType[]) {
      expect(getRulesForType(docType).length).toBeGreaterThan(0);
    }
  });
});

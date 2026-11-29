import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeText } from "../lib/engine";
import type { DocType } from "../lib/engine/types";

interface Fixture {
  id: string;
  docType: DocType;
  category: string;
  title: string;
  text: string;
  expectedPresent: string[];
  expectedMissing: string[];
  expectedAbsent: string[];
}

interface Metrics {
  fixtures: number;
  expectedPresent: number;
  truePositives: number;
  missed: number;
  labelledFalsePositives: number;
  expectedMissing: number;
  missingFound: number;
  missingMissed: number;
}

interface Row extends Metrics {
  id: string;
  docType: DocType;
  category: string;
  missedRules: string[];
  falsePositiveRules: string[];
  missingRulesNotFound: string[];
  unlabelledFindings: number;
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixtureFile = path.join(root, "fixtures", "documents.json");
const data = JSON.parse(readFileSync(fixtureFile, "utf8")) as {
  warning: string;
  fixtures: Fixture[];
};

function intersection(a: string[], b: string[]): string[] {
  const set = new Set(b);
  return a.filter((value) => set.has(value));
}

function difference(a: string[], b: string[]): string[] {
  const set = new Set(b);
  return a.filter((value) => !set.has(value));
}

const rows: Row[] = data.fixtures.map((fixture) => {
  const analysis = analyzeText(fixture.text, { documentType: fixture.docType });
  const found = analysis.findings.map((finding) => finding.ruleId);
  const missing = analysis.missing.map((finding) => finding.ruleId);
  const truePositives = intersection(fixture.expectedPresent, found);
  const missed = difference(fixture.expectedPresent, found);
  const falsePositives = intersection(fixture.expectedAbsent, found);
  const missingFound = intersection(fixture.expectedMissing, missing);
  const missingMissed = difference(fixture.expectedMissing, missing);
  const labelled = new Set([
    ...fixture.expectedPresent,
    ...fixture.expectedAbsent,
    ...fixture.expectedMissing
  ]);

  return {
    id: fixture.id,
    docType: fixture.docType,
    category: fixture.category,
    fixtures: 1,
    expectedPresent: fixture.expectedPresent.length,
    truePositives: truePositives.length,
    missed: missed.length,
    labelledFalsePositives: falsePositives.length,
    expectedMissing: fixture.expectedMissing.length,
    missingFound: missingFound.length,
    missingMissed: missingMissed.length,
    missedRules: missed,
    falsePositiveRules: falsePositives,
    missingRulesNotFound: missingMissed,
    unlabelledFindings: found.filter((ruleId) => !labelled.has(ruleId)).length
  };
});

function sum(rowsToSum: Row[]): Metrics {
  return rowsToSum.reduce<Metrics>(
    (total, row) => ({
      fixtures: total.fixtures + row.fixtures,
      expectedPresent: total.expectedPresent + row.expectedPresent,
      truePositives: total.truePositives + row.truePositives,
      missed: total.missed + row.missed,
      labelledFalsePositives: total.labelledFalsePositives + row.labelledFalsePositives,
      expectedMissing: total.expectedMissing + row.expectedMissing,
      missingFound: total.missingFound + row.missingFound,
      missingMissed: total.missingMissed + row.missingMissed
    }),
    {
      fixtures: 0,
      expectedPresent: 0,
      truePositives: 0,
      missed: 0,
      labelledFalsePositives: 0,
      expectedMissing: 0,
      missingFound: 0,
      missingMissed: 0
    }
  );
}

function percent(numerator: number, denominator: number): string {
  if (denominator === 0) return "n/a";
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

const overall = sum(rows);
const byType = (["rental", "employment", "terms", "loan"] as DocType[]).map((docType) => ({
  docType,
  metrics: sum(rows.filter((row) => row.docType === docType))
}));

const failures = rows.filter(
  (row) => row.missed > 0 || row.labelledFalsePositives > 0 || row.missingMissed > 0
);

const lines: string[] = [];
lines.push("# Synthetic accuracy report");
lines.push("");
lines.push(
  "> These documents were written for this repository. No real agreement, client data, or legal decision is involved. This is a rule-label check, not a measure of legal accuracy."
);
lines.push("");
lines.push(`Generated from \`fixtures/documents.json\` (${data.fixtures.length} synthetic documents).`);
lines.push("");
lines.push("## Label-level results");
lines.push("");
lines.push("| Scope | Fixtures | Present labels | Found | Recall | Labelled false positives | Missing labels | Found | Recall |");
lines.push("| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
for (const entry of [...byType, { docType: "all" as const, metrics: overall }]) {
  const m = entry.metrics;
  lines.push(
    `| ${entry.docType} | ${m.fixtures} | ${m.expectedPresent} | ${m.truePositives} | ${percent(m.truePositives, m.expectedPresent)} | ${m.labelledFalsePositives} | ${m.expectedMissing} | ${m.missingFound} | ${percent(m.missingFound, m.expectedMissing)} |`
  );
}
lines.push("");
lines.push(
  `Precision on labelled positives and negatives is ${percent(overall.truePositives, overall.truePositives + overall.labelledFalsePositives)}. Rules outside the three label sets are reported as unlabelled and are not counted as errors.`
);
lines.push("");
lines.push("## Fixtures with a label miss");
lines.push("");
if (failures.length === 0) {
  lines.push("None. Every labelled rule was classified as intended.");
} else {
  for (const row of failures) {
    lines.push(`- **${row.id}** (${row.docType}/${row.category})`);
    if (row.missedRules.length) lines.push(`  - not found: ${row.missedRules.join(", ")}`);
    if (row.falsePositiveRules.length) lines.push(`  - false positive: ${row.falsePositiveRules.join(", ")}`);
    if (row.missingRulesNotFound.length) lines.push(`  - missing rule not found: ${row.missingRulesNotFound.join(", ")}`);
  }
}
lines.push("");
lines.push("## What this does not prove");
lines.push("");
lines.push("- It does not prove that a clause is illegal or enforceable in any jurisdiction.");
lines.push("- It does not test real contracts, scanned PDFs, or OCR quality.");
lines.push("- It does not replace review by a qualified professional.");
lines.push("");

const report = lines.join("\n");
writeFileSync(path.join(root, "ACCURACY.md"), report);

console.log(`Wrote ACCURACY.md from ${data.fixtures.length} fixtures.`);
console.log(
  `present recall ${percent(overall.truePositives, overall.expectedPresent)}, missing recall ${percent(overall.missingFound, overall.expectedMissing)}, labelled false positives ${overall.labelledFalsePositives}`
);
if (failures.length > 0) {
  for (const row of failures) {
    console.log(
      `${row.id}: missed=${row.missedRules.join("|") || "-"} fp=${row.falsePositiveRules.join("|") || "-"} missingNotFound=${row.missingRulesNotFound.join("|") || "-"}`
    );
  }
  process.exitCode = 1;
}

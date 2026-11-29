import { readFileSync } from "node:fs";
import type { DocType, Finding } from "@/lib/engine/types";

export interface Fixture {
  id: string;
  docType: DocType;
  category: string;
  title: string;
  text: string;
  expectedPresent: string[];
  expectedMissing: string[];
  expectedAbsent: string[];
}

interface FixtureFile {
  warning: string;
  count: number;
  fixtures: Fixture[];
}

export const FIXTURES = (
  JSON.parse(
    readFileSync(new URL("../fixtures/documents.json", import.meta.url), "utf8")
  ) as FixtureFile
).fixtures;

export function ids(findings: Finding[]): string[] {
  return findings.map((finding) => finding.ruleId);
}

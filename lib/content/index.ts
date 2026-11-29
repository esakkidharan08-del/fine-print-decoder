import ruleCopyData from "@/data/rule-copy.json";
import playbookData from "@/data/playbooks.json";
import type {
  Locale,
  Playbook,
  RuleCopy,
  RuleCopyEntry
} from "@/lib/engine/types";

export const RULE_COPY = ruleCopyData as unknown as Record<string, RuleCopyEntry>;
export const PLAYBOOKS = playbookData as Playbook[];

const FALLBACK: RuleCopy = {
  title: "Clause needs a closer look",
  plain: "This clause matched a pattern we watch for, but its plain-language note is still being written.",
  why: "The wording may shift cost, control, or risk onto you.",
  ask: "Can we rewrite this clause in plain language and confirm what it means before signing?"
};

export function getRuleCopy(ruleId: string, locale: Locale = "en"): RuleCopy {
  const entry = RULE_COPY[ruleId];
  if (!entry) return FALLBACK;
  return entry[locale] ?? entry.en ?? FALLBACK;
}

export function getPlaybook(id: string): Playbook | undefined {
  return PLAYBOOKS.find((playbook) => playbook.id === id);
}

export function getPlaybookBySlug(slug: string): Playbook | undefined {
  return PLAYBOOKS.find((playbook) => playbook.slug === slug);
}

export function getPlaybooksForType(docType: string): Playbook[] {
  return PLAYBOOKS.filter((playbook) => playbook.docTypes.includes(docType as never));
}

export function interpolate(
  template: string,
  params: Record<string, string | number> = {}
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = params[key];
    return value === undefined || value === null ? "" : String(value);
  });
}

export function localizedRuleCopy(
  ruleId: string,
  locale: Locale,
  params: Record<string, string | number> = {}
): RuleCopy {
  const copy = getRuleCopy(ruleId, locale);
  return {
    title: interpolate(copy.title, params),
    plain: interpolate(copy.plain, params),
    why: interpolate(copy.why, params),
    ask: interpolate(copy.ask, params)
  };
}

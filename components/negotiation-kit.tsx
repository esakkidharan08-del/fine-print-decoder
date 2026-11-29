"use client";

import { useState } from "react";
import { useApp, useT } from "@/components/providers";
import { copyText } from "@/lib/clipboard";
import { localizedRuleCopy } from "@/lib/content";
import { severityLabelLocalized } from "@/lib/i18n";
import type { Analysis, Finding } from "@/lib/engine/types";

function MessageCard({ finding, index }: { finding: Finding; index: number }) {
  const { preferences } = useApp();
  const { t } = useT();
  const locale = preferences.locale;
  const [copied, setCopied] = useState(false);
  const copy = localizedRuleCopy(finding.ruleId, locale, finding.params);
  const message = `${copy.ask}\n\nReference: ${finding.ruleId}${finding.clauseId ? ` / ${finding.clauseId}` : ""}`;

  return (
    <li className="rounded-xl border border-rule bg-paper-2/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-ui text-xs  text-pencil">
          {String(index + 1)} / {severityLabelLocalized(finding.severity, locale)}
        </p>
        <span className="font-ui text-xs text-pencil">{finding.clauseId ?? "missing"}</span>
      </div>
      <p className="mt-2 font-ui text-lg font-semibold">{copy.title}</p>
      <blockquote className="mt-2 border-l-2 border-red pl-3 font-ui text-sm italic text-ink-soft">
        {copy.ask}
      </blockquote>
      <button
        type="button"
        className="secondary-button mt-3 text-xs"
        onClick={async () => {
          await copyText(message);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? t("copied") : t("copy")}
      </button>
    </li>
  );
}

export function NegotiationKit({ analysis }: { analysis: Analysis }) {
  const { preferences } = useApp();
  const { t } = useT();
  const locale = preferences.locale;
  const all = [...analysis.findings, ...analysis.missing].slice(0, 8);
  const questions = all.map((finding) => localizedRuleCopy(finding.ruleId, locale, finding.params).ask);
  const today = new Date().toLocaleDateString(locale === "en" ? "en-IN" : locale === "ta" ? "ta-IN" : "hi-IN");

  return (
    <section aria-labelledby="kit-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="kit-heading" className="font-ui text-2xl font-semibold">{t("kitTitle")}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t("kitHint")}</p>
        </div>
        <button type="button" className="primary-button" onClick={() => window.print()}>
          {t("printChecklist")}
        </button>
      </div>

      {all.length === 0 ? (
        <p className="paper-sheet mt-4 px-5 py-4 text-sm">{t("noFindings")}</p>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {all.map((finding, index) => (
            <MessageCard key={`${finding.ruleId}-${index}`} finding={finding} index={index} />
          ))}
        </ul>
      )}

      <p className="mt-4 text-xs text-ink-soft">{t("askLawyer")} {t("legalTodo")}</p>

      <section id="print-checklist" className="paper-sheet print-only mt-6 px-6 py-6" aria-label="Questions to ask before signing">
        <div className="flex items-start justify-between border-b-2 border-ink pb-3">
          <div>
            <p className="font-ui text-xs ">fine print decoder</p>
            <h2 className="font-ui text-2xl font-semibold">Questions to ask before signing</h2>
          </div>
          <p className="font-ui text-xs">{today}</p>
        </div>
        <p className="mt-3 text-sm">
          Document type: {analysis.documentType}. Fairness Score: {analysis.score}. Not legal advice.
        </p>
        <ol className="mt-5 grid gap-4">
          {(questions.length ? questions : [t("noFindings")]).map((question, index) => (
            <li key={index} className="flex gap-3 break-inside-avoid">
              <span className="font-ui font-bold">{String(index + 1)}</span>
              <span className="flex-1 pb-5">{question}</span>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-xs">Signed: ____________________  Date: ____________________</p>
      </section>
    </section>
  );
}

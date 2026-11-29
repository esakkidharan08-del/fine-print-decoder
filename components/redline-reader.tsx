"use client";

import { useMemo, useState } from "react";
import { useApp, useT } from "@/components/providers";
import { AiExplain } from "@/components/ai-explain";
import { localizedRuleCopy } from "@/lib/content";
import { rewriteClause } from "@/lib/engine";
import { severityLabelLocalized } from "@/lib/i18n";
import type { Analysis, Clause, Finding } from "@/lib/engine/types";

interface Segment {
  text: string;
  finding: Finding | null;
}

function segmentsFor(clause: Clause, findings: Finding[]): Segment[] {
  const local = findings
    .filter((finding) => finding.span && finding.clauseId === clause.id)
    .filter((finding) => {
      const span = finding.span;
      return span !== null && span.start >= clause.start && span.end <= clause.end && span.end > span.start;
    })
    .sort((a, b) => (a.span?.start ?? 0) - (b.span?.start ?? 0));

  const spans: Array<{ start: number; end: number; finding: Finding }> = [];
  for (const finding of local) {
    const span = finding.span;
    if (!span) continue;
    const start = span.start - clause.start;
    const end = span.end - clause.start;
    if (spans.some((existing) => start < existing.end && end > existing.start)) continue;
    spans.push({ start, end, finding });
  }

  if (spans.length === 0) return [{ text: clause.text, finding: null }];

  const segments: Segment[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start > cursor) segments.push({ text: clause.text.slice(cursor, span.start), finding: null });
    segments.push({ text: clause.text.slice(span.start, span.end), finding: span.finding });
    cursor = span.end;
  }
  if (cursor < clause.text.length) segments.push({ text: clause.text.slice(cursor), finding: null });
  return segments;
}

function HighlightedText({ clause, findings }: { clause: Clause; findings: Finding[] }) {
  const segments = useMemo(() => segmentsFor(clause, findings), [clause, findings]);
  return (
    <p className="doc-text whitespace-pre-wrap">
      {segments.map((segment, index) => {
        if (!segment.finding) return <span key={index}>{segment.text}</span>;
        const fair = segment.finding.severity === "info";
        return (
          <mark
            key={index}
            className={fair ? "redline-mark redline-mark--fair" : "redline-mark"}
            title={segment.finding.ruleId}
          >
            {segment.text}
          </mark>
        );
      })}
    </p>
  );
}

export function RedlineReader({ analysis }: { analysis: Analysis }) {
  const { preferences } = useApp();
  const { t } = useT();
  const locale = preferences.locale;
  const [xray, setXray] = useState(false);

  return (
    <section aria-labelledby="redline-heading">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="redline-heading" className="font-ui text-2xl font-semibold">{t("redlineTitle")}</h2>
          <p className="mt-1 text-sm text-ink-soft">{t("redlineHint")}</p>
        </div>
        <button
          type="button"
          className="secondary-button"
          aria-pressed={xray}
          onClick={() => setXray((current) => !current)}
        >
          {xray ? t("xrayHide") : t("xrayShow")}
        </button>
      </div>

      <div className="grid gap-5">
        {analysis.clauses.map((clause) => {
          const clauseFindings = analysis.findings.filter((finding) => finding.clauseId === clause.id);
          const plain = rewriteClause(clause, locale, clauseFindings);
          return (
            <article
              key={clause.id}
              id={`clause-${clause.id}`}
              className="paper-sheet scroll-mt-36 px-5 py-6 sm:px-8"
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <h3 className="font-ui text-lg font-semibold sm:text-xl">
                  {clause.heading ?? `${t("month")} note ${clause.index + 1}`}
                </h3>
                <span className="font-ui text-xs text-pencil">{clause.id}</span>
              </div>

              {xray ? (
                <div className="grid gap-5 md:grid-cols-2 md:gap-6">
                  <div>
                    <p className="mb-2 font-ui text-xs  text-pencil">{t("original")}</p>
                    <HighlightedText clause={clause} findings={analysis.findings} />
                  </div>
                  <div className="md:rounded-xl md:bg-paper-2 md:p-4">
                    <p className="mb-2 font-ui text-xs  text-pencil">{t("plain")}</p>
                    <p className="doc-text whitespace-pre-wrap">{plain}</p>
                  </div>
                </div>
              ) : (
                <HighlightedText clause={clause} findings={analysis.findings} />
              )}

              {clauseFindings.length > 0 ? (
                <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_15rem]">
                  <div aria-hidden="true" />
                  <ul className="grid min-w-0 gap-3">
                    {clauseFindings.map((finding, index) => {
                      const copy = localizedRuleCopy(finding.ruleId, locale, finding.params);
                      return (
                        <li key={`${finding.ruleId}-${index}`} className="margin-note">
                          <p className="font-ui text-xs font-bold ">
                            {severityLabelLocalized(finding.severity, locale)} / {finding.ruleId}
                          </p>
                          <p className="mt-1 font-semibold">{copy.title}</p>
                          <p className="mt-1 opacity-90">{copy.plain}</p>
                          <AiExplain clauseText={finding.matchedText || clause.text} findingId={finding.ruleId} />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

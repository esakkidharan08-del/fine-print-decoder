"use client";

import Link from "next/link";
import { useApp, useT } from "@/components/providers";
import { localizedRuleCopy } from "@/lib/content";
import { bandLabelLocalized } from "@/lib/i18n";
import { severityLabelLocalized } from "@/lib/i18n";
import type { Analysis, Finding } from "@/lib/engine/types";

function bandStampClass(band: Analysis["band"]): string {
  if (band === "balanced") return "stamp stamp--fair";
  return "stamp";
}

function FindingLine({ finding, locale, index }: { finding: Finding; locale: "en" | "ta" | "hi"; index: number }) {
  const { t } = useT();
  const copy = localizedRuleCopy(finding.ruleId, locale, finding.params);
  return (
    <li className="rounded-xl bg-paper-2 p-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 font-ui text-xs text-pencil">0{index + 1}</span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-ui text-xs font-bold  ${
              finding.severity === "critical" || finding.severity === "high" ? "text-red" : "text-pencil"
            }`}>
              {severityLabelLocalized(finding.severity, locale)}
            </span>
            <span className="font-ui text-xs text-pencil">{finding.ruleId}</span>
          </div>
          <p className="mt-1 font-ui text-lg font-semibold leading-snug">{copy.title}</p>
          <p className="mt-1 text-sm text-ink-soft">{copy.plain}</p>
          {finding.clauseId ? (
            <a
              className="mt-2 inline-flex min-h-[36px] items-center text-sm font-semibold text-red underline"
              href={`#clause-${finding.clauseId}`}
            >
              {finding.clauseId} / {t("sourceText")}
            </a>
          ) : null}
          {finding.legalNote ? <p className="mt-1 text-xs font-semibold text-red">{t("legalTodo")}</p> : null}
        </div>
      </div>
    </li>
  );
}

export function ScorePanel({ analysis }: { analysis: Analysis }) {
  const { preferences } = useApp();
  const { t } = useT();
  const locale = preferences.locale;
  const bandText = bandLabelLocalized(analysis.band, locale);

  return (
    <section aria-labelledby="score-heading" className="paper-sheet px-5 py-6 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p id="score-heading" className="font-ui text-xs  text-pencil">
            {t("scoreLabel")}
          </p>
          <p className="mt-1 font-ui text-6xl font-bold leading-none tracking-tight">{analysis.score}</p>
          <p className="mt-1 font-ui text-xs text-pencil">{t("scoreOutOf")}</p>
        </div>
        <span className={bandStampClass(analysis.band)}>{bandText}</span>
      </div>

      <div className="ruler mt-5" aria-hidden="true">
        {Array.from({ length: 40 }, (_, index) => <span key={index} />)}
      </div>
      <div className="relative mt-1 h-2">
        <span
          className="absolute top-0 h-2 w-0.5 bg-red"
          style={{ left: `${analysis.score}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="mt-1 flex justify-between font-ui text-xs text-pencil">
        <span>0</span><span>45</span><span>75</span><span>100</span>
      </div>

      <div className="mt-5 grid gap-3 rounded-xl bg-paper-2 p-4 text-sm sm:grid-cols-3">
        <div>
          <p className="font-ui text-xs  text-pencil">{t("confidence")}</p>
          <p className="mt-1 font-semibold">{t(analysis.confidence.level)}</p>
        </div>
        <div>
          <p className="font-ui text-xs  text-pencil">Critical / High</p>
          <p className="mt-1 font-ui font-semibold">{analysis.counts.critical} / {analysis.counts.high}</p>
        </div>
        <div>
          <p className="font-ui text-xs  text-pencil">Detected</p>
          <p className="mt-1 font-semibold">{analysis.documentType}</p>
        </div>
      </div>
      <ul className="mt-3 grid gap-1 text-xs text-ink-soft">
        {analysis.confidence.reasons.map((reason) => <li key={reason}>- {reason}</li>)}
      </ul>

      <div className="mt-6">
        <h3 className="font-ui text-xl font-semibold">{t("dealBreakers")}</h3>
        {analysis.dealBreakers.length === 0 ? (
          <p className="mt-2 text-sm text-ink-soft">{t("noFindings")}</p>
        ) : (
          <ul className="mt-3">
            {analysis.dealBreakers.map((finding, index) => (
              <FindingLine key={`${finding.ruleId}-${index}`} finding={finding} locale={locale} index={index} />
            ))}
          </ul>
        )}
        <Link
          href="/playbooks"
          className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-red underline"
        >
          {t("playbooksTitle")}
        </Link>
      </div>
    </section>
  );
}

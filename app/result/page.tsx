"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { CSSProperties } from "react";
import { useApp, useT } from "@/components/providers";
import { ScorePanel } from "@/components/score-panel";
import { RedlineReader } from "@/components/redline-reader";
import { CostTimeline } from "@/components/cost-timeline";
import { NegotiationKit } from "@/components/negotiation-kit";
import { localizedRuleCopy } from "@/lib/content";
import { analyzeText } from "@/lib/engine";
import { SAMPLE_RENTAL } from "@/lib/sample";

export default function ResultPage() {
  const { analysis, setAnalysis, preferences } = useApp();
  const { t } = useT();

  useEffect(() => {
    if (!analysis && new URLSearchParams(window.location.search).has("preview")) {
      setAnalysis(analyzeText(SAMPLE_RENTAL, { documentType: "rental", source: "text" }));
    }
  }, [analysis, setAnalysis]);

  if (!analysis) {
    return (
      <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
        <div className="paper-sheet mx-auto max-w-xl px-7 py-10 text-center">
          <p className="font-ui text-xs  text-pencil">empty tray</p>
          <h1 className="mt-3 font-ui text-3xl font-semibold">{t("emptyResult")}</h1>
          <p className="mt-3 text-sm text-ink-soft">{t("emptyResultHint")}</p>
          <Link href="/" className="primary-button mt-6">{t("backHome")}</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-page px-4 py-7 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-4">
        <div>
          <p className="font-ui text-xs  text-pencil">
            result sheet / {analysis.source} / {analysis.wordCount} words
          </p>
          <h1 className="mt-1 font-ui text-2xl font-semibold sm:text-3xl">{t("resultTitle")}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/compare" className="secondary-button text-xs">{t("compareTitle")}</Link>
          <button
            type="button"
            className="secondary-button text-xs"
            onClick={() => {
              setAnalysis(null);
              window.location.assign("/");
            }}
          >
            {t("backHome")}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(19rem,0.85fr)] lg:items-start">
        <div className="grid gap-8">
          <div className="min-w-0"><RedlineReader analysis={analysis} /></div>
          <div className="scroll-reveal min-w-0" style={{ "--reveal-delay": "80ms" } as CSSProperties}><CostTimeline analysis={analysis} /></div>
          <div className="scroll-reveal min-w-0" style={{ "--reveal-delay": "140ms" } as CSSProperties}><NegotiationKit analysis={analysis} /></div>
        </div>
        <div className="grid gap-6 lg:sticky lg:top-36">
          <div className="min-w-0"><ScorePanel analysis={analysis} /></div>
          <section aria-labelledby="missing-heading" className="paper-sheet px-5 py-5 scroll-reveal" style={{ "--reveal-delay": "80ms" } as CSSProperties}>
            <h2 id="missing-heading" className="font-ui text-xl font-semibold">{t("missingTitle")}</h2>
            {analysis.missing.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">{t("noFindings")}</p>
            ) : (
              <ul className="mt-3 grid min-w-0 gap-3">
                {analysis.missing.map((finding, index) => {
                  const copy = localizedRuleCopy(finding.ruleId, preferences.locale, finding.params);
                  return (
                    <li key={`${finding.ruleId}-${index}`} className="rounded-xl bg-paper-2 p-3">
                      <p className="font-ui text-xs text-pencil">{finding.ruleId}</p>
                      <p className="mt-1 text-sm font-semibold">{copy.title}</p>
                      <p className="mt-1 text-xs text-ink-soft">{copy.plain}</p>
                      {finding.legalNote ? <p className="mt-1 text-xs font-semibold text-red">{t("legalTodo")}</p> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      <p className="mt-10 rounded-xl bg-paper-2 p-4 text-xs text-ink-soft scroll-reveal">{t("disclaimerShort")} {t("legalTodo")}</p>
    </div>
  );
}


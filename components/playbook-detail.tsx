"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp, useT } from "@/components/providers";
import { copyText } from "@/lib/clipboard";
import { localizedRuleCopy } from "@/lib/content";
import { severityLabelLocalized } from "@/lib/i18n";
import type { Playbook } from "@/lib/engine/types";

export function PlaybookDetail({ playbook }: { playbook: Playbook }) {
  const { preferences } = useApp();
  const { t } = useT();
  const locale = preferences.locale;
  const copy = playbook.copy[locale] ?? playbook.copy.en;
  const [copied, setCopied] = useState(false);

  const copyCounter = async () => {
    await copyText(copy.counter);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,0.75fr)]">
      <div className="paper-sheet paper-sheet--fold px-6 py-7 sm:px-9">
        <div className="tape -top-2 right-12 h-6 w-24" aria-hidden="true" />
        <p className="font-ui text-xs  text-pencil">
          playbook / {playbook.id}
        </p>
        <h1 className="mt-2 font-ui text-3xl font-semibold sm:text-4xl">{copy.title}</h1>
        <p className="mt-2 font-ui text-lg text-ink-soft">{copy.subtitle}</p>

        <div className="mt-6 grid gap-5 border-t-2 border-ink pt-5">
          <section>
            <h2 className="font-ui text-xs  text-red">01 / how it works</h2>
            <p className="doc-text mt-2">{copy.how}</p>
          </section>
          <section className="paper-sheet--lined pl-5">
            <h2 className="font-ui text-xs  text-red">02 / how to spot it</h2>
            <p className="doc-text mt-2">{copy.spot}</p>
            <blockquote className="mt-3 border-l-2 border-red pl-3 font-ui italic text-ink-soft">
              {playbook.example}
            </blockquote>
          </section>
          <section>
            <h2 className="font-ui text-xs  text-green">03 / what to send back</h2>
            <blockquote className="mt-2 border-l-2 border-green pl-3 font-ui text-lg">{copy.counter}</blockquote>
            <button type="button" className="secondary-button mt-3" onClick={() => void copyCounter()}>
              {copied ? t("copied") : t("copy")}
            </button>
          </section>
        </div>
      </div>

      <aside className="grid gap-4">
        <div className="paper-sheet px-5 py-5">
          <p className="font-ui text-xs  text-pencil">file under</p>
          <p className="mt-2 font-ui text-xl font-semibold">
            {severityLabelLocalized(playbook.severity, locale)}
          </p>
          <p className="mt-1 text-sm text-ink-soft">{playbook.docTypes.join(" / ")}</p>
          {playbook.reviewStatus ? (
            <p className="mt-3 text-xs text-pencil">{t("nativeReview")}</p>
          ) : null}
        </div>
        <div className="paper-sheet px-5 py-5">
          <p className="font-ui text-xs  text-pencil">{t("relatedRules")}</p>
          <ul className="mt-3 grid gap-3">
            {playbook.relatedRules.map((ruleId) => (
              <li key={ruleId} className="rounded-xl bg-paper-2 p-3">
                <p className="font-ui text-xs text-pencil">{ruleId}</p>
                <p className="mt-1 text-sm font-semibold">{localizedRuleCopy(ruleId, locale).title}</p>
              </li>
            ))}
          </ul>
        </div>
        <Link href="/playbooks" className="secondary-button">
          {t("playbooksTitle")}
        </Link>
      </aside>
    </article>
  );
}

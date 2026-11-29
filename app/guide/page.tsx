"use client";

import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { useT } from "@/components/providers";

export default function GuidePage() {
  const { t } = useT();

  const steps = [
    {
      title: t("guideStep1Title"),
      body: t("guideStep1Body"),
      link: t("guideStep1Link"),
      href: "/#intake"
    },
    {
      title: t("guideStep2Title"),
      body: t("guideStep2Body"),
      link: t("guideStep2Link"),
      href: "/#decode"
    },
    {
      title: t("guideStep3Title"),
      body: t("guideStep3Body"),
      link: t("guideStep3Link"),
      href: "/result"
    },
    {
      title: t("guideStep4Title"),
      body: t("guideStep4Body"),
      link: t("guideStep4Link"),
      href: "/playbooks"
    }
  ];

  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
      <PageIntro eyebrow={t("guideEyebrow")} titleKey="guideTitle" hintKey="guideLead" />

      <ol className="guide-steps">
        {steps.map((step, index) => (
          <li
            className="guide-step scroll-reveal"
            key={step.title}
            style={{ "--reveal-delay": `${index * 60}ms` } as React.CSSProperties}
          >
            <p className="guide-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</p>
            <div>
              <h2>{step.title}</h2>
              <p>{step.body}</p>
              <Link href={step.href} className="text-button">{step.link}</Link>
            </div>
          </li>
        ))}
      </ol>

      <aside className="guide-tip paper-sheet">
        <h2>{t("guideTipTitle")}</h2>
        <p>{t("guideTipBody")}</p>
      </aside>
    </div>
  );
}

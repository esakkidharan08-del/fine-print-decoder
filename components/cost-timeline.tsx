"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useApp, useT } from "@/components/providers";
import { buildExitCost, formatMoney } from "@/lib/engine";
import { assumptionLabel } from "@/lib/i18n";
import type { Analysis } from "@/lib/engine/types";

function useAnimatedNumber(target: number): number {
  const [value, setValue] = useState(target);
  const previous = useRef(target);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      previous.current = target;
      setValue(target);
      return;
    }

    const from = previous.current;
    const start = performance.now();
    const duration = 520;
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(from + (target - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else previous.current = target;
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  return value;
}

const LINE_LABELS: Record<string, Record<"en" | "ta" | "hi", string>> = {
  deposit: { en: "Deposit at risk", ta: "வைப்புத் தொகை ஆபத்தில்", hi: "जमा राशि जोखिम में" },
  earlyExitPenalty: { en: "Early exit penalty", ta: "முன்கூட்டிய வெளியேறும் அபராதம்", hi: "जल्दी छोड़ने का जुर्माना" },
  lockInRent: { en: "Lock-in month", ta: "பூட்டல் மாதம்", hi: "लॉक-इन महीना" },
  unservedNotice: { en: "Notice not served", ta: "நோட்டிஸ் சேவிக்கப்படவில்லை", hi: "नोटिस नहीं दिया गया" },
  exitCharges: { en: "Exit charges", ta: "வெளியேறும் கட்டணம்", hi: "छोड़ने के शुल्क" },
  recoverableDeposit: { en: "Deposit that may return", ta: "திரும்பக்கூடிய வைப்புத் தொகை", hi: "वापस मिलने वाली जमा राशि" },
  bondRecovery: { en: "Bond recovery", ta: "பத்திரத் தொகை மீட்பு", hi: "बॉन्ड वसूली" },
  unpaidNotice: { en: "Unpaid notice", ta: "ஊதியமற்ற நோட்டிஸ்", hi: "बिना वेतन नोटिस" },
  variablePay: { en: "Variable pay not confirmed", ta: "மாறும் ஊதியம் உறுதியற்றது", hi: "वरिएबल पे अनिश्चित" },
  unusedPrepaid: { en: "Unused prepaid time", ta: "பயன்படுத்தாத முன்பண காலம்", hi: "अनुपयोगी अग्रिम समय" },
  nextCharge: { en: "Next charge", ta: "அடுத்த கட்டணம்", hi: "अगला शुल्क" },
  terminationFee: { en: "Termination fee", ta: "முடிவு செய்யும் கட்டணம்", hi: "समाप्ति शुल्क" },
  prepaymentFee: { en: "Prepayment charge", ta: "முன்கூட்டிய திருப்பிச் செலுத்தும் கட்டணம்", hi: "अग्रिम भुगतान शुल्क" },
  processingFee: { en: "Processing fee", ta: "செயலாக்க கட்டணம்", hi: "प्रक्रिया शुल्क" }
};

export function CostTimeline({ analysis }: { analysis: Analysis }) {
  const { preferences } = useApp();
  const { t } = useT();
  const locale = preferences.locale;
  const [month, setMonth] = useState(6);
  const cost = useMemo(() => buildExitCost(analysis.economics, month, analysis.documentType), [analysis, month]);
  const animated = useAnimatedNumber(cost.total);
  const display = formatMoney(Math.round(animated), cost.currency);

  return (
    <section aria-labelledby="cost-heading" className="paper-sheet px-5 py-6 sm:px-8">
      <p className="font-ui text-xs  text-pencil">{t("costTitle")}</p>
      <h2 id="cost-heading" className="mt-1 font-ui text-2xl font-semibold">{t("costTitle")}</h2>
      <p className="mt-1 text-sm text-ink-soft">{t("costHint")}</p>

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_16rem] md:items-start">
        <div>
          <label htmlFor="exit-month" className="flex items-baseline justify-between text-sm font-semibold">
            <span>{t("month")}</span>
            <span className="font-ui text-2xl">{month}</span>
          </label>
          <input
            id="exit-month"
            type="range"
            min={1}
            max={24}
            step={1}
            value={month}
            onChange={(event) => setMonth(Number(event.target.value))}
            aria-valuetext={`${t("month")} ${month}`}
          />
          <div className="mt-1 flex justify-between font-ui text-xs text-pencil">
            <span>1</span><span>6</span><span>12</span><span>18</span><span>24</span>
          </div>

          <div className="ruler mt-5" aria-hidden="true">
            {Array.from({ length: 24 }, (_, index) => (
              <span key={index} style={{ height: index + 1 === month ? "100%" : undefined }} />
            ))}
          </div>
          <p className="mt-3 font-ui text-xs  text-pencil">
            {cost.reasonKey ?? "estimate"}
          </p>
        </div>

        <div className="rounded-xl border border-ink bg-paper-2 p-4 text-center ">
          <p className="font-ui text-xs  text-pencil">{t("atRisk")}</p>
          <p aria-live="polite" className="mt-2 font-ui text-3xl font-bold leading-none sm:text-4xl">
            {display}
          </p>
          <p className="mt-2 text-xs text-ink-soft">{t("estimateNote")}</p>
        </div>
      </div>

      {cost.available ? (
        <ul className="mt-6 grid gap-1">
          {cost.lines.map((line) => (
            <li key={line.key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper-2 px-3 py-2 text-sm">
              <span className={line.kind === "recoverable" ? "text-green" : ""}>
                {LINE_LABELS[line.key]?.[locale] ?? line.key}
                <span className="ml-2 font-ui text-xs  text-pencil">{line.kind}</span>
              </span>
              <span className="font-ui font-semibold">{formatMoney(line.amount, cost.currency)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-xl bg-paper-2 p-4 text-sm text-ink-soft">{t("noCost")}</p>
      )}

      {analysis.economics.assumptionKeys.length > 0 ? (
        <details className="mt-5">
          <summary className="min-h-[44px] cursor-pointer text-sm font-semibold">{t("showDetails")}</summary>
          <ul className="mt-2 grid gap-1 text-xs text-ink-soft">
            {analysis.economics.assumptionKeys.map((key) => (
              <li key={key}>- {assumptionLabel(key, locale)}</li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

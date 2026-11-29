"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Intake } from "@/components/intake";
import { useApp, useT } from "@/components/providers";
import { copyText } from "@/lib/clipboard";
import { getRuleCopy } from "@/lib/content";
import { analyzeText, buildExitCost, formatMoney } from "@/lib/engine";
import { bandLabelLocalized, DOC_TYPE_LABELS, severityLabelLocalized, UI } from "@/lib/i18n";
import { SAMPLE_RENTAL } from "@/lib/sample";

const EDITED_RENTAL = SAMPLE_RENTAL
  .replace("3 months' rent", "one month's rent")
  .replace("non-refundable", "refundable within 30 days")
  .replace("at the sole discretion of the Landlord and no explanation is required", "with an itemised list");

const HIGH_RISK = new Set(["critical", "high"]);

function ClauseFragment({ plain, onToggle }: { plain: boolean; onToggle: () => void }) {
  const { t } = useT();

  return (
    <div
      className="fragment paper-sheet clause-fragment scroll-reveal"
      style={{ "--reveal-delay": "80ms" } as React.CSSProperties}
      data-ui
    >
      <p className="text-pencil">{t("redlineTitle")}</p>
      {plain ? (
        <p className="doc-text clause-copy">
          {t("clausePlainCopy")}
        </p>
      ) : (
        <p className="doc-text clause-copy">
          The Tenant shall pay a security deposit of <mark className="redline-mark">3 months&apos; rent</mark>.
          Deductions may be made at <mark className="redline-mark">the sole discretion of the Landlord</mark>.
        </p>
      )}
      <div className="margin-note clause-note">
        {plain ? t("clauseNotePlain") : t("clauseNote")}
      </div>
      <button type="button" className="text-button" onClick={onToggle}>
        {plain ? t("xrayHide") : t("xrayShow")}
      </button>
    </div>
  );
}

function ScoreFragment({ edited }: { edited: boolean }) {
  const { preferences } = useApp();
  const { t } = useT();
  const analysis = useMemo(
    () => analyzeText(edited ? EDITED_RENTAL : SAMPLE_RENTAL, { documentType: "rental", source: "text" }),
    [edited]
  );

  return (
    <div
      className="fragment paper-sheet score-fragment scroll-reveal"
      style={{ "--reveal-delay": "80ms" } as React.CSSProperties}
      data-ui
    >
      <p className="text-pencil">{edited ? t("afterEdit") : t("asWritten")}</p>
      <div className="score-readout">
        <span className="score-value">{analysis.score}</span>
        <span className="stamp">{bandLabelLocalized(analysis.band, preferences.locale)}</span>
      </div>
      <div className="score-track" aria-hidden="true">
        <span style={{ width: `${analysis.score}%` }} />
      </div>
      <p className="text-pencil">{analysis.findings.length} {t("flagsInDraft")}</p>
    </div>
  );
}

function CostFragment() {
  const { t } = useT();
  const [month, setMonth] = useState(6);
  const analysis = useMemo(
    () => analyzeText(SAMPLE_RENTAL, { documentType: "rental", source: "text" }),
    []
  );
  const cost = useMemo(
    () => buildExitCost(analysis.economics, month, "rental"),
    [analysis.economics, month]
  );

  return (
    <div
      className="fragment paper-sheet cost-fragment scroll-reveal"
      style={{ "--reveal-delay": "80ms" } as React.CSSProperties}
      data-ui
    >
      <label className="text-pencil" htmlFor="home-cost-month">
        {t("costTitle")}
      </label>
      <p className="cost-value">{formatMoney(cost.total, analysis.economics.currency)}</p>
      <input
        id="home-cost-month"
        type="range"
        min={1}
        max={24}
        value={month}
        onChange={(event) => setMonth(Number(event.target.value))}
        aria-valuetext={`${t("month")} ${month}`}
      />
      <div className="cost-ends text-pencil">
        <span>{t("month")} {month}</span>
        <span>{t("atRisk")}</span>
      </div>
    </div>
  );
}

function AskFragment() {
  const { t } = useT();
  const { preferences } = useApp();
  const ask = getRuleCopy("RENTAL_DEPOSIT_NO_REFUND_TIMELINE", preferences.locale).ask;
  const [draft, setDraft] = useState(ask);
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await copyText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fragment paper-sheet ask-fragment scroll-reveal"
      style={{ "--reveal-delay": "80ms" } as React.CSSProperties}
      data-ui
    >
      <label className="text-pencil" htmlFor="home-ask">
        {t("kitTitle")}
      </label>
      <textarea
        id="home-ask"
        className="field ask-field"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setCopied(false);
        }}
        spellCheck={false}
      />
      <button type="button" className="secondary-button" onClick={() => void copy()}>
        {copied ? t("copied") : t("copy")}
      </button>
    </div>
  );
}

function StoryFragment({ step }: { step: number }) {
  const { preferences } = useApp();
  const { t } = useT();
  const ask = getRuleCopy("RENTAL_DEPOSIT_NO_REFUND_TIMELINE", preferences.locale).ask;

  return (
    <div className="story-inner" data-ui>
      {step === 0 ? (
        <>
          <p className="text-pencil">{t("pasteLabel")}</p>
          <div className="story-field">{t("storyFieldSample")}</div>
          <div className="story-chip">{t("storyStays")}</div>
        </>
      ) : null}
      {step === 1 ? (
        <>
          <p className="text-pencil">{t("storyMatched")}</p>
          <div className="story-row story-row--flag">
            <span>{t("clauseSourceOne")}</span>
            <span>{t("storyDeposit")}</span>
          </div>
          <div className="story-row story-row--flag">
            <span>{t("clauseSourceTwo")}</span>
            <span>{t("storyDeductions")}</span>
          </div>
          <div className="story-row story-row--fair">
            <span>{t("clauseSourceThree")}</span>
            <span>{t("storyFair")}</span>
          </div>
        </>
      ) : null}
      {step === 2 ? (
        <>
          <p className="text-pencil">{t("storyReady")}</p>
          <p className="story-ask">{ask}</p>
          <div className="story-chip">{t("storyCopied")}</div>
        </>
      ) : null}
    </div>
  );
}

function MiniDecode() {
  const router = useRouter();
  const { setAnalysis, setInputText } = useApp();
  const { t, locale } = useT();
  const [draft, setDraft] = useState(UI.en.ctaDraft);
  const [draftLocale, setDraftLocale] = useState(locale);
  const [draftEdited, setDraftEdited] = useState(false);

  useEffect(() => {
    if (draftEdited || draftLocale === locale) return;
    setDraft(UI[locale].ctaDraft);
    setDraftLocale(locale);
  }, [locale, draftEdited, draftLocale]);

  const decode = () => {
    if (!draft.trim()) return;
    setInputText(draft);
    setAnalysis(analyzeText(draft, { documentType: "rental", source: "text" }));
    router.push("/result");
  };

  return (
    <div
      className="cta-fragment scroll-reveal"
      style={{ "--reveal-delay": "100ms" } as React.CSSProperties}
      data-ui
    >
      <p className="text-pencil">{t("decodeDraft")}</p>
      <label className="sr-only" htmlFor="cta-clause">
        {t("pasteLabel")}
      </label>
      <textarea
        id="cta-clause"
        className="field doc-text cta-field"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setDraftEdited(true);
        }}
        spellCheck={false}
      />
      <div className="segmented" role="group" aria-label={t("docType")}>
        <span className="segment segment--active">{DOC_TYPE_LABELS[locale].rental}</span>
        <span className="segment">{DOC_TYPE_LABELS[locale].auto}</span>
      </div>
      <button type="button" className="primary-button" onClick={decode}>
        {t("decodeClause")}
      </button>
    </div>
  );
}

export default function HomePage() {
  const { t } = useT();
  const { preferences } = useApp();
  const [plain, setPlain] = useState(false);
  const [edited, setEdited] = useState(false);
  const [step, setStep] = useState(0);
  const stepRefs = useRef<Array<HTMLElement | null>>([]);

  const analysis = useMemo(
    () => analyzeText(SAMPLE_RENTAL, { documentType: "rental", source: "text" }),
    []
  );

  const riskRows = analysis.findings.filter((finding) => HIGH_RISK.has(finding.severity)).slice(0, 6);
  const noteRows = analysis.findings.filter((finding) => !HIGH_RISK.has(finding.severity)).slice(0, 4);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          const index = Number((visible.target as HTMLElement).dataset.step);
          if (Number.isFinite(index)) setStep(index);
        }
      },
      { rootMargin: "-35% 0px -35% 0px", threshold: [0, 0.25, 0.5] }
    );
    stepRefs.current.forEach((element) => { if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, []);

  const storySteps = [
    { title: t("storyOne"), body: t("storyOneBody") },
    { title: t("storyTwo"), body: t("storyTwoBody") },
    { title: t("storyThree"), body: t("storyThreeBody") }
  ];

  const renderRows = (rows: typeof analysis.findings) => rows.map((finding) => {
    const label = getRuleCopy(finding.ruleId, preferences.locale).title;
    const value = severityLabelLocalized(finding.severity, preferences.locale);
    return (
      <div className="list-row" key={`${finding.ruleId}-${finding.clauseIndex ?? "doc"}`}>
        <span>
          <i className={`list-dot ${HIGH_RISK.has(finding.severity) ? "" : "list-dot--fair"}`} aria-hidden="true" />
          {label}
        </span>
        <span className="list-value">{value}</span>
      </div>
    );
  });

  return (
    <>
      <section className="page-frame hero" id="intake" aria-labelledby="home-heading">
        <div className="hero-copy">
          <h1 id="home-heading" className="hero-headline reveal" style={{ "--delay": "0ms" } as React.CSSProperties}>
            {t("masthead")}
          </h1>
          <p className="hero-support reveal" style={{ "--delay": "120ms" } as React.CSSProperties}>
            {t("subhead")}
          </p>
          <Link href="#decode" className="primary-button hero-action reveal" style={{ "--delay": "200ms" } as React.CSSProperties}>
            {t("decodeDraft")}
          </Link>
          <Link href="/guide" className="text-button hero-guide reveal" style={{ "--delay": "260ms" } as React.CSSProperties}>
            {t("openGuide")}
          </Link>
        </div>
        <div className="hero-stage reveal" style={{ "--delay": "160ms" } as React.CSSProperties}>
          <Intake />
        </div>
      </section>

      <section className="page-frame proof" aria-labelledby="proof-heading">
        <h2 id="proof-heading" className="section-heading scroll-reveal">{t("proofHeading")}</h2>
        <p className="section-support scroll-reveal" style={{ "--reveal-delay": "80ms" } as React.CSSProperties}>{t("proofLead")}</p>
        <div className="proof-grid">
          <div className="proof-tile proof-tile--lead scroll-reveal" style={{ "--reveal-delay": "0ms" } as React.CSSProperties}>
            <h3>{t("proofHeading")}</h3>
          </div>
          {[t("proofRental"), t("proofJob"), t("proofTerms"), t("proofLoan")].map((label, index) => (
            <div className="proof-tile scroll-reveal" style={{ "--reveal-delay": `${index * 70}ms` } as React.CSSProperties} key={label}>
              <h3>{label}</h3>
            </div>
          ))}
        </div>
      </section>

      <section className="page-frame capability" aria-labelledby="capability-heading" id="decode">
        <h2 id="capability-heading" className="section-heading scroll-reveal">{t("capabilityHeading")}</h2>

        <div className="capability-row">
          <div className="scroll-reveal" style={{ "--reveal-delay": "60ms" } as React.CSSProperties}>
            <h3 className="capability-statement">{t("capOne")}</h3>
            <div className="capability-control">
              <button type="button" className="secondary-button" aria-pressed={plain} onClick={() => setPlain((value) => !value)}>
                {plain ? t("xrayHide") : t("xrayShow")}
              </button>
            </div>
          </div>
          <ClauseFragment plain={plain} onToggle={() => setPlain((value) => !value)} />
        </div>

        <div className="capability-row">
          <div className="scroll-reveal" style={{ "--reveal-delay": "60ms" } as React.CSSProperties}>
            <h3 className="capability-statement">{t("capTwo")}</h3>
            <div className="capability-control">
              <button type="button" className="secondary-button" aria-pressed={edited} onClick={() => setEdited((value) => !value)}>
                {edited ? t("asWritten") : t("editClause")}
              </button>
            </div>
          </div>
          <ScoreFragment edited={edited} />
        </div>

        <div className="capability-row">
          <div className="scroll-reveal" style={{ "--reveal-delay": "60ms" } as React.CSSProperties}>
            <h3 className="capability-statement">{t("capThree")}</h3>
            <p className="capability-note">{t("costHint")}</p>
          </div>
          <CostFragment />
        </div>

        <div className="capability-row">
          <div className="scroll-reveal" style={{ "--reveal-delay": "60ms" } as React.CSSProperties}>
            <h3 className="capability-statement">{t("capFour")}</h3>
            <p className="capability-note">{t("kitHint")}</p>
          </div>
          <AskFragment />
        </div>
      </section>

      <section className="page-frame story" aria-labelledby="story-heading">
        <div className="story-steps">
          <h2 id="story-heading" className="section-heading scroll-reveal">{t("storyHeading")}</h2>
          {storySteps.map((item, index) => (
            <button
              type="button"
              key={item.title}
              ref={(element) => { stepRefs.current[index] = element; }}
              data-step={index}
              className={`story-step scroll-reveal ${step === index ? "story-step--active" : ""}`}
              style={{ "--reveal-delay": `${index * 70}ms` } as React.CSSProperties}
              onClick={() => setStep(index)}
            >
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </button>
          ))}
        </div>
        <div className="story-stage">
          <StoryFragment step={step} />
        </div>
      </section>

      <section className="page-frame list-section" aria-labelledby="list-heading">
        <h2 id="list-heading" className="section-heading scroll-reveal">{t("listHeading")}</h2>
        <div className="list-grid">
          <div className="list-column scroll-reveal" style={{ "--reveal-delay": "80ms" } as React.CSSProperties}>
            <p className="list-group">{severityLabelLocalized("high", preferences.locale)}</p>
            {renderRows(riskRows)}
            <p className="list-group">{severityLabelLocalized("caution", preferences.locale)}</p>
            {renderRows(noteRows)}
            <Link href="/playbooks" className="text-button">{t("playbooksTitle")}</Link>
          </div>
        </div>
      </section>

      <section className="cta-section" aria-labelledby="cta-heading">
        <div className="cta-copy scroll-reveal">
          <h2 id="cta-heading" className="cta-line">{t("ctaLine")}</h2>
          <p className="cta-support">{t("ctaSupport")}</p>
        </div>
        <MiniDecode />
      </section>
    </>
  );
}

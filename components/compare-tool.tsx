"use client";

import { useState } from "react";
import { useApp, useT } from "@/components/providers";
import { analyzeText, compareAnalyses, type CompareResult } from "@/lib/engine";
import { localizedRuleCopy } from "@/lib/content";

const DIRECTION_KEYS = {
  improved: "improved",
  worsened: "worsened",
  added: "added",
  removed: "removed",
  neutral: "unchanged"
} as const;

export function CompareTool() {
  const { inputText, setComparison } = useApp();
  const { t } = useT();
  const [beforeText, setBeforeText] = useState(inputText);
  const [afterText, setAfterText] = useState("");
  const [result, setResult] = useState<CompareResult | null>(null);
  const [error, setError] = useState("");

  const run = () => {
    if (!beforeText.trim() || !afterText.trim()) {
      setError(t("errorEmpty"));
      return;
    }
    setError("");
    const before = analyzeText(beforeText);
    const after = analyzeText(afterText, { documentType: before.documentType });
    const comparison = compareAnalyses(before, after);
    setResult(comparison);
    setComparison(comparison);
  };

  const directionClass = (direction: string) => {
    if (direction === "improved") return "text-green";
    if (direction === "worsened" || direction === "removed") return "text-red";
    return "text-pencil";
  };

  return (
    <div>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="paper-sheet px-5 py-5">
          <label htmlFor="before-text" className="font-ui text-xs  text-pencil">
            {t("before")}
          </label>
          <textarea
            id="before-text"
            className="field doc-text mt-2 min-h-[16rem]"
            value={beforeText}
            onChange={(event) => setBeforeText(event.target.value)}
            spellCheck={false}
          />
        </div>
        <div className="paper-sheet px-5 py-5">
          <label htmlFor="after-text" className="font-ui text-xs  text-pencil">
            {t("after")}
          </label>
          <textarea
            id="after-text"
            className="field doc-text mt-2 min-h-[16rem]"
            value={afterText}
            onChange={(event) => setAfterText(event.target.value)}
            spellCheck={false}
          />
        </div>
      </div>

      {error ? <p role="alert" className="mt-4 text-sm font-semibold text-red">{error}</p> : null}

      <button type="button" className="primary-button mt-5" onClick={run}>
        {t("compareButton")}
      </button>

      {result ? (
        <section aria-label="Comparison result" className="mt-8">
          <div className="paper-sheet flex flex-wrap items-center justify-between gap-4 px-5 py-5">
            <div>
              <p className="font-ui text-xs  text-pencil">{t("scoreDelta")}</p>
              <p className={`mt-1 font-ui text-4xl font-bold ${result.scoreDelta >= 0 ? "text-green" : "text-red"}`}>
                {result.scoreDelta >= 0 ? "+" : ""}{result.scoreDelta}
              </p>
            </div>
            <div className="font-ui text-sm">
              <p>{result.bandBefore} <span aria-hidden="true">-&gt;</span> {result.bandAfter}</p>
              <p className="mt-1 text-pencil">
                +{result.summary.improved} / -{result.summary.worsened} / {result.summary.unchanged} same
              </p>
            </div>
          </div>

          <ul className="mt-5 grid gap-4">
            {result.changes.map((change, index) => {
              const rules = change.afterRules.length ? change.afterRules : change.beforeRules;
              return (
                <li key={`${change.clauseId}-${index}`} className="paper-sheet px-5 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-ui text-xs text-pencil">{change.clauseId}</span>
                    <span className={`font-ui text-xs font-bold  ${directionClass(change.direction)}`}>
                      {t(DIRECTION_KEYS[change.direction])}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-4 md:grid-cols-2">
                    <div>
                      <p className="font-ui text-xs  text-pencil">{t("before")}</p>
                      <p className="doc-text mt-1 text-sm">
                        {change.before ? change.before.text : <span className="text-pencil">--</span>}
                      </p>
                    </div>
                    <div className="md:pl-4">
                      <p className="font-ui text-xs  text-pencil">{t("after")}</p>
                      <p className="doc-text mt-1 text-sm">
                        {change.after ? change.after.text : <span className="text-pencil">--</span>}
                      </p>
                    </div>
                  </div>
                  {rules.length ? (
                    <ul className="mt-3 grid gap-1 text-xs text-ink-soft">
                      {rules.map((ruleId) => (
                        <li key={ruleId}>
                          <span className="font-ui text-pencil">{ruleId}</span> / {localizedRuleCopy(ruleId, "en").title}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

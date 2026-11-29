"use client";

import { useState } from "react";
import { useT } from "@/components/providers";

const ENABLED = process.env.NEXT_PUBLIC_AI_EXPLAIN_ENABLED === "true";

export function AiExplain({ clauseText, findingId }: { clauseText: string; findingId: string }) {
  const { t } = useT();
  const [stage, setStage] = useState<"idle" | "consent" | "loading" | "done" | "error">("idle");
  const [answer, setAnswer] = useState("");

  if (!ENABLED) return null;

  const send = async () => {
    setStage("loading");
    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clause: clauseText.slice(0, 3000), findingId, consent: true })
      });
      if (!response.ok) throw new Error("request failed");
      const data = (await response.json()) as { explanation?: string };
      setAnswer(data.explanation ?? "");
      setStage("done");
    } catch {
      setStage("error");
    }
  };

  return (
    <div className="mt-4 rounded-xl bg-paper-2 p-3">
      {stage === "idle" ? (
        <button type="button" className="text-xs font-semibold underline" onClick={() => setStage("consent")}>
          {t("aiButton")}
        </button>
      ) : null}

      {stage === "consent" ? (
        <div className="mt-1">
          <p className="text-xs leading-relaxed">{t("aiConsent")}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className="secondary-button min-h-[36px] text-xs" onClick={() => void send()}>
              {t("aiConfirm")}
            </button>
            <button type="button" className="secondary-button min-h-[36px] text-xs" onClick={() => setStage("idle")}>
              {t("aiCancel")}
            </button>
          </div>
        </div>
      ) : null}

      {stage === "loading" ? <p className="text-xs">{t("aiSending")}</p> : null}
      {stage === "done" ? <p className="doc-text mt-1 text-xs">{answer}</p> : null}
      {stage === "error" ? <p className="text-xs font-semibold text-red">{t("aiError")}</p> : null}
    </div>
  );
}

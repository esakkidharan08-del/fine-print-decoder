"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { useApp, useT } from "@/components/providers";
import { DOC_TYPE_LABELS } from "@/lib/i18n";
import { analyzeText, type Analysis, type DocumentTypeChoice } from "@/lib/engine";
import { extractFile } from "@/lib/extract";
import { SAMPLE_RENTAL } from "@/lib/sample";

const TYPES: DocumentTypeChoice[] = ["auto", "rental", "employment", "terms", "loan"];

export function Intake() {
  const router = useRouter();
  const { t } = useT();
  const { preferences, setAnalysis, setInputText, inputText } = useApp();
  const [docType, setDocType] = useState<DocumentTypeChoice>("auto");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const runAnalysis = (text: string, source: Analysis["source"] = "text") => {
    const analysis = analyzeText(text, { documentType: docType, source });
    setInputText(text);
    setAnalysis(analysis);
    router.push("/result");
  };

  const decode = () => {
    if (!inputText.trim()) {
      setError(t("errorEmpty"));
      return;
    }
    setError("");
    runAnalysis(inputText);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setBusy(true);
    setMessage(file.type.startsWith("image/") ? t("ocrWorking") : t("analyzing"));
    try {
      const result = await extractFile(file);
      if (!result.text.trim()) throw new Error("empty");
      if (result.quality === "low") {
        setMessage(t("ocrNote"));
      }
      runAnalysis(result.text, result.source);
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : "";
      setError(reason.includes("size") ? t("errorSize") : t("errorFile"));
      setMessage("");
    } finally {
      setBusy(false);
    }
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const loadSample = () => {
    setDocType("rental");
    setError("");
    setMessage("");
    setInputText(SAMPLE_RENTAL);
    const analysis = analyzeText(SAMPLE_RENTAL, { documentType: "rental", source: "text" });
    setAnalysis(analysis);
    router.push("/result");
  };

  return (
    <section aria-labelledby="intake-heading" className="paper-sheet mx-auto w-full max-w-3xl" data-ui>
      <div className="intake-head px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="intake-heading" className="font-ui text-xl font-semibold sm:text-2xl">
            {t("pasteLabel")}
          </h2>
          <span className="font-ui text-pencil">{t("privacyLine")}</span>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{t("pasteHint")}</p>
      </div>

      <div className="px-5 py-5 sm:px-6">
        <div className="mb-4">
          <p className="mb-2 font-ui text-xs  text-pencil">{t("docType")}</p>
          <div className="tab-strip" role="tablist" aria-label={t("docType")}>
            {TYPES.map((type) => (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={docType === type}
                className="tab-button"
                onClick={() => setDocType(type)}
              >
                {DOC_TYPE_LABELS[preferences.locale][type]}
              </button>
            ))}
          </div>
        </div>

        <label htmlFor="document-text" className="sr-only">
          {t("pasteLabel")}
        </label>
        <textarea
          id="document-text"
          className="field doc-text min-h-[15rem] resize-y"
          value={inputText}
          onChange={(event) => {
            setInputText(event.target.value);
            setError("");
          }}
          placeholder="1. Parties and Premises&#10;This agreement is made between..."
          spellCheck={false}
        />

        <div
          className={`drop-zone mt-4 ${dragging ? "drop-zone--active" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <p className="text-sm font-semibold">{dragging ? t("dropHere") : t("uploadLabel")}</p>
          <p className="mt-1 text-xs text-ink-soft">PDF, DOCX, PNG, JPG, WEBP</p>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*"
            className="sr-only"
            onChange={onFileChange}
          />
          <button
            type="button"
            className="secondary-button mt-3"
            onClick={() => fileRef.current?.click()}
          >
            {t("chooseFile")}
          </button>
        </div>

        {message ? (
          <p aria-live="polite" className="mt-3 text-sm font-semibold text-green">
            {message}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="error-box mt-3">
            {error}
          </p>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="button" className="primary-button" onClick={decode} disabled={busy}>
            {busy ? t("analyzing") : t("analyze")}
          </button>
          <button type="button" className="secondary-button" onClick={loadSample} disabled={busy}>
            {t("sampleButton")}
          </button>
        </div>
      </div>
    </section>
  );
}

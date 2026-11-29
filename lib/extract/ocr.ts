"use client";

import type { ExtractResult } from "./index";

export type OcrImage = File | Blob | HTMLImageElement | string;

interface OcrPage {
  text: string;
  confidence: number;
}

interface OcrWorker {
  recognize(
    image: OcrImage,
    options: Record<string, unknown>,
    output: { text: boolean }
  ): Promise<{ data: OcrPage }>;
  terminate(): Promise<unknown>;
}

interface OcrModule {
  createWorker(
    langs: string,
    oem: number,
    options: Record<string, unknown>
  ): Promise<OcrWorker>;
}

const TESSERACT_OPTIONS = {
  langPath: "/tesseract",
  corePath: "/tesseract",
  workerPath: "/tesseract/worker.min.js",
  gzip: false
};

function loadOcrModule(): Promise<OcrModule> {
  return import("tesseract.js").then((module) => {
    const candidate = (module as unknown as { default?: unknown }).default ?? module;
    if (typeof (candidate as { createWorker?: unknown }).createWorker !== "function") {
      throw new Error("The OCR engine could not be loaded.");
    }
    return candidate as OcrModule;
  });
}

export async function extractOcr(image: OcrImage): Promise<ExtractResult> {
  if (typeof image === "string" && /^https?:\/\//i.test(image)) {
    throw new Error("OCR accepts local images only. Remote images are never fetched.");
  }

  const { createWorker } = await loadOcrModule();
  const worker = await createWorker("eng", 1, TESSERACT_OPTIONS);

  try {
    const result = await worker.recognize(image, {}, { text: true });
    const text = (result.data.text ?? "").trim();
    return {
      text,
      source: "ocr",
      quality: result.data.confidence < 60 ? "low" : "good"
    };
  } finally {
    await worker.terminate();
  }
}

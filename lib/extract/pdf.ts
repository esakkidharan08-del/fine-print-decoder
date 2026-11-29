"use client";

import type { ExtractResult } from "./index";

export const PDF_WORKER_SRC = "/pdf.worker.min.mjs";

interface PdfTextItem {
  str: string;
  transform: number[];
}

function toTextItem(value: unknown): PdfTextItem | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as { str?: unknown; transform?: unknown };
  const transform = candidate.transform;
  if (typeof candidate.str !== "string") return null;
  if (!Array.isArray(transform) || transform.length < 6) return null;
  if (!transform.every((entry: unknown) => typeof entry === "number")) return null;
  return { str: candidate.str, transform: transform as number[] };
}

export async function setupPdfWorker(): Promise<typeof import("pdfjs-dist")> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
  return pdfjs;
}

function pageText(items: PdfTextItem[]): string {
  items.sort((a, b) => {
    const y = b.transform[5] - a.transform[5];
    return Math.abs(y) > 0.5 ? y : a.transform[4] - b.transform[4];
  });

  const lines: string[] = [];
  let current: string[] = [];
  let previousY: number | null = null;

  for (const item of items) {
    const y = item.transform[5];
    if (previousY !== null && Math.abs(y - previousY) > 1) {
      lines.push(current.join(""));
      current = [];
    }
    current.push(item.str);
    previousY = y;
  }
  if (current.length > 0) lines.push(current.join(""));

  return lines.join("\n");
}

export async function extractPdf(input: File | Blob | ArrayBuffer): Promise<ExtractResult> {
  const pdfjs = await setupPdfWorker();
  const data = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(await input.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data, useSystemFonts: true });
  const document = await loadingTask.promise;

  try {
    const pages: string[] = [];

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const items: PdfTextItem[] = [];

      for (const raw of content.items) {
        const item = toTextItem(raw);
        if (item) items.push(item);
      }

      pages.push(pageText(items));
    }

    const text = pages.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
    return {
      text,
      source: "pdf",
      pages: document.numPages,
      quality: text.length > 0 ? "good" : "low"
    };
  } finally {
    await document.destroy();
  }
}

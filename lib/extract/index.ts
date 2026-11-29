"use client";

import { extractDocx } from "./docx";
import { extractOcr } from "./ocr";
import { extractPdf } from "./pdf";

export type { OcrImage } from "./ocr";
export { setupPdfWorker } from "./pdf";

export interface ExtractResult {
  text: string;
  source: "pdf" | "docx" | "ocr";
  pages?: number;
  quality?: "good" | "low";
}

export type ExtractKind = "pdf" | "docx" | "image" | "unsupported";

export const MAX_FILE_BYTES = 15 * 1024 * 1024;

const PDF_TYPES = new Set(["application/pdf", "application/x-pdf"]);
const DOCX_TYPES = new Set([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
]);
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif", "bmp", "tif", "tiff"]);

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

export function detectKind(file: File): ExtractKind {
  const mime = file.type.toLowerCase();
  const extension = extensionOf(file.name.toLowerCase());

  if (PDF_TYPES.has(mime) || extension === "pdf") return "pdf";
  if (DOCX_TYPES.has(mime) || extension === "docx") return "docx";
  if (mime.startsWith("image/") || IMAGE_EXTENSIONS.has(extension)) return "image";
  return "unsupported";
}

export async function extractFile(file: File): Promise<ExtractResult> {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("This file is over 15 MB. Try a smaller PDF, DOCX, or image.");
  }

  const kind = detectKind(file);
  if (kind === "pdf") return extractPdf(file);
  if (kind === "docx") return extractDocx(file);
  if (kind === "image") return extractOcr(file);

  const suffix = file.name ? ` "${file.name}"` : "";
  throw new Error(`Unsupported file${suffix}. Upload a PDF, DOCX, or image (PNG, JPG, WebP).`);
}

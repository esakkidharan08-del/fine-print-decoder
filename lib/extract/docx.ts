"use client";

import type { ExtractResult } from "./index";

interface MammothResult {
  value: string;
}

interface MammothLike {
  convertToHtml(input: { arrayBuffer: ArrayBuffer }): Promise<MammothResult>;
}

function isMammoth(value: unknown): value is MammothLike {
  if (typeof value !== "object" || value === null) return false;
  return typeof (value as { convertToHtml?: unknown }).convertToHtml === "function";
}

function tidy(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

function textFromNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
  if (node.nodeType !== Node.ELEMENT_NODE) return "";

  const element = node as Element;
  const tag = element.tagName.toLowerCase();
  const inner = Array.from(element.childNodes).map(textFromNode).join("");
  const block = (content: string) => `\n\n${content.trim()}\n\n`;

  if (tag === "br") return "\n";
  if (/^h[1-6]$/.test(tag)) {
    const level = Number(tag[1]);
    return block(`${"#".repeat(level)} ${inner}`);
  }
  if (tag === "p" || tag === "div" || tag === "section" || tag === "article" || tag === "blockquote") {
    return block(inner);
  }
  if (tag === "li") return `\n- ${inner.trim()}`;
  if (tag === "tr") return `\n${inner.trim()}`;
  if (tag === "td" || tag === "th") return `\t${inner.trim()}`;
  return inner;
}

function htmlToText(html: string): string {
  if (typeof DOMParser !== "undefined") {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    return tidy(textFromNode(parsed.body));
  }

  return tidy(
    decodeEntities(
      html
        .replace(/<\s*br\s*\/?\s*>/gi, "\n")
        .replace(/<\s*(h[1-6])(?:\s[^>]*)?\s*>/gi, (_, level: string) => `\n\n${"#".repeat(Number(level[1]))} `)
        .replace(/<\s*\/\s*(?:p|h[1-6]|li|tr|div|section|article|blockquote)\s*>/gi, "\n\n")
        .replace(/<[^>]+>/g, "")
    )
  );
}

export async function extractDocx(input: File | Blob | ArrayBuffer): Promise<ExtractResult> {
  const arrayBuffer = input instanceof ArrayBuffer ? input : await input.arrayBuffer();
  const mammothModule = await import("mammoth");
  const candidate = (mammothModule as unknown as { default?: unknown }).default ?? mammothModule;

  if (!isMammoth(candidate)) {
    throw new Error("The DOCX reader could not be loaded.");
  }

  const result = await candidate.convertToHtml({ arrayBuffer });
  const text = htmlToText(result.value);

  return {
    text,
    source: "docx",
    quality: text.length > 0 ? "good" : "low"
  };
}

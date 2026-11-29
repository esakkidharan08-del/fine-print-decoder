import type { Clause } from "./types";

interface Line {
  text: string;
  start: number;
  end: number;
}

const NUMBERED =
  /^(?:\d+(?:\.\d+)*[.)]?|(?:article|section|clause|part)\s+[0-9ivx]+[.:)]?)\s+/i;
const ALL_CAPS_HEADING = /^[A-Z][A-Z0-9 &,'()/.-]{3,80}$/;
const BULLET = /^(?:[-*•]|\(?[a-z]\))\s+/i;

function splitLines(text: string): Line[] {
  const lines: Line[] = [];
  let start = 0;
  for (let i = 0; i <= text.length; i += 1) {
    if (i === text.length || text[i] === "\n") {
      lines.push({ text: text.slice(start, i), start, end: i });
      start = i + 1;
    }
  }
  return lines;
}

function trimBlock(text: string, start: number, end: number): { start: number; end: number } | null {
  let left = start;
  let right = end;
  while (left < right && /\s/.test(text[left])) left += 1;
  while (right > left && /\s/.test(text[right - 1])) right -= 1;
  if (right - left < 8) return null;
  return { start: left, end: right };
}

function looksLikeHeading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 90) return false;
  if (NUMBERED.test(trimmed)) return true;
  if (ALL_CAPS_HEADING.test(trimmed)) return true;
  return !/[.!?;:]$/.test(trimmed) && trimmed.split(/\s+/).length <= 10;
}

function headingLength(text: string): number {
  const firstLineEnd = text.indexOf("\n");
  const firstLine = firstLineEnd === -1 ? text : text.slice(0, firstLineEnd);
  if (!looksLikeHeading(firstLine)) return 0;
  return firstLineEnd === -1 ? 0 : firstLineEnd + 1;
}

function fallbackChunks(text: string): Array<{ start: number; end: number }> {
  const chunks: Array<{ start: number; end: number }> = [];
  const sentence = /[^.!?]+[.!?]+(?:\s|$)/g;
  let currentStart = 0;
  let currentEnd = 0;
  let match: RegExpExecArray | null;

  while ((match = sentence.exec(text)) !== null) {
    const end = match.index + match[0].length;
    if (currentEnd === 0) currentStart = match.index;
    currentEnd = end;
    if (currentEnd - currentStart >= 700) {
      const trimmed = trimBlock(text, currentStart, currentEnd);
      if (trimmed) chunks.push(trimmed);
      currentStart = end;
      currentEnd = 0;
    }
  }

  if (currentEnd > 0) {
    const trimmed = trimBlock(text, currentStart, Math.max(currentEnd, currentStart + 1));
    if (trimmed) chunks.push(trimmed);
  }

  if (chunks.length === 0) {
    const trimmed = trimBlock(text, 0, text.length);
    if (trimmed) chunks.push(trimmed);
  }

  return chunks;
}

export function segmentClauses(input: string): Clause[] {
  const text = input.replace(/\r\n?/g, "\n");
  const lines = splitLines(text);
  const blocks: Array<{ start: number; end: number }> = [];

  let currentStart: number | null = null;
  let currentEnd = 0;
  let currentHasBody = false;

  const close = () => {
    if (currentStart === null) return;
    const trimmed = trimBlock(text, currentStart, currentEnd);
    if (trimmed) blocks.push(trimmed);
    currentStart = null;
    currentEnd = 0;
    currentHasBody = false;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.text.trim();
    const next = lines.slice(i + 1).find((candidate) => candidate.text.trim().length > 0);

    if (!trimmed) {
      if (currentStart !== null && currentHasBody) close();
      continue;
    }

    const numbered = NUMBERED.test(trimmed);
    const caps = ALL_CAPS_HEADING.test(trimmed) && trimmed.split(/\s+/).length <= 10;
    const bullet = BULLET.test(trimmed);
    const shouldBreak =
      currentStart !== null &&
      currentHasBody &&
      (numbered || (caps && currentEnd - currentStart > 100) || (bullet && currentEnd - currentStart > 260));

    if (shouldBreak) close();

    if (currentStart === null) {
      currentStart = line.start;
      currentHasBody = false;
    }

    currentEnd = line.end;
    if (!numbered && !caps) currentHasBody = true;
    if (numbered && trimmed.split(/\s+/).length > 6) currentHasBody = true;

    if (!next) close();
  }

  close();

  // A heading on its own line should stay attached to the paragraph it names.
  const merged: Array<{ start: number; end: number }> = [];
  for (const block of blocks) {
    const raw = text.slice(block.start, block.end);
    const previous = merged[merged.length - 1];
    const firstLine = raw.split("\n")[0];
    if (
      previous &&
      raw.length < 90 &&
      !NUMBERED.test(firstLine.trim()) &&
      looksLikeHeading(firstLine) &&
      previous.end <= block.start
    ) {
      previous.end = block.end;
    } else {
      merged.push({ ...block });
    }
  }

  const finalBlocks = merged.length > 1 ? merged : fallbackChunks(text);

  return finalBlocks.map((block, index) => {
    const raw = text.slice(block.start, block.end);
    const firstLine = raw.split("\n")[0];
    const heading = looksLikeHeading(firstLine) ? firstLine.trim() : null;
    const headingEnd = heading ? headingLength(raw) : null;
    return {
      id: `C${index + 1}`,
      index,
      heading,
      headingEnd,
      text: raw,
      start: block.start,
      end: block.end
    };
  });
}

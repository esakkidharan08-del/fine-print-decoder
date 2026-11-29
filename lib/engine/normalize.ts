const CHARACTER_MAP: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u2013": "-",
  "\u2014": "-",
  "\u2212": "-",
  "\u00a0": " ",
  "\u2022": " ",
  "\u2026": "..."
};

export interface NormalizedText {
  text: string;
  map: number[];
}

/**
 * Lowercase and collapse whitespace while keeping a map from every normalized
 * character back to its index in the original clause. Rules match against this
 * text, then map the hit back to an exact span for the redline.
 */
export function normalizeWithMap(input: string): NormalizedText {
  const chars: string[] = [];
  const map: number[] = [];
  let lastWasSpace = false;

  for (let i = 0; i < input.length; i += 1) {
    const raw = input[i];
    const replaced = CHARACTER_MAP[raw] ?? raw;

    for (const char of replaced) {
      if (/\s/.test(char)) {
        if (!lastWasSpace) {
          chars.push(" ");
          map.push(i);
          lastWasSpace = true;
        }
        continue;
      }

      const lower = char.toLowerCase();
      for (const output of lower) {
        chars.push(output);
        map.push(i);
      }
      lastWasSpace = false;
    }
  }

  let start = 0;
  let end = chars.length;
  while (start < end && chars[start] === " ") start += 1;
  while (end > start && chars[end - 1] === " ") end -= 1;

  return {
    text: chars.slice(start, end).join(""),
    map: map.slice(start, end)
  };
}

export function normalize(input: string): string {
  return normalizeWithMap(input).text;
}

export function tokenize(input: string): string[] {
  return normalize(input)
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 3);
}

export function similarity(a: string, b: string): number {
  const left = new Set(tokenize(a));
  const right = new Set(tokenize(b));
  if (left.size === 0 && right.size === 0) return 1;
  if (left.size === 0 || right.size === 0) return 0;
  let intersection = 0;
  for (const token of left) {
    if (right.has(token)) intersection += 1;
  }
  return intersection / (left.size + right.size - intersection);
}

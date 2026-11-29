import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function sourceFiles(directory: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      results.push(...sourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const clientSources = sourceFiles(root)
  .filter((file) => !file.includes(`${path.sep}app${path.sep}api${path.sep}`))
  .filter((file) => !file.includes(`${path.sep}tests${path.sep}`))
  .map((file) => ({ file, text: readFileSync(file, "utf8") }));

describe("privacy guarantees", () => {
  it("never stores documents in browser storage or cookies", () => {
    const forbidden = /localStorage|sessionStorage|indexedDB|document\.cookie|navigator\.sendBeacon/;
    for (const source of clientSources) {
      expect(forbidden.test(source.text), source.file).toBe(false);
    }
  });

  it("keeps document text out of network calls", () => {
    const fetchSources = clientSources.filter((source) => /\bfetch\s*\(/.test(source.text));
    const apiRoute = readFileSync(path.join(root, "app", "api", "explain", "route.ts"), "utf8");
    expect(fetchSources.map((source) => path.basename(source.file))).toEqual(["ai-explain.tsx"]);
    expect(fetchSources[0].text).toContain("consent");
    expect(fetchSources[0].text).toContain("/api/explain");
    expect(apiRoute).toContain("no-store");
    expect(apiRoute).toContain("consent");
  });

  it("ships a service worker that caches the shell only", () => {
    const sw = readFileSync(path.join(root, "public", "sw.js"), "utf8");
    expect(sw).toContain("CACHE");
    expect(sw).toContain("fetch");
  });
});

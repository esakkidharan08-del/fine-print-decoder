import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync
} from "node:fs";
import { createRequire } from "node:module";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const tesseractDir = path.join(publicDir, "tesseract");
const copied = [];
const warnings = [];

function warn(message) {
  warnings.push(message);
  console.warn(`[copy-assets] warning: ${message}`);
}

function packageDir(name) {
  for (const entry of [`${name}/package.json`, name]) {
    try {
      const resolved = require.resolve(entry);
      return path.dirname(resolved);
    } catch {
      continue;
    }
  }
  return null;
}

function copyFileSafe(source, destination, label) {
  try {
    if (!source || !existsSync(source)) {
      warn(`${label} not found, skipped`);
      return false;
    }
    mkdirSync(path.dirname(destination), { recursive: true });
    copyFileSync(source, destination);
    copied.push(label);
    return true;
  } catch (error) {
    warn(`could not copy ${label}: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

function copyFilesByPattern(sourceDir, destinationDir, pattern, label) {
  try {
    if (!sourceDir || !existsSync(sourceDir)) {
      warn(`${label} directory not found, skipped`);
      return;
    }
    mkdirSync(destinationDir, { recursive: true });
    const names = readdirSync(sourceDir).filter((name) => pattern.test(name));
    for (const name of names) {
      copyFileSafe(path.join(sourceDir, name), path.join(destinationDir, name), `${label}/${name}`);
    }
    if (names.length === 0) warn(`${label} had no matching files`);
  } catch (error) {
    warn(`could not read ${label}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function copyDirectorySafe(source, destination, label) {
  try {
    if (!source || !existsSync(source)) {
      warn(`${label} directory not found, skipped`);
      return false;
    }
    mkdirSync(destination, { recursive: true });
    cpSync(source, destination, { recursive: true, force: true });
    copied.push(label);
    return true;
  } catch (error) {
    warn(`could not copy ${label}: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

function copyPdfWorker() {
  const pdfDir = packageDir("pdfjs-dist");
  const worker = pdfDir ? path.join(pdfDir, "build", "pdf.worker.min.mjs") : null;
  copyFileSafe(worker, path.join(publicDir, "pdf.worker.min.mjs"), "pdf.worker.min.mjs");
}

function copyTesseractWorker() {
  const tesseractDirPackage = packageDir("tesseract.js");
  const dist = tesseractDirPackage ? path.join(tesseractDirPackage, "dist") : null;
  copyFilesByPattern(dist, tesseractDir, /^worker.*\.js$/, "tesseract worker");
}

function copyTesseractCore() {
  const coreDir = packageDir("tesseract.js-core");
  if (!coreDir) {
    warn("tesseract.js-core not installed, skipped OCR core");
    return;
  }

  const rootCore = path.join(coreDir, "tesseract-core.wasm.js");
  const distCore = path.join(coreDir, "dist", "tesseract-core.wasm.js");
  const source = existsSync(rootCore) ? coreDir : existsSync(distCore) ? path.join(coreDir, "dist") : coreDir;

  copyDirectorySafe(source, tesseractDir, "tesseract core files");
}

function copyTrainedData() {
  const langDir = packageDir("@tesseract.js-data/eng");
  const candidates = langDir
    ? [
        path.join(langDir, "4.0.0_best_int", "eng.traineddata.gz"),
        path.join(langDir, "4.0.0", "eng.traineddata.gz"),
        path.join(langDir, "eng.traineddata.gz")
      ]
    : [];
  const source = candidates.find((candidate) => existsSync(candidate));

  if (!source) {
    warn("English traineddata not found, skipped OCR language data");
    return;
  }

  copyFileSafe(source, path.join(tesseractDir, "eng.traineddata.gz"), "eng.traineddata.gz");

  try {
    mkdirSync(tesseractDir, { recursive: true });
    writeFileSync(path.join(tesseractDir, "eng.traineddata"), gunzipSync(readFileSync(source)));
    copied.push("eng.traineddata");
  } catch (error) {
    warn(`could not decompress traineddata: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function main() {
  try {
    mkdirSync(publicDir, { recursive: true });
    mkdirSync(tesseractDir, { recursive: true });
    copyPdfWorker();
    copyTesseractWorker();
    copyTesseractCore();
    copyTrainedData();
  } catch (error) {
    warn(`unexpected failure: ${error instanceof Error ? error.message : String(error)}`);
  }

  console.log(`[copy-assets] ${copied.length} asset(s) copied, ${warnings.length} warning(s).`);
}

main();

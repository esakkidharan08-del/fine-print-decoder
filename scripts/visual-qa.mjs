import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const shotDir = path.join(root, "docs", "screenshots");
const resultFile = path.join(root, "docs", "qa-results.json");
const baseUrl = process.env.QA_BASE_URL ?? "http://127.0.0.1:3000";

const candidates = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
].filter(Boolean);

const executablePath = candidates.find((candidate) => existsSync(candidate));
if (!executablePath) throw new Error("Set CHROME_PATH to a Chrome or Edge executable.");

mkdirSync(shotDir, { recursive: true });

const checks = [];
const consoleErrors = [];
const pageErrors = [];
const documentRequests = [];

function check(name, passed, detail) {
  checks.push({ name, passed, detail });
  console.log(`${passed ? "PASS" : "FAIL"} ${name}: ${detail}`);
}

function watch(page, label) {
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push({ label, text: message.text(), url: message.location().url });
    }
  });
  page.on("pageerror", (error) => pageErrors.push(`${label}: ${error.message}`));
  page.on("request", (request) => {
    if (request.method() === "POST" && request.url().includes("/api/explain")) {
      documentRequests.push({ label, url: request.url() });
    }
  });
}

async function shot(page, file) {
  await page.screenshot({ path: path.join(shotDir, file), fullPage: true });
}

async function overflow(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }));
}

async function localeLayout(page) {
  return page.evaluate(() => {
    const nodes = [...document.querySelectorAll("h1,h2,h3,p,li,.list-value,.redline-mark")].filter((element) => {
      if (element.closest(".sr-only") || element.closest('nav[aria-label="Mobile"]')) return false;
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    const bad = nodes
      .filter((element) => element.scrollWidth > element.clientWidth + 2)
      .slice(0, 8)
      .map((element) => {
        const label = (element.textContent || "").trim().slice(0, 48);
        return `${element.tagName.toLowerCase()} "${label}" ${element.scrollWidth}/${element.clientWidth}`;
      });
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      bad
    };
  });
}

async function contrastRatios(page) {
  return page.evaluate(() => {
    const rgb = (value) => value.match(/\d+(\.\d+)?/g)?.slice(0, 3).map(Number) ?? [0, 0, 0];
    const luminance = (value) => {
      const [r, g, b] = rgb(value).map((channel) => {
        const scaled = channel / 255;
        return scaled <= 0.03928 ? scaled / 12.92 : Math.pow((scaled + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (foreground, background) => {
      const a = luminance(foreground);
      const b = luminance(background);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
    const pairs = [
      ["body copy", ".doc-text", ".paper-sheet"],
      ["margin note", ".margin-note", ".paper-sheet"],
      ["metadata", ".text-pencil", ".paper-sheet"]
    ];
    return pairs.map(([name, textSelector, surfaceSelector]) => {
      const element = document.querySelector(textSelector);
      const surface = element?.closest(surfaceSelector) ?? document.querySelector(surfaceSelector);
      if (!element || !surface) return { name, ratio: null };
      return {
        name,
        ratio: Number(
          ratio(getComputedStyle(element).color, getComputedStyle(surface).backgroundColor).toFixed(2)
        )
      };
    });
  });
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"]
});

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  watch(page, "desktop");

  const home = await page.goto(baseUrl, { waitUntil: "networkidle" });
  check("home loads", home?.ok() === true, `HTTP ${home?.status()}`);
  check("masthead visible", await page.getByRole("heading", { level: 1 }).isVisible(), "H1 present");
  const homeGuideLinks = await page.getByRole("link", { name: "Open the guide" }).count();
  check("home offers a guide link", homeGuideLinks === 1, `${homeGuideLinks} guide link(s)`);

  const desktopOverflow = await overflow(page);
  check(
    "desktop has no horizontal overflow",
    desktopOverflow.scrollWidth <= desktopOverflow.innerWidth,
    `${desktopOverflow.scrollWidth}px scroll width at ${desktopOverflow.innerWidth}px viewport`
  );

  await shot(page, "01-home-desktop.png");

  await page.keyboard.press("Tab");
  const focused = await page.evaluate(() => ({
    cls: document.activeElement?.className ?? "",
    text: document.activeElement?.textContent?.trim() ?? ""
  }));
  check(
    "skip link receives first Tab",
    focused.cls.includes("skip-link"),
    `focused element: ${focused.text || focused.cls}`
  );

  await page.locator("select:visible").first().selectOption("ta");
  const tamilLang = await page.evaluate(() => document.documentElement.lang);
  check("language control switches document language", tamilLang === "ta", `html lang=${tamilLang}`);
  await shot(page, "02-home-tamil.png");

  await page.locator("select:visible").first().selectOption("hi");
  const hindiLang = await page.evaluate(() => document.documentElement.lang);
  check("Hindi is selectable", hindiLang === "hi", `html lang=${hindiLang}`);

  for (const width of [1440, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 768) {
      const menu = page.locator("details").first();
      if (await menu.locator("summary").isVisible() && (await menu.getAttribute("open")) === null) {
        await menu.locator("summary").click();
      }
    }
    for (const locale of ["en", "ta", "hi"]) {
      await page.locator("select:visible").first().selectOption(locale);
      const layout = await localeLayout(page);
      check(
        `${width}px ${locale} text fits`,
        layout.scrollWidth <= layout.innerWidth && layout.bad.length === 0,
        layout.bad.length
          ? layout.bad.join(" | ")
          : `${layout.scrollWidth}px scroll width at ${layout.innerWidth}px viewport`
      );
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("select:visible").first().selectOption("en");
  await page.getByRole("button", { name: /large text/i }).click();
  const largeText = await page.evaluate(() => document.documentElement.classList.contains("large-text"));
  check("large text mode toggles", largeText, `large-text class=${largeText}`);

  await page.getByRole("button", { name: /high contrast/i }).click();
  const highContrast = await page.evaluate(() => document.documentElement.classList.contains("high-contrast"));
  check("high contrast mode toggles", highContrast, `high-contrast class=${highContrast}`);
  await shot(page, "03-home-accessibility.png");

  const ratios = await contrastRatios(page);
  check(
    "representative text meets WCAG AA contrast",
    ratios.every((entry) => entry.ratio !== null && entry.ratio >= 4.5),
    ratios.map((entry) => `${entry.name} ${entry.ratio}:1`).join(", ")
  );

  await page.getByRole("button", { name: /high contrast/i }).click();
  await page.getByRole("button", { name: /large text/i }).click();

  const navHrefs = await page.locator('nav[aria-label="Primary"] a').evaluateAll((links) =>
    links.map((link) => link.getAttribute("href"))
  );
  let navStatus = "all destinations present";
  for (const href of navHrefs) {
    const response = await page.request.get(new URL(href, baseUrl).toString());
    if (!response.ok()) navStatus = `${href} returned ${response.status()}`;
  }
  check("primary nav destinations exist", navStatus === "all destinations present", navStatus);

  await page.getByRole("button", { name: "Decode this document" }).click();
  const emptyError = page.getByRole("alert").filter({ hasText: "Paste some text" }).first();
  check(
    "empty input shows an error",
    await emptyError.isVisible(),
    (await emptyError.textContent()) ?? ""
  );

  await page.getByRole("button", { name: "Load a sample agreement" }).click();
  await page.waitForURL("**/result");
  check("sample opens the result sheet", await page.getByRole("heading", { name: "Your annotated document" }).isVisible(), "result heading visible");
  await shot(page, "04-result-desktop.png");

  await page.getByRole("button", { name: "Show plain language" }).click();
  check("clause x-ray toggles", await page.getByText("Plain language", { exact: true }).first().isVisible(), "plain language column visible");
  await shot(page, "05-result-xray.png");
  await page.getByRole("button", { name: "Show original" }).click();

  await page.locator("#exit-month").fill("12");
  const monthLabel = await page.locator('label[for="exit-month"] span').nth(1).textContent();
  check("cost slider updates", monthLabel?.trim() === "12", `month label=${monthLabel?.trim()}`);

  const costDetails = page.locator("details").filter({ hasText: "Show details" });
  if (await costDetails.count()) {
    await costDetails.locator("summary").click();
    check("cost assumptions open", await costDetails.locator("ul li").first().isVisible(), "assumption list visible");
  } else {
    check("cost assumptions open", true, "no assumptions in sample");
  }

  await page.evaluate(() => {
    window.__printCalled = false;
    window.print = () => {
      window.__printCalled = true;
    };
  });
  await page.getByRole("button", { name: "Print checklist" }).click();
  const printCalled = await page.evaluate(() => window.__printCalled === true);
  check("print checklist button calls print", printCalled, `print called=${printCalled}`);

  const copyButton = page.getByRole("button", { name: "Copy message" }).first();
  if (await copyButton.count()) {
    await copyButton.click();
    const copied = await page.getByRole("button", { name: "Copied" }).first().isVisible();
    check("copy message gives feedback", copied, "button changed to Copied");
  } else {
    check("copy message gives feedback", false, "no copy button found");
  }

  const storage = await page.evaluate(() => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookies: document.cookie.length
  }));
  check(
    "no document storage is written",
    storage.local === 0 && storage.session === 0 && storage.cookies === 0,
    JSON.stringify(storage)
  );

  await page.reload({ waitUntil: "networkidle" });
  check(
    "result refresh shows empty state",
    await page.getByRole("heading", { name: "Nothing is open yet" }).isVisible(),
    "React-only state confirmed"
  );

  await page.goto(new URL("/compare", baseUrl).toString(), { waitUntil: "networkidle" });
  await page.locator("#before-text").fill("The tenant shall pay a deposit of three months rent. The landlord may deduct at sole discretion.");
  await page.locator("#after-text").fill("The tenant shall pay a deposit of one month rent. Deductions require an itemised list within 30 days.");
  await page.getByRole("button", { name: "Compare versions" }).click();
  check("comparison renders", await page.locator('section[aria-label="Comparison result"]').isVisible(), "result section visible");
  await shot(page, "06-compare.png");

  await page.goto(new URL("/playbooks", baseUrl).toString(), { waitUntil: "networkidle" });
  const allCount = await page.locator("ol > li").count();
  await page.getByRole("button", { name: "Rental agreement" }).click();
  const rentalCount = await page.locator("ol > li").count();
  check("playbook filter narrows the list", rentalCount > 0 && rentalCount < allCount, `${allCount} total, ${rentalCount} rental`);
  await shot(page, "07-playbooks.png");

  await page.getByRole("link", { name: "Read playbook" }).first().click();
  await page.waitForURL("**/playbooks/**");
  check("playbook detail loads", await page.getByRole("heading", { level: 1 }).isVisible(), "detail heading visible");
  await shot(page, "08-playbook-detail.png");

  const guide = await page.goto(new URL("/guide", baseUrl).toString(), { waitUntil: "networkidle" });
  const guideSteps = await page.locator(".guide-step").count();
  check(
    "guide page opens with four steps",
    guide?.ok() === true && guideSteps === 4,
    `HTTP ${guide?.status()}, ${guideSteps} steps`
  );
  const guideLinkFocusable = await page.locator(".guide-step a").first().evaluate((element) => {
    element.focus();
    return document.activeElement === element;
  });
  check("guide step links are keyboard focusable", guideLinkFocusable, `focused=${guideLinkFocusable}`);
  await shot(page, "11-guide.png");

  for (const route of ["/privacy", "/help", "/offline"]) {
    const response = await page.goto(new URL(route, baseUrl).toString(), { waitUntil: "networkidle" });
    const heading = await page.getByRole("heading", { level: 1 }).isVisible();
    check(`static route ${route}`, response?.ok() === true && heading, `HTTP ${response?.status()}, H1 visible=${heading}`);
  }
  await shot(page, "09-privacy.png");

  const missing = await page.goto(new URL("/this-page-does-not-exist", baseUrl).toString(), { waitUntil: "networkidle" });
  check("404 route returns 404", missing?.status() === 404, `HTTP ${missing?.status()}`);

  const mobile = await browser.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
  const mobilePage = await mobile.newPage();
  watch(mobilePage, "mobile");
  await mobilePage.goto(baseUrl, { waitUntil: "networkidle" });
  const mobileOverflow = await overflow(mobilePage);
  check(
    "360px layout has no horizontal overflow",
    mobileOverflow.scrollWidth <= mobileOverflow.innerWidth,
    `${mobileOverflow.scrollWidth}px scroll width at ${mobileOverflow.innerWidth}px viewport`
  );
  await mobilePage.locator("summary").filter({ hasText: "Menu" }).click();
  check("mobile menu opens", await mobilePage.locator('nav[aria-label="Mobile"]').isVisible(), "mobile nav visible");
  await shot(mobilePage, "10-home-mobile-menu.png");

  const tabHeight = await mobilePage.locator(".tab-button").first().evaluate((element) => element.getBoundingClientRect().height);
  check("tap targets meet 44px", tabHeight >= 44, `tab height=${tabHeight}px`);

  const unexpectedConsoleErrors = consoleErrors.filter(
    (entry) => !entry.url.includes("/this-page-does-not-exist")
  );
  check(
    "no unexpected console errors",
    unexpectedConsoleErrors.length === 0,
    unexpectedConsoleErrors.map((entry) => `${entry.label}: ${entry.text} (${entry.url})`).join(" | ") || "none"
  );
  check("no page errors", pageErrors.length === 0, pageErrors.join(" | ") || "none");
  check(
    "no AI route calls with AI off",
    documentRequests.length === 0,
    documentRequests.map((entry) => entry.url).join(" | ") || "none"
  );

  const summary = {
    at: new Date().toISOString(),
    baseUrl,
    executablePath,
    checks,
    consoleErrors,
    unexpectedConsoleErrors,
    pageErrors,
    documentRequests
  };
  writeFileSync(resultFile, `${JSON.stringify(summary, null, 2)}\n`);
  const failed = checks.filter((entry) => !entry.passed);
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed. Report: ${resultFile}`);
  if (failed.length) process.exitCode = 1;
} finally {
  await browser.close();
}

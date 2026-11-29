"use client";

import Link from "next/link";
import { useId } from "react";
import { useApp, useT } from "@/components/providers";
import { LOCALES } from "@/lib/i18n";
import type { Locale } from "@/lib/engine/types";

function NavLinks({ compact = false }: { compact?: boolean }) {
  const { t } = useT();
  const links = [
    { href: "/guide", label: t("navGuide") },
    { href: "/playbooks", label: t("navPlaybooks") },
    { href: "/compare", label: t("navCompare") },
    { href: "/privacy", label: t("navPrivacy") },
    { href: "/help", label: t("navHelp") }
  ];

  return (
    <ul className={compact ? "grid gap-1 p-2" : "flex items-center gap-1"}>
      {links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-ink transition-colors hover:bg-paper-3"
          >
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PreferenceControls() {
  const { preferences, setLocale, toggleLargeText, toggleHighContrast } = useApp();
  const { t } = useT();
  const localeId = useId();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={localeId}>
        {t("language")}
      </label>
      <select
        id={localeId}
        className="field min-h-[44px] w-auto px-2 text-sm font-medium"
        value={preferences.locale}
        onChange={(event) => setLocale(event.target.value as Locale)}
      >
        {LOCALES.map((locale) => (
          <option key={locale.value} value={locale.value}>
            {locale.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="secondary-button min-h-[44px] text-sm"
        aria-pressed={preferences.largeText}
        onClick={toggleLargeText}
      >
        <span aria-hidden="true" className="text-base leading-none">A</span>
        <span>{t("textSize")}</span>
      </button>
      <button
        type="button"
        className="secondary-button min-h-[44px] text-sm"
        aria-pressed={preferences.highContrast}
        onClick={toggleHighContrast}
      >
        <span aria-hidden="true" className="inline-block h-4 w-4 rounded-full bg-ink" />
        <span>{t("contrast")}</span>
      </button>
    </div>
  );
}

export function SiteHeader() {
  const { t } = useT();

  return (
    <header className="sticky top-0 z-40 bg-desk">
      <div className="page-frame flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <Link href="/" className="flex min-h-[44px] items-center gap-2 font-ui font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-base text-paper">
            F<span className="text-red">.</span>
          </span>
          <span className="text-base sm:text-lg">Fine Print Decoder</span>
        </Link>

        <nav aria-label="Primary" className="hidden min-h-[44px] items-center md:flex">
          <NavLinks />
        </nav>

        <div className="ml-auto hidden items-center gap-4 md:flex">
          <span className="hidden text-sm text-ink-soft xl:inline">{t("privacyLine")}</span>
          <PreferenceControls />
        </div>

        <details className="relative ml-auto md:hidden">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center rounded-xl bg-paper-3 px-3 text-sm font-medium marker:hidden">
            {t("menu")}
          </summary>
          <div className="absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-2rem))] rounded-xl bg-paper p-2">
            <nav aria-label="Mobile">
              <NavLinks compact />
            </nav>
            <div className="bg-paper-3 p-3">
              <PreferenceControls />
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}

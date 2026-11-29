"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "@/components/providers";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function SiteFooter() {
  const { t } = useT();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setInstallEvent(null);
  };

  return (
    <footer className="quiet-footer">
      <div className="page-frame quiet-line scroll-reveal">
        <p className="text-ink-soft">{t("disclaimerShort")} {t("pageFooterNote")}</p>
        <nav aria-label="Footer" className="quiet-links">
          <Link href="/playbooks">{t("navPlaybooks")}</Link>
          <Link href="/compare">{t("navCompare")}</Link>
          <Link href="/offline">{t("offlineTitle")}</Link>
          <Link href="/help">{t("navHelp")}</Link>
          <button type="button" onClick={install} disabled={!installEvent || installed}>
            {installed ? t("installed") : t("install")}
          </button>
        </nav>
        <p className="quiet-right">
          {new Date().getFullYear()} <Link href="/privacy">{t("navPrivacy")}</Link>
        </p>
      </div>
    </footer>
  );
}

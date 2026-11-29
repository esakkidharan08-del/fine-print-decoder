"use client";

import Link from "next/link";
import { useT } from "@/components/providers";

export default function NotFound() {
  const { t } = useT();
  return (
    <div className="mx-auto max-w-page px-4 py-16 sm:px-6">
      <div className="paper-sheet mx-auto max-w-xl px-7 py-10 text-center">
        <p className="font-ui text-xs  text-red">404 / missing sheet</p>
        <h1 className="mt-3 font-ui text-3xl font-semibold">{t("notFoundTitle")}</h1>
        <p className="mt-3 text-sm text-ink-soft">{t("notFoundBody")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="primary-button">{t("backHome")}</Link>
          <Link href="/playbooks" className="secondary-button">{t("playbooksTitle")}</Link>
        </div>
      </div>
    </div>
  );
}

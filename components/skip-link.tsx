"use client";

import { useT } from "@/components/providers";

export function SkipLink() {
  const { t } = useT();
  return (
    <a className="skip-link font-ui" href="#main-content">
      {t("skip")}
    </a>
  );
}

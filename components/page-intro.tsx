"use client";

import { useT } from "@/components/providers";

export function PageIntro({
  eyebrow,
  titleKey,
  hintKey
}: {
  eyebrow: string;
  titleKey: string;
  hintKey: string;
}) {
  const { t } = useT();
  return (
    <div className="mb-7 border-y-2 border-ink py-5">
      <p className="font-ui text-xs  text-pencil">{eyebrow}</p>
      <h1 className="mt-2 font-ui text-3xl font-semibold sm:text-4xl">{t(titleKey)}</h1>
      <p className="mt-2 max-w-2xl font-ui text-lg text-ink-soft">{t(hintKey)}</p>
    </div>
  );
}

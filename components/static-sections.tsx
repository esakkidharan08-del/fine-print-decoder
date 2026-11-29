"use client";

import { useT } from "@/components/providers";

export function StaticSections({
  sections
}: {
  sections: Array<{ headingKey: string; bodyKey: string; note?: boolean }>;
}) {
  const { t } = useT();
  return (
    <div className="grid gap-4">
      {sections.map((section, index) => (
        <section key={section.headingKey} className="paper-sheet px-5 py-5 sm:px-7">
          <div className="flex items-baseline gap-3">
            <span className="font-ui text-xs text-red">{String(index + 1)}</span>
            <h2 className="font-ui text-xl font-semibold">{t(section.headingKey)}</h2>
          </div>
          <p className={`mt-2 max-w-prose text-sm leading-relaxed ${section.note ? "text-red" : "text-ink-soft"}`}>
            {t(section.bodyKey)}
          </p>
        </section>
      ))}
    </div>
  );
}

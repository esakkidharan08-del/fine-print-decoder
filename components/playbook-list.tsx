"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useApp, useT } from "@/components/providers";
import { PLAYBOOKS } from "@/lib/content";
import { DOC_TYPE_LABELS, severityLabelLocalized } from "@/lib/i18n";
import type { DocType } from "@/lib/engine/types";

const FILTERS: Array<DocType | "all"> = ["all", "rental", "employment", "terms", "loan"];

export function PlaybookList() {
  const { preferences } = useApp();
  const { t } = useT();
  const locale = preferences.locale;
  const [filter, setFilter] = useState<DocType | "all">("all");
  const playbooks = useMemo(
    () => PLAYBOOKS.filter((playbook) => filter === "all" || playbook.docTypes.includes(filter)),
    [filter]
  );

  return (
    <div>
      <div className="tab-strip" role="group" aria-label="Filter playbooks">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            className="tab-button"
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {item === "all" ? "All" : DOC_TYPE_LABELS[locale][item]}
          </button>
        ))}
      </div>

      <ol className="mt-6 grid gap-4 md:grid-cols-2">
        {playbooks.map((playbook, index) => {
          const copy = playbook.copy[locale] ?? playbook.copy.en;
          return (
            <li key={playbook.id} className="paper-sheet flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="font-ui text-xs text-pencil">{String(index + 1)}</span>
                <span className="font-ui text-xs font-bold  text-red">
                  {severityLabelLocalized(playbook.severity, locale)}
                </span>
              </div>
              <h2 className="mt-2 font-ui text-2xl font-semibold">{copy.title}</h2>
              <p className="mt-1 text-sm text-ink-soft">{copy.subtitle}</p>
              <p className="doc-text mt-4 flex-1 text-sm">{copy.spot}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="font-ui text-xs  text-pencil">
                  {playbook.docTypes.join(" / ")}
                </span>
                <Link
                  href={`/playbooks/${playbook.slug}`}
                  className="inline-flex min-h-[44px] items-center font-semibold text-red underline"
                >
                  {t("readPlaybook")}
                </Link>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { StaticSections } from "@/components/static-sections";

export const metadata: Metadata = {
  title: "Help and limitations",
  description: "What the heuristic engine can and cannot tell you."
};

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
      <PageIntro eyebrow="read this too" titleKey="helpTitle" hintKey="helpBody" />
      <StaticSections
        sections={[
          { headingKey: "disclaimerShort", bodyKey: "noFindings" },
          { headingKey: "ocrNote", bodyKey: "localReadingBody" },
          { headingKey: "nativeReview", bodyKey: "pageFooterNote" },
          { headingKey: "askLawyer", bodyKey: "legalTodo", note: true }
        ]}
      />
    </div>
  );
}

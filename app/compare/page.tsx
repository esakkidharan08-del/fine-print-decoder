import type { Metadata } from "next";
import { CompareTool } from "@/components/compare-tool";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = {
  title: "Compare two versions",
  description: "Paste an original and revised agreement and see which clauses improved, worsened or disappeared."
};

export default function ComparePage() {
  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
      <PageIntro
        eyebrow="revision desk"
        titleKey="compareTitle"
        hintKey="compareHint"
      />
      <CompareTool />
    </div>
  );
}

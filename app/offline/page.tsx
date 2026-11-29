import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { StaticSections } from "@/components/static-sections";

export const metadata: Metadata = {
  title: "Offline reading",
  description: "The document decoder and rule engine work without a network."
};

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
      <PageIntro eyebrow="no signal needed" titleKey="offlineTitle" hintKey="offlineBody" />
      <StaticSections
        sections={[
          { headingKey: "localReading", bodyKey: "localReadingBody" },
          { headingKey: "noStorage", bodyKey: "noStorageBody" },
          { headingKey: "install", bodyKey: "ocrNote" }
        ]}
      />
    </div>
  );
}

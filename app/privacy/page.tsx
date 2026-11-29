import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { StaticSections } from "@/components/static-sections";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Documents are read in your browser tab. No accounts, no database, no analytics, no cookies."
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
      <PageIntro eyebrow="the promise" titleKey="privacyTitle" hintKey="privacyIntro" />
      <StaticSections
        sections={[
          { headingKey: "noStorage", bodyKey: "noStorageBody" },
          { headingKey: "noCookies", bodyKey: "noCookiesBody" },
          { headingKey: "localReading", bodyKey: "localReadingBody" },
          { headingKey: "aiTitle", bodyKey: "aiBody" },
          { headingKey: "rateLimit", bodyKey: "rateLimit", note: false }
        ]}
      />
      <p className="mt-8 rounded-xl bg-paper-2 p-4 text-xs text-ink-soft">
        [TODO: verify the hosted privacy notice with a lawyer or your organisation before launch.]
      </p>
    </div>
  );
}

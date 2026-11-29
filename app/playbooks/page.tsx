import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { PlaybookList } from "@/components/playbook-list";

export const metadata: Metadata = {
  title: "Trap playbooks",
  description: "Twenty-five named contract traps, with the wording to spot and a sentence to send back."
};

export default function PlaybooksPage() {
  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
      <PageIntro
        eyebrow="the shelf"
        titleKey="playbooksTitle"
        hintKey="playbooksHint"
      />
      <PlaybookList />
    </div>
  );
}

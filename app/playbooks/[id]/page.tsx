import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PLAYBOOKS, getPlaybookBySlug } from "@/lib/content";
import { PlaybookDetail } from "@/components/playbook-detail";

export function generateStaticParams() {
  return PLAYBOOKS.map((playbook) => ({ id: playbook.slug }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const playbook = getPlaybookBySlug(id);
  if (!playbook) return { title: "Playbook not found" };
  return {
    title: playbook.copy.en.title,
    description: playbook.copy.en.subtitle
  };
}

export default async function PlaybookPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const playbook = getPlaybookBySlug(id);
  if (!playbook) notFound();
  return (
    <div className="mx-auto max-w-page px-4 py-8 sm:px-6">
      <PlaybookDetail playbook={playbook} />
    </div>
  );
}

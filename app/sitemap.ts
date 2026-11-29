import type { MetadataRoute } from "next";
import { PLAYBOOKS } from "@/lib/content";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    "",
    "/result",
    "/compare",
    "/playbooks",
    "/privacy",
    "/help",
    "/offline"
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date("2026-01-01"),
    changeFrequency: "monthly" as const,
    priority: path === "" ? 1 : 0.6
  }));

  const playbooks = PLAYBOOKS.map((playbook) => ({
    url: `${base}/playbooks/${playbook.slug}`,
    lastModified: new Date("2026-01-01"),
    changeFrequency: "monthly" as const,
    priority: 0.5
  }));

  return [...pages, ...playbooks];
}

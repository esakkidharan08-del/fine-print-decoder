"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";

export default function Template({ children }: Readonly<{ children: ReactNode }>) {
  useEffect(() => {
    if (!document.documentElement.classList.contains("reveal-ready")) return;

    const nodes = document.querySelectorAll<HTMLElement>(".scroll-reveal");
    if (typeof IntersectionObserver === "undefined") {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return <div className="page-enter">{children}</div>;
}

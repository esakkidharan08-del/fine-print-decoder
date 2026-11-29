import type { Metadata, Viewport } from "next";
import {
  Hanken_Grotesk,
  Noto_Sans_Devanagari,
  Noto_Sans_Tamil
} from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SkipLink } from "@/components/skip-link";

const ui = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ui",
  display: "swap"
});

const tamilUi = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-tamil-ui",
  display: "swap",
  preload: false
});

const hindiUi = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-hindi-ui",
  display: "swap",
  preload: false
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Fine Print Decoder",
    template: "%s | Fine Print Decoder"
  },
  description:
    "A private reading aid for rental agreements, job offers and terms. See plain-language red flags tied to exact clauses.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Fine Print Decoder",
    description: "Read the fine print before you sign it. Local, explainable, private.",
    type: "website",
    url: siteUrl
  },
  robots: { index: true, follow: true }
};

export const viewport: Viewport = {
  themeColor: "#f4f7f8",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${ui.variable} ${tamilUi.variable} ${hindiUi.variable}`}
      >
        <script
          dangerouslySetInnerHTML={{
            __html: "if(window.matchMedia&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('reveal-ready')}"
          }}
        />
        <Providers>
          <SkipLink />
          <SiteHeader />
          <main id="main-content">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}

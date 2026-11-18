import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import { INDEXABLE, SITE_URL } from "@/lib/constants";
import "./globals.css";

// Self-hosted at build time by next/font (no request to Google at runtime). "optional": no layout shift on slow phones.
const brand = Public_Sans({ subsets: ["latin"], weight: ["400", "700"], display: "optional", variable: "--font-brand" });

const description =
  "Se Fødevarestyrelsens kontrolresultater for alle fødevarevirksomheder i et postnummer, for kæder og for kantiner. Med dato og link til den officielle kontrolrapport.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Smileykortet: kontrolresultater pr. postnummer, kæde og kantine", template: "%s | Smileykortet" },
  description,
  alternates: { canonical: "/" },
  robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    type: "website", locale: "da_DK", siteName: "Smileykortet", title: "Smileykortet", description, url: "/",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Smileykortet: kontrolresultater pr. postnummer, kæde og kantine" }],
  },
  twitter: { card: "summary_large_image", title: "Smileykortet", description, images: ["/og.png"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#161e1d" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="da" className={brand.variable}>
      <body className="antialiased">{children}</body>
    </html>
  );
}

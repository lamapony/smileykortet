import type { Metadata, Viewport } from "next";
import { Public_Sans } from "next/font/google";
import { INDEXABLE, SITE_URL } from "@/lib/constants";
import { defaultSocial, HOME_TITLE, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";
import "./globals.css";

// Self-hosted at build time by next/font (no request to Google at runtime). "optional": no layout shift on slow phones.
const brand = Public_Sans({ subsets: ["latin"], weight: ["400", "700"], display: "optional", variable: "--font-brand" });

// Site-wide defaults only. Every page sets its own canonical, Open Graph and Twitter card with pageMeta() (src/lib/seo.ts).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
  ...defaultSocial,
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

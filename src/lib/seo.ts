import type { Metadata } from "next";

/** Page-level Open Graph replaces the layout's, so every page that sets one must repeat the image. */
export function openGraph(title: string, url: string): Metadata["openGraph"] {
  return {
    type: "website", locale: "da_DK", siteName: "Smileykortet", title, url,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Smileykortet: kontrolresultater pr. postnummer, kæde og kantine" }],
  };
}

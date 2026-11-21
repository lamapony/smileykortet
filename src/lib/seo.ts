import type { Metadata } from "next";

const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: "Smileykortet: kontrolresultater pr. postnummer, kæde og kantine" };

/** Page-level Open Graph replaces the layout's, so every page that sets one must repeat the image. */
export function openGraph(title: string, url: string, description?: string): Metadata["openGraph"] {
  return { type: "website", locale: "da_DK", siteName: "Smileykortet", title, url, ...(description ? { description } : {}), images: [OG_IMAGE] };
}

/**
 * Title, description, canonical, Open Graph and Twitter card for one page. Twitter is set per page as well: otherwise
 * every page inherits the layout's card (title "Smileykortet" with the home description).
 */
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: openGraph(title, path, description),
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}

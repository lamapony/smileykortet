import type { Metadata } from "next";

export const SITE_NAME = "Smileykortet";
export const HOME_TITLE = "Smileykortet: kontrolresultater pr. postnummer, kæde og kantine";
export const SITE_DESCRIPTION =
  "Se Fødevarestyrelsens kontrolresultater for alle fødevarevirksomheder i et postnummer, for kæder og for kantiner. Med dato og link til den officielle kontrolrapport.";
const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: HOME_TITLE };

/** Site-wide social defaults. No URL and no canonical: a page without its own pageMeta (the 404) must not claim "/". */
export const defaultSocial = {
  openGraph: { type: "website", locale: "da_DK", siteName: SITE_NAME, title: SITE_NAME, description: SITE_DESCRIPTION, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_DESCRIPTION, images: [OG_IMAGE.url] },
} satisfies Pick<Metadata, "openGraph" | "twitter">;

/**
 * Title, description, canonical, Open Graph and Twitter card for one page, from one title and one description.
 * Next.js replaces (does not merge) the layout's `openGraph` and `twitter` objects, so a page that set only `openGraph`
 * kept the layout's generic twitter:title "Smileykortet" on every shared postcode or chain link.
 * `absolute` skips the "| Smileykortet" title template (home).
 */
export function pageMeta({ title, description, path, absolute = false }: { title: string; description: string; path: string; absolute?: boolean }): Metadata {
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { ...defaultSocial.openGraph, title, description, url: path },
    twitter: { ...defaultSocial.twitter, title, description },
  };
}

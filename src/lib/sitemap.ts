import type { MetadataRoute } from "next";
import { chains, manifest, postcodes } from "@/lib/data";
import { SITE_URL } from "@/lib/constants";

/** All static pages. Under the 50,000-URL protocol limit and our own 5,000 split threshold (asserted in tests). */
/** lastmod is the data fetch date: every page shows figures from that snapshot, so they all change together. */
export function sitemapEntries(): MetadataRoute.Sitemap {
  const lastModified = manifest().fetchDate;
  const entry = (path: string, priority: number) => ({ url: `${SITE_URL}${path}`, lastModified, changeFrequency: "weekly" as const, priority });
  return [
    entry("/", 1),
    ...["/kaeder", "/seneste", "/kantiner", "/metode"].map((p) => entry(p, 0.8)),
    ...postcodes().map((p) => entry(`/postnummer/${p.postcode}`, 0.6)),
    ...chains().map((c) => entry(`/kaede/${c.cvr}`, 0.5)),
  ];
}

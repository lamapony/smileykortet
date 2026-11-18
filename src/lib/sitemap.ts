import type { MetadataRoute } from "next";
import { chains, postcodes } from "@/lib/data";
import { SITE_URL } from "@/lib/constants";

/** All static pages. Under the 50,000-URL protocol limit and our own 5,000 split threshold (asserted in tests). */
export function sitemapEntries(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    ...["/kaeder", "/seneste", "/kantiner", "/metode"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...postcodes().map((p) => ({ url: `${SITE_URL}/postnummer/${p.postcode}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...chains().map((c) => ({ url: `${SITE_URL}/kaede/${c.cvr}`, changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
}

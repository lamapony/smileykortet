import type { MetadataRoute } from "next";
import { INDEXABLE, SITE_URL } from "@/lib/constants";

export const dynamic = "force-static";

/** noindex everywhere until NEXT_PUBLIC_SITE_URL is set to a real domain. */
export default function robots(): MetadataRoute.Robots {
  return INDEXABLE
    ? { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` }
    : { rules: { userAgent: "*", disallow: "/" } };
}

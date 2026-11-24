import type { NextConfig } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";
import { snapshotId } from "./src/lib/smiley-core.mjs";

// Client data URLs carry the snapshot id, so a cached file from an older fetch is never reused (see dataUrl()).
const manifest = JSON.parse(readFileSync(path.join(process.cwd(), "data", "manifest.json"), "utf8"));

// Fully static site: `next build` writes plain files to out/ for Cloudflare Pages.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  env: { NEXT_PUBLIC_DATA_VERSION: snapshotId(manifest), NEXT_PUBLIC_FETCH_DATE: manifest.fetchDate },
  // Inline the (small) Tailwind CSS into the HTML: one less render-blocking request on slow mobile networks.
  experimental: { inlineCss: true },
};

export default nextConfig;

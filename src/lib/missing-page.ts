// What a 404 URL most likely meant. A static 404.html cannot know its path at build time, so this runs in the browser.

export type Missing =
  | { kind: "postcode"; postcode: string }
  | { kind: "postcode-format"; value: string }
  | { kind: "chain"; cvr: string }
  | { kind: "other" };

/** Classify the path of a page that does not exist: a postcode without units, a malformed postcode, a chain page. */
export function classifyMissing(pathname: string): Missing {
  const p = decodeURIComponent(pathname).replace(/\/+$/, "");
  const pc = /^\/postnummer\/([^/]+)$/.exec(p);
  if (pc) return /^\d{4}$/.test(pc[1]) ? { kind: "postcode", postcode: pc[1] } : { kind: "postcode-format", value: pc[1] };
  const ch = /^\/kaede\/([^/]+)$/.exec(p);
  if (ch && /^\d{8}$/.test(ch[1])) return { kind: "chain", cvr: ch[1] };
  return { kind: "other" };
}

/**
 * Postcodes next to `nr` in number order that have units: up to `each` below and `each` above, ascending. Danish
 * postcodes are numbered by area, so these are usually the neighbouring areas, but the label only claims number order.
 */
export function nearestPostcodes<T extends [string, ...unknown[]]>(index: T[], nr: string, each = 3): T[] {
  const n = Number(nr);
  const sorted = index.filter((p) => /^\d{4}$/.test(p[0])).sort((a, b) => Number(a[0]) - Number(b[0]));
  const below = sorted.filter((p) => Number(p[0]) < n).slice(-each);
  const above = sorted.filter((p) => Number(p[0]) > n).slice(0, each);
  return [...below, ...above];
}

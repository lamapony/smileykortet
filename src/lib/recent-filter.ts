// Pure filter and count helpers for the 30-day latest-remarks feed (/seneste). Runs in the browser on data/recent.json
// (and at build time for the initial button counts); preserves chronological order, never ranks.

export type RemarkCode = 2 | 3 | 4;
export const REMARK_CODES: readonly RemarkCode[] = [2, 3, 4];

export type RecentRow = [
  id: string,
  name: string,
  address: string,
  postcode: string,
  city: string,
  result: RemarkCode,
  date: string,
  url: string | null,
  type: string,
];

export type RemarkCounts = { total: number; counts: Record<RemarkCode, number> };

/** Counts total and per-code (2, 3, 4) remarks from a sequence of result codes. */
export function countRemarkCodes(codes: Iterable<RemarkCode>): RemarkCounts {
  const counts: Record<RemarkCode, number> = { 2: 0, 3: 0, 4: 0 };
  let total = 0;
  for (const c of codes) {
    counts[c]++;
    total++;
  }
  return { total, counts };
}

/** Counts total and per-code (2, 3, 4) remarks within a postcode area (or all rows when `area` is empty). */
export function countRecentByArea(rows: readonly RecentRow[], area: string): RemarkCounts {
  const counts: Record<RemarkCode, number> = { 2: 0, 3: 0, 4: 0 };
  let total = 0;
  for (const r of rows) {
    if (area && r[3][0] !== area) continue;
    counts[r[5]]++;
    total++;
  }
  return { total, counts };
}

/** Filters recent remarks by postcode area (first digit) and/or published result code. Preserves input order. */
export function filterRecent(rows: readonly RecentRow[], area: string, code: RemarkCode | null): RecentRow[] {
  return rows.filter((r) => (!area || r[3][0] === area) && (code == null || r[5] === code));
}

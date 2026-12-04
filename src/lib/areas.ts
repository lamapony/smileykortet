import { postcodeArea, share } from "./smiley-core.mjs";
import type { Counts, Dist, PostcodeEntry } from "./types";

/** Postcode area = first digit (see CONSTANTS). Labels are plain ranges, no invented region names. */
export function areaLabel(area: string): string {
  return /^\d$/.test(area) ? `Postnr. ${area}000-${area}999` : "Ukendt postnummer";
}
export const AREAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export type AreaSummary = Dist & {
  area: string;
  remarks: number;
  share1: number | null;
  remarkShare: number | null;
};

/** Units with a remark (result code 2, 3 or 4). */
export function remarkCount(counts: Counts): number {
  return counts[2] + counts[3] + counts[4];
}

/**
 * Roll up postcode summaries into the nine Danish postcode areas (1000-1999 .. 9000-9999).
 * Shares are computed from rated units only (never from units without a published result).
 */
export function areasFromPostcodes(entries: readonly PostcodeEntry[]): AreaSummary[] {
  const byArea = new Map<string, Dist>(
    AREAS.map((area) => [area, { total: 0, rated: 0, none: 0, counts: { 1: 0, 2: 0, 3: 0, 4: 0 } }]),
  );
  for (const p of entries) {
    const a = postcodeArea(p.postcode);
    if (!a) continue;
    const bucket = byArea.get(a);
    if (!bucket) continue;
    bucket.total += p.units;
    bucket.rated += p.rated;
    bucket.none += p.none;
    bucket.counts[1] += p.counts[1];
    bucket.counts[2] += p.counts[2];
    bucket.counts[3] += p.counts[3];
    bucket.counts[4] += p.counts[4];
  }
  return AREAS.map((area) => {
    const d = byArea.get(area)!;
    const remarks = remarkCount(d.counts);
    return {
      area,
      ...d,
      remarks,
      share1: share(d.counts[1], d.rated),
      remarkShare: share(remarks, d.rated),
    };
  });
}

/** Lowest and highest remark share across areas that have at least one rated unit. */
export function areaSpread(areas: readonly AreaSummary[]): { min: AreaSummary; max: AreaSummary } | null {
  const rated = areas.filter((a) => a.remarkShare != null);
  if (!rated.length) return null;
  let min = rated[0];
  let max = rated[0];
  for (const a of rated.slice(1)) {
    if (a.remarkShare! < min.remarkShare!) min = a;
    if (a.remarkShare! > max.remarkShare!) max = a;
  }
  return { min, max };
}

export type ChainSort = "units" | "share1" | "name";

export type SortableChain = { label: string; units: number; rated: number; share1: number | null };

/**
 * Order for the chains list. A chain without a share (no unit with a published result, so "ikke beregnet") goes last in
 * both directions: it has no place on the share scale, so it must not open the lowest-share view either.
 * Share ties: more units with a result (larger n) first. Unit-count ties: by name.
 */
export function sortChains<T extends SortableChain>(rows: readonly T[], sort: ChainSort, desc: boolean): T[] {
  const dir = desc ? -1 : 1;
  return [...rows].sort((a, b) => {
    if (sort === "name") return dir * a.label.localeCompare(b.label, "da");
    if (sort === "share1") {
      if (a.share1 == null || b.share1 == null) return (a.share1 == null ? 1 : 0) - (b.share1 == null ? 1 : 0) || b.rated - a.rated;
      return dir * (a.share1 - b.share1) || b.rated - a.rated;
    }
    return dir * (a.units - b.units) || a.label.localeCompare(b.label, "da");
  });
}

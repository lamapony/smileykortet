// Industry (Smileybranche) filter for unit lists. A filter, not a ranking: it only narrows the alphabetical list.

export type HasIndustry = { industry: string };

/** Industries present in a list with their unit counts, most units first (ties A-Z), so "Restauranter ..." leads. */
export function industryCounts(units: HasIndustry[]): [industry: string, units: number][] {
  const m = new Map<string, number>();
  for (const u of units) if (u.industry) m.set(u.industry, (m.get(u.industry) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "da"));
}

/** Units in one industry; an empty industry keeps the whole list. */
export function filterIndustry<T extends HasIndustry>(units: T[], industry: string): T[] {
  return industry ? units.filter((u) => u.industry === industry) : units;
}

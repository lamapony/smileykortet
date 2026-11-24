// Case- and accent-tolerant search over unit names and addresses. Runs only in the browser on an already loaded
// shard; the query never leaves the device.

/** Lower-case, fold accents (é -> e), and fold Danish letters to their common ASCII spellings (æ -> ae, ø -> oe, å -> aa). */
export function fold(s: string): string {
  return s
    .toLocaleLowerCase("da")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Second spelling for queries typed without Danish letters: "o" may stand for ø, "a" for å/æ. */
function loose(s: string): string {
  return s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");
}

export type Searchable = { name: string; address: string };

/** Every query word must appear in the name or the address (prefix of a word or anywhere inside it). */
export function matches(u: Searchable, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  const hay = fold(`${u.name} ${u.address}`);
  const hayLoose = loose(hay);
  return q.split(" ").every((w) => hay.includes(w) || hayLoose.includes(loose(w)));
}

export function filterUnits<T extends Searchable>(units: T[], query: string): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query));
}

/** Latest-result groups for the list filter. "anm" is codes 2, 3 and 4; "uden" is no published result (never code 1). */
export type ResultFilter = "alle" | "ingen" | "anm" | "uden";
export const RESULT_FILTERS: readonly ResultFilter[] = ["alle", "ingen", "anm", "uden"];

type HasLatest = { inspections: { result: number | null }[] };

export function resultGroup(u: HasLatest): Exclude<ResultFilter, "alle"> {
  const code = u.inspections[0]?.result ?? null;
  if (code == null) return "uden";
  return code === 1 ? "ingen" : "anm";
}

/** Keeps the input order (the lists stay alphabetical; filtering is not ranking). */
export function filterByResult<T extends HasLatest>(units: T[], f: ResultFilter): T[] {
  return f === "alle" ? units : units.filter((u) => resultGroup(u) === f);
}

export function resultGroupCounts(units: HasLatest[]): Record<ResultFilter, number> {
  const c: Record<ResultFilter, number> = { alle: units.length, ingen: 0, anm: 0, uden: 0 };
  for (const u of units) c[resultGroup(u)]++;
  return c;
}

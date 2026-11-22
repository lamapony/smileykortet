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

export type Searchable = { name: string; address: string; postcode?: string; city?: string };

/** `place`: also match the postcode and town, for lists that span many postcodes (a chain, the canteens). */
export type MatchOptions = { place?: boolean };

/** Every query word must appear in the name or the address (or, with `place`, the postcode or town), anywhere in it. */
export function matches(u: Searchable, query: string, { place = false }: MatchOptions = {}): boolean {
  const q = fold(query);
  if (!q) return true;
  const hay = fold(place ? `${u.name} ${u.address} ${u.postcode ?? ""} ${u.city ?? ""}` : `${u.name} ${u.address}`);
  const hayLoose = loose(hay);
  return q.split(" ").every((w) => hay.includes(w) || hayLoose.includes(loose(w)));
}

export function filterUnits<T extends Searchable>(units: T[], query: string, opts: MatchOptions = {}): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query, opts));
}

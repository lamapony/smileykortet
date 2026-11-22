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

/**
 * The name and address in every spelling a query word may hit. Besides the plain and loose spellings, a copy without
 * spaces lets a word typed without the punctuation match ("mcdonalds" finds McDonald's, "7eleven" 7-Eleven, "hc" H.C.
 * Andersen), and "&" also reads as "og" and "and" ("joe and the juice" finds JOE & THE JUICE).
 */
function haystacks(u: Searchable): [compact: string, compactLoose: string, hayLoose: string] {
  const hay = fold(`${u.name} ${u.address}`.replace(/&/g, " og and "));
  const compact = hay.replace(/ /g, "");
  // A word found in `hay` is also found in `compact`, so the spaced copy is only needed in its loose spelling.
  return [compact, loose(compact), loose(hay)];
}

/** Every query word must appear in the name or the address (prefix of a word or anywhere inside it). */
export function matches(u: Searchable, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  const [compact, compactLoose, hayLoose] = haystacks(u);
  return q.split(" ").every((w) => {
    const wl = loose(w);
    return compact.includes(w) || compactLoose.includes(wl) || hayLoose.includes(wl);
  });
}

export function filterUnits<T extends Searchable>(units: T[], query: string): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query));
}

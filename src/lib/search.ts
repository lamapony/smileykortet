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
export function loose(s: string): string {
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

/** One unit name from the nationwide list (public/data/names), folded once so a query does not fold 58.000 names. */
export type NameEntry = { postcode: string; name: string; hay: string; hayLoose: string };

export function nameEntries(parts: [postcode: string, names: string[]][][]): NameEntry[] {
  const out: NameEntry[] = [];
  for (const part of parts)
    for (const [postcode, names] of part)
      for (const name of names) {
        const hay = fold(name);
        out.push({ postcode, name, hay, hayLoose: loose(hay) });
      }
  return out;
}

export type NameHit = { postcode: string; names: string[]; units: number };

/**
 * Postcodes with a unit whose name matches the query, in postcode order (never ranked). Same rule as matches(), on the
 * name only: every query word must appear. `names` are the distinct matching names in that postcode.
 */
export function findByName(entries: NameEntry[], query: string): NameHit[] {
  const words = fold(query).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const looseWords = words.map(loose);
  const byPc = new Map<string, NameHit>();
  for (const e of entries) {
    if (!words.every((w, i) => e.hay.includes(w) || e.hayLoose.includes(looseWords[i]))) continue;
    const hit = byPc.get(e.postcode) ?? { postcode: e.postcode, names: [], units: 0 };
    hit.units++;
    if (!hit.names.includes(e.name)) hit.names.push(e.name);
    byPc.set(e.postcode, hit);
  }
  return [...byPc.values()].sort((a, b) => a.postcode.localeCompare(b.postcode));
}

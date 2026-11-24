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

type Pc = [postcode: string, city: string, units: number];

/**
 * Home search suggestions. Digits match the start of a postcode; text matches the start of the town name. Towns spelled
 * with the Danish letters come first; a town typed with o for ø or a for å ("Kobenhavn O", "Arhus", "Koge") follows, so
 * the usual spelling keeps its order and the plain-letter spelling is no longer a dead end.
 */
export function suggestPostcodes(index: Pc[], query: string, limit = 8): Pc[] {
  const s = query.trim();
  if (!s) return [];
  if (/^\d+$/.test(s)) return index.filter((p) => p[0].startsWith(s)).slice(0, limit);
  const f = fold(s);
  if (!f) return [];
  const fl = loose(f);
  const exact: Pc[] = [];
  const plain: Pc[] = [];
  for (const p of index) {
    const city = fold(p[1]);
    if (city.startsWith(f)) exact.push(p);
    else if (loose(city).startsWith(fl)) plain.push(p);
  }
  return [...exact, ...plain].slice(0, limit);
}

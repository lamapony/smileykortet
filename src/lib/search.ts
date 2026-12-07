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

/**
 * Town suggestions: rows whose town starts with the query. Exact spellings come first, then towns that only match
 * when Danish letters are typed as plain ones ("Kobenhavn", "Koge", "Arhus"), so a phone without a Danish keyboard
 * still reaches København, Køge and Aarhus. Order within each group is the input order.
 */
export function matchTowns<T>(rows: T[], town: (row: T) => string, query: string, limit = 8): T[] {
  const f = fold(query);
  if (!f) return [];
  const fl = loose(f);
  const exact: T[] = [];
  const near: T[] = [];
  for (const r of rows) {
    const t = fold(town(r));
    if (t.startsWith(f)) exact.push(r);
    else if (loose(t).startsWith(fl)) near.push(r);
  }
  return [...exact, ...near].slice(0, limit);
}

export type Searchable = { name: string; address: string; postcode?: string; city?: string };

/**
 * Every query word must appear in the name or the address (prefix of a word or anywhere inside it). With `place`, a word
 * may also sit in the town or be the unit's postcode: lists that span many postcodes (a chain, the canteens) show the
 * postcode on every row, so "2200" or "Aarhus" must find those rows. A single-postcode list leaves `place` off, so
 * "Aarhus" on the 8000 page still finds the units named Aarhus instead of all 1.283 in Aarhus C.
 */
export function matches(u: Searchable, query: string, place = false): boolean {
  const q = fold(query);
  if (!q) return true;
  const hay = fold(`${u.name} ${u.address}${place ? ` ${u.city ?? ""}` : ""}`);
  const hayLoose = loose(hay);
  return q.split(" ").every((w) => hay.includes(w) || hayLoose.includes(loose(w)) || (place && w === u.postcode));
}

export function filterUnits<T extends Searchable>(units: T[], query: string, place = false): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query, place));
}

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

/**
 * "og", "and" and "&" are one word to a reader: names are written "JOE & THE JUICE" and "Pizza & Grill" (2,441 units)
 * or "Frugt og Grønt", and fold() drops "&". A typed "og" or "and" next to other words is found when the text joins
 * two parts with any of the three. Alone it stays a plain word, so typing "and" on the way to "Andersen" still narrows.
 */
const AND_WORDS = new Set(["og", "and"]);

/** The query words that may stand for "&": only when there is more than one word. */
export function andWords(words: string[]): Set<string> {
  return words.length > 1 ? new Set(words.filter((w) => AND_WORDS.has(w))) : new Set();
}

/** True when `text` contains "&" or a standalone "og"/"and". */
export function hasAnd(text: string): boolean {
  return /&|(^|[^\p{L}\p{N}])(og|and)(?![\p{L}\p{N}])/iu.test(text);
}

/** A folded string without standalone "og"/"and", to compare "joe and the juice" with "JOE & THE JUICE". */
export function withoutAnd(folded: string): string {
  return folded
    .split(" ")
    .filter((w) => !AND_WORDS.has(w))
    .join(" ");
}

export type Searchable = { name: string; address: string };

/**
 * Every query word must appear in the name or the address (prefix of a word or anywhere inside it). "og"/"and" between
 * other words also matches "&" (see AND_WORDS).
 */
export function matches(u: Searchable, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  const raw = `${u.name} ${u.address}`;
  const hay = fold(raw);
  const hayLoose = loose(hay);
  const words = q.split(" ");
  const ands = andWords(words);
  return words.every((w) => hay.includes(w) || hayLoose.includes(loose(w)) || (ands.has(w) && hasAnd(raw)));
}

export function filterUnits<T extends Searchable>(units: T[], query: string): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query));
}

// Case- and accent-tolerant search over unit names and addresses. Runs only in the browser on an already loaded
// shard; the query never leaves the device.

/** Lower-case, fold accents (é -> e) and Danish letters (æ -> ae, ø -> oe, å -> aa); punctuation is kept. */
function base(s: string): string {
  return s
    .toLocaleLowerCase("da")
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Lower-case, fold accents (é -> e), and fold Danish letters to their common ASCII spellings (æ -> ae, ø -> oe, å -> aa). */
export function fold(s: string): string {
  return base(s)
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * fold() with punctuation dropped instead of turned into a space, so a word reads as people type it without the
 * punctuation: "McDonald's" -> "mcdonalds", "7-Eleven" -> "7eleven", "Sticks´n´Sushi" -> "sticksnsushi".
 */
function foldJoined(s: string): string {
  return base(s)
    .replace(/[^a-z0-9\s]+/g, "")
    .replace(/\s+/g, " ")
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

export type Searchable = { name: string; address: string };

/** The searchable spellings of a unit, built once per unit object: the filter runs on every keystroke. */
const spellings = new WeakMap<Searchable, string[]>();

function hayOf(u: Searchable): string[] {
  let h = spellings.get(u);
  if (!h) {
    const text = `${u.name} ${u.address}`;
    const hay = fold(text);
    const joined = foldJoined(text);
    h = [hay, loose(hay), joined, loose(joined)];
    spellings.set(u, h);
  }
  return h;
}

/**
 * Every query word must appear in the name or the address (prefix of a word or anywhere inside it). Punctuation inside a
 * word is optional, so "mcdonalds" finds "McDonald's" and "7eleven" finds "7-Eleven" (as the /kaeder filter does).
 */
export function matches(u: Searchable, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  const [hay, hayLoose, joined, joinedLoose] = hayOf(u);
  return q.split(" ").every((w) => {
    const l = loose(w);
    return hay.includes(w) || hayLoose.includes(l) || joined.includes(w) || joinedLoose.includes(l);
  });
}

export function filterUnits<T extends Searchable>(units: T[], query: string): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query));
}

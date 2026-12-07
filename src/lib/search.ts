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
 * Every row whose town starts with the query, in suggestion order. Exact spellings come first, then towns that only
 * match when Danish letters are typed as plain ones ("Kobenhavn", "Koge", "Arhus"), so a phone without a Danish
 * keyboard still reaches København, Køge and Aarhus.
 *
 * Within each group the towns take turns: the first row of every matching town, then the second of every town, and so
 * on (rows of one town keep their input order). "København" matches 305 postcodes, 189 of them København K; in plain
 * input order the first 8 were all København K, so København Ø, N, S, NV, SV and V could never be picked from the list.
 */
export function townMatches<T>(rows: T[], town: (row: T) => string, query: string): T[] {
  const f = fold(query);
  if (!f) return [];
  const fl = loose(f);
  const exact = new Map<string, T[]>();
  const near = new Map<string, T[]>();
  for (const r of rows) {
    const name = town(r);
    const t = fold(name);
    const group = t.startsWith(f) ? exact : loose(t).startsWith(fl) ? near : null;
    if (!group) continue;
    const list = group.get(name);
    if (list) list.push(r);
    else group.set(name, [r]);
  }
  return [...takeTurns([...exact.values()]), ...takeTurns([...near.values()])];
}

function takeTurns<T>(lists: T[][]): T[] {
  const out: T[] = [];
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) for (const l of lists) if (i < l.length) out.push(l[i]);
  return out;
}

/** The first `limit` town suggestions (see `townMatches`). */
export function matchTowns<T>(rows: T[], town: (row: T) => string, query: string, limit = 8): T[] {
  return townMatches(rows, town, query).slice(0, limit);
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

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

export type Searchable = { name: string; address: string };

/**
 * Street-name abbreviations in the published addresses (folded), with the words they stand for. The data spells the
 * same street both ways, sometimes inside one postcode: "Skt. Clemens Torv" and "Sct. Clemens Torv" in 8000,
 * "Søndre Ringvej" and "Sdr. Ringvej" in 2605. "Sdr." is Søndre or Sønder ("Sdr. Boulevard" is Sønder Boulevard).
 * Left out on purpose: "st" (mostly "stuen", the ground floor), "dr" (doktor or dronning) and one-letter words.
 */
const ABBREVIATIONS: Record<string, string[]> = {
  gl: ["gammel"],
  skt: ["sankt"],
  sct: ["sankt"],
  ndr: ["nordre"],
  sdr: ["soendre", "soender"],
  ll: ["lille"],
  nr: ["noerre"],
  kgs: ["kongens"],
  chr: ["christian"],
};

/** Folded text with the full words written after each abbreviation: "gl kongevej" -> "gl gammel kongevej". */
function expand(folded: string): string {
  return folded
    .split(" ")
    .map((w) => (Object.hasOwn(ABBREVIATIONS, w) ? `${w} ${ABBREVIATIONS[w].join(" ")}` : w))
    .join(" ");
}

/**
 * Every query word must appear in the name or the address (prefix of a word or anywhere inside it). An abbreviated street
 * word and its full form find each other both ways: "gammel kongevej" finds "Gl. Kongevej", "skt clemens" finds
 * "Sct. Clemens Torv".
 */
export function matches(u: Searchable, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  const hay = expand(fold(`${u.name} ${u.address}`));
  const hayLoose = loose(hay);
  const has = (w: string) => hay.includes(w) || hayLoose.includes(loose(w));
  return q.split(" ").every((w) => has(w) || (Object.hasOwn(ABBREVIATIONS, w) && ABBREVIATIONS[w].some(has)));
}

export function filterUnits<T extends Searchable>(units: T[], query: string): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query));
}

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

/** Standard Danish postal abbreviations that never clash with another Danish town name. */
const STANDALONE_TOWN_PREFIX: Record<string, string> = {
  kbh: "koebenhavn",
  frb: "frederiksberg",
  kgs: "kongens",
  nr: "noerre",
  sdr: "soender",
};

/** Short prefix abbreviations expanded only when followed by another word ("St. Heddinge", "Kr. Hyllinge"). */
const LEADING_TOWN_PREFIX: Record<string, string> = {
  ...STANDALONE_TOWN_PREFIX,
  st: "store",
  kr: "kirke",
  v: "vester",
  oe: "oester",
  o: "oester",
};

/**
 * DAR/PostNord trailing region and type abbreviations used in Danish postcode city names.
 * Every key is a prefix of its full word, so expanding the town's suffix matches both "Nykøbing F" and "Nykøbing Falster".
 */
const TOWN_SUFFIX: Record<string, string> = {
  f: "falster",
  m: "mors",
  sj: "sjaelland",
  midtsj: "midtsjaelland",
  l: "lolland",
  j: "jylland",
  jyll: "jylland",
  vestj: "vestjylland",
  st: "stationsby",
  djurs: "djursland",
};

function expandTownQuery(folded: string): string {
  const words = folded.split(" ");
  const expanded = (words.length > 1 ? LEADING_TOWN_PREFIX : STANDALONE_TOWN_PREFIX)[words[0]];
  return expanded ? [expanded, ...words.slice(1)].join(" ") : folded;
}

function expandTownName(folded: string): string {
  const words = folded.split(" ");
  if (words.length < 2) return folded;
  const last = words[words.length - 1];
  // 5230 Odense M is a city district, not Mors.
  if (last === "m" && words[0] === "odense") return folded;
  const full = TOWN_SUFFIX[last];
  return full ? [...words.slice(0, -1), full].join(" ") : folded;
}

/**
 * Town suggestions: matches from the start of the town name (including standard Danish abbreviations such as
 * "Kbh N", "Frb C", "Kgs. Lyngby", "Nr. Alslev", "Sdr. Omme", "St. Heddinge" and full region names such as
 * "Nykøbing Falster" or "Viby Jylland"), or from the start of a later word ("Lyngby" -> "Kongens Lyngby",
 * "Heddinge" -> "Store Heddinge"). Exact spellings come before plain-letter matches ("Kobenhavn", "Koge", "Arhus"),
 * and full-name starts come before later-word matches. Order within each group is the input order.
 */
export function matchTowns<T>(rows: T[], town: (row: T) => string, query: string, limit = 8): T[] {
  const f = fold(query);
  if (!f) return [];
  const q = expandTownQuery(f);
  const fl = loose(f);
  const ql = loose(q);
  const allowLaterWord = f.length >= 2 && !f.includes(" ");

  const exact: T[] = [];
  const exactWord: T[] = [];
  const near: T[] = [];
  const nearWord: T[] = [];

  for (const r of rows) {
    const t = fold(town(r));
    const te = expandTownName(t);
    if (t.startsWith(f) || te.startsWith(f) || (q !== f && (t.startsWith(q) || te.startsWith(q)))) {
      exact.push(r);
      continue;
    }
    const later = allowLaterWord ? t.split(" ").slice(1).filter((w) => w.length >= 3) : [];
    if (later.some((w) => w.startsWith(f))) {
      exactWord.push(r);
      continue;
    }
    const tl = loose(t);
    const tel = loose(te);
    if (tl.startsWith(fl) || tel.startsWith(fl) || (ql !== fl && (tl.startsWith(ql) || tel.startsWith(ql)))) {
      near.push(r);
      continue;
    }
    if (later.some((w) => loose(w).startsWith(fl))) {
      nearWord.push(r);
    }
  }
  return [...exact, ...exactWord, ...near, ...nearWord].slice(0, limit);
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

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

/** Digits, or digits plus one letter (155B). A floor written "2sal" is not a house number. */
function isHouseToken(token: string): boolean {
  return /^\d+[a-z]?$/.test(token);
}

/**
 * House-number tokens in an address. The house number is the first number after a street word, so a floor written
 * after it ("Nørrebrogade 51 2") is not one. A leading number that is part of the street ("6. Julivej 85") is kept.
 * Both sides of a hyphenated range ("8-16") count.
 */
function houseTokens(address: string): string[] {
  const tokens = fold(address).split(" ").filter(Boolean);
  let seenWord = false;
  let houseAt = -1;
  for (let i = 0; i < tokens.length; i++) {
    const house = isHouseToken(tokens[i]);
    if (!house && /[a-z]/.test(tokens[i])) seenWord = true;
    if (seenWord && house) {
      houseAt = i;
      break;
    }
  }
  const out: string[] = [];
  if (houseAt === -1) {
    const first = tokens.find(isHouseToken);
    if (first) out.push(first);
  } else {
    for (let i = 0; i <= houseAt; i++) if (isHouseToken(tokens[i])) out.push(tokens[i]);
  }
  const range = /(\d+)\s*([a-zA-Z])?\s*[-–]\s*(\d+)\s*([a-zA-Z])?/g;
  let m: RegExpExecArray | null;
  while ((m = range.exec(address))) {
    out.push(fold(m[1] + (m[2] ?? "")));
    out.push(fold(m[3] + (m[4] ?? "")));
  }
  return out;
}

/** A number matches a token when the token is that number followed only by letters, so 1 matches 1 and 1B, not 10 or 12. */
function numberToken(word: string, token: string): boolean {
  if (!token.startsWith(word)) return false;
  const rest = token.slice(word.length);
  return /^[a-z]*$/.test(rest);
}

/**
 * Every query word must appear in the name or the address (inside a word, so "rebro" finds Nørrebrogade).
 * A word that is only digits is a house number: it has to be that door, including a single letter after it (155B) and
 * either side of a range (8-16). It does not match a longer number (1 does not match 10, 16 or 155) or a floor written
 * after the house number ("51 2"). A number in the name still counts, so 365 finds 365discount and a unit is found
 * by its own name when that name contains a number ("Afd. C 13-24", "Butik 16").
 */
export function matches(u: Searchable, query: string): boolean {
  const q = fold(query);
  if (!q) return true;
  const name = fold(u.name);
  const address = fold(u.address);
  const hay = `${name} ${address}`.trim();
  const hayLoose = loose(hay);
  const nameTokens = name ? name.split(" ") : [];
  const houses = houseTokens(u.address);
  return q.split(" ").every((w) => {
    if (!/^\d+$/.test(w)) return hay.includes(w) || hayLoose.includes(loose(w));
    return houses.some((t) => numberToken(w, t)) || nameTokens.some((t) => numberToken(w, t));
  });
}

export function filterUnits<T extends Searchable>(units: T[], query: string): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query));
}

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

/**
 * Edit distance (insert, delete, substitute, swap two neighbours), or `max + 1` as soon as it must be larger than `max`.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length];
}

/** Typos allowed in one query word: none below 4 letters or with digits (house numbers), 1 up to 7 letters, then 2. */
function typosAllowed(w: string): number {
  if (/\d/.test(w) || w.length < 4) return 0;
  return w.length < 8 ? 1 : 2;
}

/** A query word is close to a word of the name or address: to the whole word, or to its start when typed only in part. */
function wordIsNear(w: string, hayWords: string[]): boolean {
  const k = typosAllowed(w);
  if (!k) return false;
  return hayWords.some((h) => {
    if (editDistance(w, h, k) <= k) return true;
    for (let len = Math.max(1, w.length - k); len <= Math.min(h.length - 1, w.length + k); len++) {
      if (editDistance(w, h.slice(0, len), k) <= k) return true;
    }
    return false;
  });
}

/**
 * Near matches for a query that matches nothing: every query word appears (as in `matches`) or is a small typo away from a
 * word of the name or address ("hvepserden", "norebrogade"). Keeps the input order; never ranks by closeness.
 */
export function nearUnits<T extends Searchable>(units: T[], query: string): T[] {
  const q = fold(query);
  if (!q) return [];
  const words = q.split(" ").map((w) => ({ w, l: loose(w) }));
  if (!words.some(({ l }) => typosAllowed(l) > 0)) return [];
  return units.filter((u) => {
    const hay = fold(`${u.name} ${u.address}`);
    const hayLoose = loose(hay);
    const hayWords = hayLoose.split(" ");
    return words.every(({ w, l }) => hay.includes(w) || hayLoose.includes(l) || wordIsNear(l, hayWords));
  });
}

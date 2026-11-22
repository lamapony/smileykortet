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

/** Words that add nothing once the postcode is known: the country, often left on a copied address, and floor and door marks. */
const NOISE = new Set(["dk", "danmark", "denmark", "st", "th", "tv", "mf", "kl", "kld", "sal"]);

/**
 * A postcode inside a longer query, as in a pasted address ("Jægersborggade 41, 2200 København N") or "2200 pizza".
 * `cityOf` returns the town for a known postcode. The last known 4-digit postcode wins, so a house number written
 * before it is never taken for one. `filter` is what is left for the name filter: the user's own words minus the town,
 * house numbers, floors and the country. Empty when nothing is left. A query of digits only is not handled here.
 */
export function placeInQuery(query: string, cityOf: (postcode: string) => string | undefined): { postcode: string; filter: string } | null {
  const s = query.trim();
  if (!s || /^\d+$/.test(s)) return null;
  const hits = [...s.matchAll(/(?<!\d)\d{4}(?!\d)/g)];
  for (let i = hits.length - 1; i >= 0; i--) {
    const hit = hits[i];
    const city = cityOf(hit[0]);
    if (city === undefined) continue;
    const cityWords = new Set(fold(city).split(" "));
    if (cityWords.has("koebenhavn")) cityWords.add("kbh").add("cph");
    const cityLoose = new Set([...cityWords].map(loose));
    const dropped = (w: string) => /\d/.test(w) || NOISE.has(w) || cityWords.has(w) || cityLoose.has(loose(w));
    const rest = `${s.slice(0, hit.index)} ${s.slice(hit.index + 4)}`;
    const filter = rest
      .split(/[\s,;]+/)
      .filter((w) => {
        const parts = fold(w).split(" ").filter(Boolean);
        return parts.length > 0 && !parts.every(dropped);
      })
      .join(" ");
    return { postcode: hit[0], filter };
  }
  return null;
}

export function filterUnits<T extends Searchable>(units: T[], query: string): T[] {
  if (!fold(query)) return units;
  return units.filter((u) => matches(u, query));
}

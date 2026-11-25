// Names outside the chains. A chain here is one CVR number with 10+ units, so a brand run by many small companies
// (REMA 1000: 444 units under 443 CVR numbers; Min Købmand; most SuperBrugsen) is not a chain, and the chain finders
// used to answer "no chain" as if the brand were not in the data. This index lets them say how many units outside the
// chains carry the typed name instead. Counts only: no results, so it ranks nothing. Built at build time; the query is
// looked up in the browser and never leaves the device.
import { fold } from "./search";

/** [units, CVR numbers, units without a CVR number] for one leading name. */
export type NameGroup = [units: number, cvrs: number, noCvr: number];
export type NameGroups = Record<string, NameGroup>;

/** "o" may stand for ø, "a" for å/æ (same rule as the unit filter), so "Min Kobmand" finds "Min Købmand". */
const loose = (s: string) => s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");

/** The two spellings people type a name in: punctuation as a space ("7 eleven", "mcdonald s") or dropped ("7eleven", "mcdonalds"). */
function spellings(s: string): string[] {
  return [fold(s), fold(s.replace(/[^\p{L}\p{N}\s]+/gu, ""))].map(loose);
}

/** The first word and the first two words of a name, in both spellings. One-letter keys ("a", "s") say nothing and are left out. */
export function nameKeys(name: string): string[] {
  const keys = new Set<string>();
  for (const f of spellings(name)) {
    const w = f.split(" ");
    if (w[0].length > 1) keys.add(w[0]);
    if (w[1]) keys.add(`${w[0]} ${w[1]}`);
  }
  return [...keys];
}

/** Leading names shared by at least `min` units whose CVR number is not a chain (or who have no CVR number). */
export function buildNameGroups(units: readonly { name: string; cvr: string | null }[], chainCvrs: ReadonlySet<string>, min: number): NameGroups {
  const acc = new Map<string, { units: number; cvrs: Set<string>; noCvr: number }>();
  for (const u of units) {
    if (u.cvr && chainCvrs.has(u.cvr)) continue;
    for (const k of nameKeys(u.name)) {
      let e = acc.get(k);
      if (!e) acc.set(k, (e = { units: 0, cvrs: new Set(), noCvr: 0 }));
      e.units++;
      if (u.cvr) e.cvrs.add(u.cvr);
      else e.noCvr++;
    }
  }
  const out: NameGroups = {};
  for (const [k, e] of [...acc].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (e.units >= min) out[k] = [e.units, e.cvrs.size, e.noCvr];
  }
  return out;
}

/** The group for a query of one or two words typed as a whole name start ("rema 1000", "superbrugsen"), else null. */
export function findNameGroup(groups: NameGroups, query: string): NameGroup | null {
  for (const k of spellings(query)) {
    if (k && k.split(" ").length <= 2 && Object.hasOwn(groups, k)) return groups[k];
  }
  return null;
}

// Type-ahead over the chain list on the home page. A chain is one CVR with 10+ units; its label lists the most common
// leading words of its unit names ("Netto, føtex, Bilka"), so a brand can be the second or third name. Runs in the
// browser on data already in the page; the query never leaves the device.
import { fold } from "./search";

export type ChainOption = { cvr: string; label: string; names: string[]; units: number };

/** "o" may stand for ø, "a" for å/æ (same rule as the unit filter). */
const loose = (s: string) => s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");

/** Digits only, ignoring spaces, dots and a "DK" prefix: "DK 35 95 47 16" -> "35954716". Null if it is not a number. */
export function cvrQuery(query: string): string | null {
  const s = query.replace(/^\s*dk/i, "").replace(/[\s.-]/g, "");
  return /^\d+$/.test(s) ? s : null;
}

/**
 * Chains whose CVR starts with the typed digits, then chains where every typed word starts a word of one of their names.
 * Names rank: exact name, then the chain's main name, then any name; ties by units.
 */
export function findChains<T extends ChainOption>(chains: T[], query: string, limit = 8): T[] {
  const digits = cvrQuery(query);
  const byCvr = digits ? chains.filter((c) => c.cvr.startsWith(digits)).sort((a, b) => b.units - a.units) : [];
  // A name can be digits too ("365"), so number input also searches names, after the CVR hits.
  const byName = byNames(chains, query).filter((c) => !byCvr.includes(c));
  return [...byCvr, ...byName].slice(0, limit);
}

function byNames<T extends ChainOption>(chains: T[], query: string): T[] {
  const q = fold(query);
  if (!q) return [];
  const words = q.split(" ");
  const ql = loose(q);
  const scored: { c: T; score: number }[] = [];
  for (const c of chains) {
    const names = c.names.map(fold);
    const hay = names.join(" ").split(" ");
    const hit = words.every((w) => hay.some((h) => h.startsWith(w) || loose(h).startsWith(loose(w))));
    if (!hit) continue;
    const starts = (n: string) => n.startsWith(q) || loose(n).startsWith(ql);
    const score = names.some((n) => n === q || loose(n) === ql) ? 0 : starts(names[0]) ? 1 : names.some(starts) ? 2 : 3;
    scored.push({ c, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || b.c.units - a.c.units)
    .map((s) => s.c);
}

/**
 * The one name of a chain that the typed words point at ("kvi" -> "Kvickly" under "SuperBrugsen, Kvickly, Brugsen"), so
 * the chain page can open its unit list on that brand. Null for a one-name chain, a CVR match, or words spread over
 * several names ("netto bilka"): then the full list is the honest answer.
 */
export function matchedName(chain: ChainOption, query: string): string | null {
  if (chain.names.length < 2) return null;
  const digits = cvrQuery(query);
  if (digits && chain.cvr.startsWith(digits)) return null;
  const words = fold(query).split(" ").filter(Boolean);
  if (!words.length) return null;
  const hit = chain.names.find((n) => {
    const hay = fold(n).split(" ");
    return words.every((w) => hay.some((h) => h.startsWith(w) || loose(h).startsWith(loose(w))));
  });
  return hit ?? null;
}

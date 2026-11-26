// Type-ahead over the chain list on the home page. A chain is one CVR with 10+ units; its label lists the most common
// leading words of its unit names ("Netto, føtex, Bilka"), so a brand can be the second or third name. Runs in the
// browser on data already in the page; the query never leaves the device.
import { fold } from "./search";
import type { ChainName } from "./types";

export type ChainOption = { cvr: string; label: string; names: string[]; extraNames?: ChainName[]; units: number };

/** "o" may stand for ø, "a" for å/æ (same rule as the unit filter). */
const loose = (s: string) => s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");

/** Digits only, ignoring spaces, dots and a "DK" prefix: "DK 35 95 47 16" -> "35954716". Null if it is not a number. */
export function cvrQuery(query: string): string | null {
  const s = query.replace(/^\s*dk/i, "").replace(/[\s.-]/g, "");
  return /^\d+$/.test(s) ? s : null;
}

function matchesWords(foldedNames: string[], words: string[]): boolean {
  if (!foldedNames.length) return false;
  const hay = foldedNames.join(" ").split(" ");
  return words.every((w) => hay.some((h) => h.startsWith(w) || loose(h).startsWith(loose(w))));
}

/**
 * Chains whose CVR starts with the typed digits, then chains where every typed word starts a word of one of their
 * visible names (`names`, top 3) or their 10+ unit additional brands (`extraNames`). Visible names rank ahead of extra
 * names; ties by units.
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
  const exact = (n: string) => n === q || loose(n) === ql;
  const starts = (n: string) => n.startsWith(q) || loose(n).startsWith(ql);
  const scored: { c: T; score: number }[] = [];
  for (const c of chains) {
    const names = c.names.map(fold);
    if (matchesWords(names, words)) {
      const score = names.some(exact) ? 0 : starts(names[0]) ? 1 : names.some(starts) ? 2 : 3;
      scored.push({ c, score });
      continue;
    }
    const extras = (c.extraNames ?? []).map((n) => fold(n.name));
    if (!matchesWords(extras, words)) continue;
    const score = extras.some(exact) ? 4 : extras.some(starts) ? 5 : 6;
    scored.push({ c, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || b.c.units - a.c.units)
    .map((s) => s.c);
}

/**
 * When a hit matched via `extraNames` rather than its CVR or visible `names`, returns the matching extra names so the
 * picker can explain why e.g. "Netto, føtex, Bilka" appeared for "Starbucks".
 */
export function matchedExtraNames(c: Pick<ChainOption, "cvr" | "names" | "extraNames">, query: string): ChainName[] {
  if (!c.extraNames?.length) return [];
  const digits = cvrQuery(query);
  if (digits && c.cvr.startsWith(digits)) return [];
  const q = fold(query);
  if (!q) return [];
  const words = q.split(" ");
  if (matchesWords(c.names.map(fold), words)) return [];
  const all = c.extraNames.filter((n) => matchesWords([fold(n.name)], words));
  if (all.length) return all;
  return c.extraNames.filter((n) => words.some((w) => matchesWords([fold(n.name)], [w])));
}

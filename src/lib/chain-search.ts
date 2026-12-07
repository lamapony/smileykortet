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
 * Punctuation is ignored, so "mcdonalds" finds "McDonald's" and "7eleven" finds "7-Eleven" (as on /kaeder).
 * Names rank: exact name, then the chain's main name, then any name; ties by units.
 */
export function findChains<T extends ChainOption>(chains: T[], query: string, limit = 8): T[] {
  const digits = cvrQuery(query);
  const byCvr = digits ? chains.filter((c) => c.cvr.startsWith(digits)).sort((a, b) => b.units - a.units) : [];
  // A name can be digits too ("365"), so number input also searches names, after the CVR hits.
  const byName = byNames(chains, query).filter((c) => !byCvr.includes(c));
  return [...byCvr, ...byName].slice(0, limit);
}

/** Without spaces: fold() turns punctuation into a space, so "McDonald's" -> "mcdonald s" -> "mcdonalds". */
const squash = (s: string) => s.replace(/ /g, "");

/**
 * Each word of a name together with the words after it, without spaces: "mcdonald s" -> ["mcdonalds", "s"]. A typed word
 * that starts one of these starts a word of the name, also when the name splits it with punctuation ("7eleven").
 */
function tails(name: string): string[] {
  const words = name.split(" ");
  return words.map((_, i) => words.slice(i).join(""));
}

type Prepared = { hay: string[]; hayLoose: string[]; squashed: string[]; squashedLoose: string[] };

/** Folded names per chain, computed once per chain object: the picker runs on every keystroke. */
const prepared = new WeakMap<ChainOption, Prepared>();

function prepare(c: ChainOption): Prepared {
  let p = prepared.get(c);
  if (!p) {
    const names = c.names.map(fold);
    const hay = names.flatMap(tails);
    const squashed = names.map(squash);
    p = { hay, hayLoose: hay.map(loose), squashed, squashedLoose: squashed.map(loose) };
    prepared.set(c, p);
  }
  return p;
}

function byNames<T extends ChainOption>(chains: T[], query: string): T[] {
  const q = fold(query);
  if (!q) return [];
  const words = q.split(" ").map((w) => [w, loose(w)] as const);
  const qs = squash(q);
  const qsl = loose(qs);
  const scored: { c: T; score: number }[] = [];
  for (const c of chains) {
    const { hay, hayLoose, squashed, squashedLoose } = prepare(c);
    const hit = words.every(([w, wl]) => hay.some((h, i) => h.startsWith(w) || hayLoose[i].startsWith(wl)));
    if (!hit) continue;
    const starts = (i: number) => squashed[i].startsWith(qs) || squashedLoose[i].startsWith(qsl);
    const exact = (i: number) => squashed[i] === qs || squashedLoose[i] === qsl;
    const idx = squashed.map((_, i) => i);
    const score = idx.some(exact) ? 0 : starts(0) ? 1 : idx.some(starts) ? 2 : 3;
    scored.push({ c, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || b.c.units - a.c.units)
    .map((s) => s.c);
}

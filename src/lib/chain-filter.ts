// Filter for the /kaeder list: find a chain by the words in its label or by its CVR number. Runs in the browser on the
// rows already in the page; the typed text never leaves the device.
import { andWords, fold, hasAnd } from "./search";

export type ChainFilterable = { label: string; cvr: string };

/** Second spelling for queries typed without Danish letters: "o" may stand for ø, "a" for å/æ (same as the unit filter). */
const loose = (s: string) => s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");

/**
 * Every query word must appear in the label or the CVR number. Punctuation is ignored on both sides, so "mcdonalds"
 * finds "McDonald's" and "7-eleven" finds "7-Eleven"; spaces and a "DK" prefix in a CVR are ignored. "og"/"and"
 * between other words also matches "&", so "joe and the juice" finds "JOE & THE JUICE".
 */
export function chainMatches(c: ChainFilterable, query: string): boolean {
  const q = fold(query.replace(/^\s*dk[\s-]*(?=\d)/i, ""));
  if (!q) return true;
  const digits = q.replace(/ /g, "");
  if (/^\d+$/.test(digits) && c.cvr.includes(digits)) return true;
  const hay = fold(`${c.label} ${c.cvr}`);
  const hays = [hay, loose(hay), hay.replace(/ /g, ""), loose(hay).replace(/ /g, "")];
  const words = q.split(" ");
  const ands = andWords(words);
  return words.every((w) => hays.some((h) => h.includes(w) || h.includes(loose(w))) || (ands.has(w) && hasAnd(c.label)));
}

export function filterChains<T extends ChainFilterable>(rows: T[], query: string): T[] {
  if (!fold(query)) return rows;
  return rows.filter((c) => chainMatches(c, query));
}

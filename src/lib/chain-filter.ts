// Filter for the /kaeder list: find a chain by the words in its label or by its CVR number. Runs in the browser on the
// rows already in the page; the typed text never leaves the device.
import { fold } from "./search";
import type { ChainName } from "./types";

export type ChainFilterable = { label: string; cvr: string; extraNames?: ChainName[] };

/** Second spelling for queries typed without Danish letters: "o" may stand for ø, "a" for å/æ (same as the unit filter). */
const loose = (s: string) => s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");

function textMatches(text: string, q: string): boolean {
  const hay = fold(text);
  const hays = [hay, loose(hay), hay.replace(/ /g, ""), loose(hay).replace(/ /g, "")];
  return q.split(" ").every((w) => hays.some((h) => h.includes(w) || h.includes(loose(w))));
}

/**
 * Every query word must appear in the label, the CVR number, or one of the chain's 10+ unit extra brand names.
 * Punctuation is ignored on both sides, so "mcdonalds" finds "McDonald's", "carls jr" finds "Carl's Jr.", and spaces
 * or a "DK" prefix in a CVR are ignored.
 */
export function chainMatches(c: ChainFilterable, query: string): boolean {
  const q = fold(query.replace(/^\s*dk[\s-]*(?=\d)/i, ""));
  if (!q) return true;
  const digits = q.replace(/ /g, "");
  if (/^\d+$/.test(digits) && c.cvr.includes(digits)) return true;
  if (textMatches(`${c.label} ${c.cvr}`, q)) return true;
  if (!c.extraNames?.length) return false;
  return textMatches(c.extraNames.map((n) => n.name).join(" "), q);
}

/**
 * When a row matched via `extraNames` rather than its visible label or CVR, returns the matching extra names so the
 * table row explains why it is shown.
 */
export function matchedFilterExtras(c: ChainFilterable, query: string): ChainName[] {
  if (!c.extraNames?.length) return [];
  const q = fold(query.replace(/^\s*dk[\s-]*(?=\d)/i, ""));
  if (!q) return [];
  const digits = q.replace(/ /g, "");
  if (/^\d+$/.test(digits) && c.cvr.includes(digits)) return [];
  if (textMatches(`${c.label} ${c.cvr}`, q)) return [];
  const all = c.extraNames.filter((n) => textMatches(n.name, q));
  if (all.length) return all;
  return c.extraNames.filter((n) => q.split(" ").some((w) => textMatches(n.name, w)));
}

export function filterChains<T extends ChainFilterable>(rows: T[], query: string): T[] {
  if (!fold(query)) return rows;
  return rows.filter((c) => chainMatches(c, query));
}

import { fold } from "./search";

/** One entry of public/data/postcodes.json: [postcode, city, units]. */
export type Pc = [postcode: string, city: string, units: number];

export type Jump =
  | { kind: "go"; postcode: string }
  | { kind: "choose"; matches: Pc[] }
  | { kind: "unknown-postcode"; postcode: string }
  | { kind: "none" };

/** Folded spelling with Danish letters reduced to one letter, so "Kobenhavn" and "Koebenhavn" both find København. */
const loose = (s: string) => s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");

/**
 * Resolves what a reader typed in the postcode page's "other postcode" field. A leading 4-digit postcode wins (this also
 * covers a picked datalist option "2200 København N"). A town opens directly when exactly one postcode carries that
 * exact name (Roskilde -> 4000); a town spread over several postcodes (Aarhus C, Aarhus N, ...) returns them to choose.
 */
export function resolveJump(index: readonly Pc[], text: string): Jump {
  const s = text.trim();
  if (!s) return { kind: "none" };
  const pc = /^(\d{4})\b/.exec(s)?.[1];
  if (pc) return index.some((p) => p[0] === pc) ? { kind: "go", postcode: pc } : { kind: "unknown-postcode", postcode: pc };
  const f = loose(fold(s));
  if (!f) return { kind: "none" };
  const city = (p: Pc) => loose(fold(p[1]));
  const exact = index.filter((p) => city(p) === f);
  if (exact.length === 1) return { kind: "go", postcode: exact[0][0] };
  const starts = exact.length ? exact : index.filter((p) => city(p).startsWith(f));
  if (starts.length === 1) return { kind: "go", postcode: starts[0][0] };
  return starts.length ? { kind: "choose", matches: starts } : { kind: "none" };
}

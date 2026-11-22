// Home search by street name: "Jagtvej" or "Jægersborggade 41" lists the postcodes where that street has units.
// Runs in the browser on the whole street index (public/data/streets/*.json); the typed text never leaves the device.
import { fold } from "./search";

/** A street file row: [street, postcode, units, postcode, units, ...] (see src/lib/street-core.mjs). */
export type StreetRow = (string | number)[];
export type Street = { name: string; key: string; loose: string; pcs: [postcode: string, units: number][] };
export type StreetHit = { street: string; postcode: string; units: number; exact: boolean };

/** Second spelling for text typed without Danish letters (same rule as the name filter): ø -> o, å/æ -> a. */
const loose = (s: string) => s.replace(/aa/g, "a").replace(/ae/g, "a").replace(/oe/g, "o");

/** Folds every street once, when the files have loaded. */
export function prepareStreets(parts: StreetRow[][]): Street[] {
  return parts.flat().map(([name, ...rest]) => {
    const key = fold(String(name));
    const pcs: [string, number][] = [];
    for (let i = 0; i < rest.length; i += 2) pcs.push([String(rest[i]), Number(rest[i + 1])]);
    return { name: String(name), key, loose: loose(key), pcs };
  });
}

/**
 * The street and house number in what the reader typed: the text before a comma, a slash or a word starting with a digit
 * is the street;
 * a number of 1 to 3 digits right after it is the house number (its letter is dropped, so "41B" and "41 B" both find
 * "41B"). A 4-digit number there is a postcode, not a house number. Null when the street part has fewer than 3 letters,
 * which includes text that starts with a number.
 */
export function streetQuery(q: string): { street: string; number: string | null } | null {
  const cut = q.search(/[,/]|\s\d|^\s*\d/); // the same cut as streetOf, so "Airside T2" stays one street
  const street = (cut === -1 ? q : q.slice(0, cut)).replace(/\s+/g, " ").trim();
  if (fold(street).replace(/ /g, "").length < 3) return null;
  const number = cut === -1 ? null : (/^[\s,/]*(\d{1,3})(?!\d)/.exec(q.slice(cut))?.[1] ?? null);
  return { street, number };
}

/**
 * Streets that start with the typed street, one hit per street and postcode. The typed street itself comes first, then
 * longer street names; within each, postcodes in number order. This orders streets by spelling, never units by result.
 */
export function findStreets(streets: Street[], typed: string): StreetHit[] {
  const f = fold(typed);
  if (!f) return [];
  const fl = loose(f);
  const hits: StreetHit[] = [];
  for (const s of streets) {
    if (!(s.key.startsWith(f) || s.loose.startsWith(fl))) continue;
    const exact = s.key === f || s.loose === fl;
    for (const [postcode, units] of s.pcs) hits.push({ street: s.name, postcode, units, exact });
  }
  return hits.sort(
    (a, b) => Number(b.exact) - Number(a.exact) || a.postcode.localeCompare(b.postcode) || a.street.localeCompare(b.street, "da"),
  );
}

/** Filter text for the opened postcode list: the street as published, plus the house number if one was typed. */
export function streetFilter(hit: StreetHit, number: string | null): string {
  return number ? `${hit.street} ${number}` : hit.street;
}

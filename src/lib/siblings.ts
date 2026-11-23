import type { PostcodeEntry } from "./types";

/** How many sibling postcodes are always visible; the rest sit behind a toggle. */
export const NEAREST = 6;

export type CitySiblings = {
  city: string;
  /** postcodes in the city, this one included */
  count: number;
  /** units in all of the city's postcodes, this one included */
  units: number;
  /** the closest other postcodes of the same city by number, in postcode order */
  nearest: PostcodeEntry[];
  /** every other postcode of the same city, in postcode order */
  others: PostcodeEntry[];
};

/**
 * Other postcodes with the same town name (København K alone has 189). Null when the town has only this postcode.
 * Same town name is the only criterion: the dataset's own city field, no geography is guessed.
 */
export function citySiblings(all: PostcodeEntry[], pc: string, nearest = NEAREST): CitySiblings | null {
  const self = all.find((p) => p.postcode === pc);
  if (!self) return null;
  const same = all.filter((p) => p.city === self.city).sort((a, b) => a.postcode.localeCompare(b.postcode));
  if (same.length < 2) return null;
  const others = same.filter((p) => p.postcode !== pc);
  const n = Number(pc);
  const close = [...others]
    .sort((a, b) => Math.abs(Number(a.postcode) - n) - Math.abs(Number(b.postcode) - n) || a.postcode.localeCompare(b.postcode))
    .slice(0, nearest)
    .sort((a, b) => a.postcode.localeCompare(b.postcode));
  return { city: self.city, count: same.length, units: same.reduce((s, p) => s + p.units, 0), nearest: close, others };
}

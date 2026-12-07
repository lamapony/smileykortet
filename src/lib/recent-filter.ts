import { matches } from "./search";

/** The leading fields of a /data/recent.json row: id, name, address, postcode, city (then result, date, url, type). */
export type RecentRowHead = readonly [id: string, name: string, address: string, postcode: string, city: string, ...rest: unknown[]];

/**
 * Rows of the recent-remarks feed within a postcode area (first digit, "" = whole country) whose name, address,
 * postcode or town match every word of `query` (same folding as the unit filter). Keeps the feed's date order.
 */
export function filterRecent<T extends RecentRowHead>(rows: readonly T[], area: string, query: string): T[] {
  return rows.filter((r) => (!area || r[3][0] === area) && matches({ name: r[1], address: `${r[2]} ${r[3]} ${r[4]}` }, query));
}

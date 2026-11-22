// Street index shared by the build (scripts/build-client-data.mjs) and its tests. A street is the part of a published
// address before the house number, a comma or a slash: "Jagtvej 12 st" -> "Jagtvej", "Amagertorv, Helligåndskirken"
// -> "Amagertorv". Values come from the dump unchanged; only the grouping is ours.

/** Number of street files. The client always fetches all of them, so no request depends on what the reader typed. */
export const STREET_PARTS = 2;

/** Street part of a published address, or "" when the address starts with a number. */
export function streetOf(/** @type {string} */ address) {
  const cut = address.search(/[,/]|\s\d|^\d/);
  return (cut === -1 ? address : address.slice(0, cut)).replace(/\s+/g, " ").trim();
}

/**
 * Street files: STREET_PARTS lists of rows `[street, postcode, units, postcode, units, ...]`, postcodes in number order.
 * Streets are grouped case-insensitively and shown in their most common spelling. Rows are dealt out by position in the
 * sorted list (row i goes to part i % STREET_PARTS), never by letters, so the part a street sits in reveals nothing.
 * @param {{ address: string, postcode: string }[]} units
 * @returns {(string | number)[][][]}
 */
export function streetFiles(units) {
  /** @type {Map<string, { spellings: Map<string, number>, pcs: Map<string, number> }>} */
  const byKey = new Map();
  for (const u of units) {
    if (!/^\d{4}$/.test(u.postcode)) continue;
    const street = streetOf(u.address);
    if (!street) continue;
    const key = street.toLocaleLowerCase("da");
    const e = byKey.get(key) ?? { spellings: new Map(), pcs: new Map() };
    e.spellings.set(street, (e.spellings.get(street) ?? 0) + 1);
    e.pcs.set(u.postcode, (e.pcs.get(u.postcode) ?? 0) + 1);
    byKey.set(key, e);
  }
  const rows = [...byKey.keys()].sort().map((key) => {
    const e = /** @type {NonNullable<ReturnType<typeof byKey.get>>} */ (byKey.get(key));
    const name = [...e.spellings].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    return [name, ...[...e.pcs].sort((a, b) => a[0].localeCompare(b[0])).flat()];
  });
  /** @type {(string | number)[][][]} */
  const parts = Array.from({ length: STREET_PARTS }, () => []);
  rows.forEach((r, i) => parts[i % STREET_PARTS].push(r));
  return parts;
}

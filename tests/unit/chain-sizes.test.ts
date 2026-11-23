// chainSizes feeds the "Samme CVR: n enheder" link in unit rows: it must name only real chains (CVR with >= 10 units,
// i.e. a /kaede page exists) and carry the same unit count as the chain page.
import { describe, expect, it } from "vitest";
import { chainSizes, chains, unitsIn } from "@/lib/data";
import { CHAIN_MIN_UNITS } from "@/lib/constants";

describe("chainSizes", () => {
  it("without units: every chain with its unit count, nothing else", () => {
    const all = chainSizes();
    expect(Object.keys(all).length).toBe(chains().length);
    for (const c of chains()) expect(all[c.cvr]).toBe(c.units);
    for (const n of Object.values(all)) expect(n).toBeGreaterThanOrEqual(CHAIN_MIN_UNITS);
  });

  it("for a postcode: only chains that have a unit there, and every such chain", () => {
    const units = unitsIn("2200");
    const sizes = chainSizes(units);
    const all = chainSizes();
    const expected = new Set(units.map((u) => u.cvr).filter((cvr): cvr is string => !!cvr && cvr in all));
    expect(new Set(Object.keys(sizes))).toEqual(expected);
    expect(expected.size).toBeGreaterThan(0);
    for (const cvr of expected) expect(sizes[cvr]).toBe(all[cvr]);
  });

  it("ignores units without a CVR or with a CVR below the chain threshold", () => {
    expect(chainSizes([{ cvr: null }, { cvr: "00000000" }])).toEqual({});
  });
});

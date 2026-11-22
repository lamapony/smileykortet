import { describe, expect, it } from "vitest";
import { bigTowns, SUGGESTION_LIMIT, TOWN_PART_UNITS, townSlug } from "@/lib/smiley-core.mjs";
import { postcodes } from "@/lib/data";

const pc = (postcode: string, city: string, units: number) => ({ postcode, city, units });

describe("townSlug", () => {
  it("folds Danish letters and spaces", () => {
    expect(townSlug("København K")).toBe("koebenhavn-k");
    expect(townSlug("Frederiksberg C")).toBe("frederiksberg-c");
    expect(townSlug("Århus")).toBe("aarhus");
  });
});

describe("bigTowns", () => {
  it("keeps only towns with more postcodes than the suggestions list", () => {
    const small = Array.from({ length: SUGGESTION_LIMIT }, (_, i) => pc(`500${i}`, "Lille", 5));
    const big = Array.from({ length: SUGGESTION_LIMIT + 1 }, (_, i) => pc(`10${10 + i}`, "Stor By", 5));
    const t = bigTowns([...small, ...big]);
    expect(t.map((x) => x.city)).toEqual(["Stor By"]);
    expect(t[0]).toMatchObject({ slug: "stor-by", units: 5 * (SUGGESTION_LIMIT + 1), parts: [big.map((p) => p.postcode)] });
  });

  it("cuts parts at whole postcodes, in number order, never over the unit limit unless one postcode is larger", () => {
    const list = [pc("1003", "X", 600), pc("1001", "X", 500), pc("1002", "X", TOWN_PART_UNITS + 1), ...Array.from({ length: 7 }, (_, i) => pc(`110${i}`, "X", 1))];
    const [t] = bigTowns(list);
    expect(t.parts).toEqual([["1001"], ["1002"], ["1003", "1100", "1101", "1102", "1103", "1104", "1105", "1106"]]);
  });

  it("on the committed data: every postcode of a big town is in exactly one part, and the counts add up", () => {
    const towns = bigTowns(postcodes());
    expect(towns.length).toBeGreaterThan(0);
    for (const t of towns) {
      const mine = postcodes().filter((p) => p.city === t.city);
      expect(t.parts.flat(), t.city).toEqual(mine.map((p) => p.postcode).sort());
      expect(t.units, t.city).toBe(mine.reduce((s, p) => s + p.units, 0));
      expect(mine.length, t.city).toBeGreaterThan(SUGGESTION_LIMIT);
    }
  });
});

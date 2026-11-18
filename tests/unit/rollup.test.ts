import { describe, expect, it } from "vitest";
import { chainRollup, distribution, leadingNames, share } from "@/lib/smiley-core.mjs";
import { loadFixture } from "./fixture";
import type { Unit } from "@/lib/types";

const u = (id: string, cvr: string | null, result: 1 | 2 | 3 | 4 | null, industry = "Dagligvareforretninger"): Unit => ({
  id, name: `Netto ${id}`, address: "Vej 1", postcode: "2200", city: "København N", cvr, industry, industryCode: "DD.47.10.99",
  industryText: "", type: "Detail", inspections: result ? [{ result, date: "2026-01-01" }] : [], url: `https://findsmiley.dk/${id}`, canteen: false,
});

describe("share", () => {
  it("is a percentage with one decimal of n", () => {
    expect(share(997, 1007)).toBe(99);
    expect(share(1, 3)).toBe(33.3);
    expect(share(2, 3)).toBe(66.7);
  });
  it("is null (not 0) when n is 0", () => {
    expect(share(0, 0)).toBeNull();
  });
});

describe("distribution", () => {
  it("counts units without a result separately, never as result 1", () => {
    const d = distribution([u("1", "1", 1), u("2", "1", 2), u("3", "1", null)]);
    expect(d).toEqual({ total: 3, rated: 2, none: 1, counts: { 1: 1, 2: 1, 3: 0, 4: 0 } });
  });
});

describe("chainRollup", () => {
  it("includes only CVRs with at least minUnits units and ignores units without CVR", () => {
    const units = [
      ...Array.from({ length: 10 }, (_, i) => u(`a${i}`, "11111111", i === 0 ? 4 : i === 1 ? null : 1)),
      ...Array.from({ length: 9 }, (_, i) => u(`b${i}`, "22222222", 1)),
      ...Array.from({ length: 12 }, (_, i) => u(`c${i}`, null, 1)),
    ];
    const chains = chainRollup(units, 10);
    expect(chains.map((c) => c.cvr)).toEqual(["11111111"]);
    const c = chains[0];
    expect(c.units).toBe(10);
    expect(c.rated).toBe(9);
    expect(c.none).toBe(1);
    expect(c.counts).toEqual({ 1: 8, 2: 0, 3: 0, 4: 1 });
    expect(c.share1).toBe(share(8, 9));
    expect(c.share1).toBe(88.9);
  });

  it("splits by industry with counts that add up", () => {
    const units = [...Array.from({ length: 6 }, (_, i) => u(`a${i}`, "1", 1)), ...Array.from({ length: 4 }, (_, i) => u(`b${i}`, "1", 2, "Bagere og bagerafdelinger"))];
    const [c] = chainRollup(units, 10);
    expect(c.industries.map((i) => [i.industry, i.units, i.counts[1], i.counts[2]])).toEqual([
      ["Dagligvareforretninger", 6, 6, 0],
      ["Bagere og bagerafdelinger", 4, 0, 4],
    ]);
  });

  it("works on the real fixture rows (CVR 35954716 rows are present)", async () => {
    const { units } = await loadFixture();
    const chains = chainRollup(units, 5);
    const c = chains.find((x) => x.cvr === "35954716")!;
    expect(c).toBeDefined();
    expect(c.counts[1] + c.counts[2] + c.counts[3] + c.counts[4]).toBe(c.rated);
    expect(c.rated + c.none).toBe(c.units);
  });
});

describe("leadingNames", () => {
  it("returns the most common first words with their most common spelling", () => {
    expect(leadingNames(["Netto A", "Netto B", "netto C", "føtex D", "Bilka E"])).toEqual([
      { name: "Netto", count: 3 },
      { name: "føtex", count: 1 },
      { name: "Bilka", count: 1 },
    ]);
  });
});

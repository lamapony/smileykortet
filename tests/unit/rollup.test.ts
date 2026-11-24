import { describe, expect, it } from "vitest";
import { chainRollup, distribution, leadingNames, share } from "@/lib/smiley-core.mjs";
import { loadFixture } from "./fixture";
import { allUnits, chains } from "@/lib/data";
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

describe("leadingNames: brand phrases", () => {
  const many = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i));

  it("keeps the words most names of a group start with (Burger King, not Burger)", () => {
    const names = [...many(10, (i) => `Burger King ${["Valby", "Fields", "Lyngby"][i % 3]}`), "Burger King - Taastrup", "King Food Danmark A/S"];
    expect(leadingNames(names)).toEqual([
      { name: "Burger King", count: 11 },
      { name: "King", count: 1 },
    ]);
  });

  it("keeps a one-letter first part (7-Eleven, not Eleven) and stops at a branch word", () => {
    expect(leadingNames(many(12, (i) => `7-Eleven Butik ${i + 60}`))).toEqual([{ name: "7-Eleven", count: 12 }]);
  });

  it("stops before a company form or a country suffix", () => {
    expect(leadingNames(many(10, (i) => (i % 2 ? "Harald Nyborg A/S" : `Harald Nyborg A/S ${i}`)))[0].name).toBe("Harald Nyborg");
    expect(leadingNames(many(10, (i) => `Compass Group DK A/S ${i} hos Kunde ${i}`))[0].name).toBe("Compass Group");
  });

  it("keeps an ampersand inside the phrase and uses the most common spelling", () => {
    const names = [...many(9, (i) => `JOE & THE JUICE - Butik ${i}`), "Joe & The Juice - Grønnegade 3", "JOE & THE JUICE Hovedkontor"];
    expect(leadingNames(names)[0].name).toBe("JOE & THE JUICE");
    expect(leadingNames(many(10, (i) => `Dagrofa Foodservice Cash & Carry ${i}`))[0].name).toBe("Dagrofa Foodservice Cash & Carry");
  });

  it("never ends on a small word (Center for ..., not Center for)", () => {
    expect(leadingNames(many(10, (i) => `Center for ${["Botilbud", "Rehabilitering"][i % 2]}`))[0].name).toBe("Center");
  });

  it("keeps one word when names differ after it, when under 75 % agree, or when the group has fewer than 10 names", () => {
    expect(leadingNames(many(12, (i) => `Netto ${i}`))[0].name).toBe("Netto");
    expect(leadingNames([...many(7, () => "Espresso House"), ...many(4, (i) => `Espresso Bar ${i}`)])[0].name).toBe("Espresso");
    expect(leadingNames(many(9, () => "Espresso House"))[0].name).toBe("Espresso");
    expect(leadingNames(many(10, () => "Espresso House"))[0].name).toBe("Espresso House");
  });
});

describe("committed chain labels", () => {
  it("data/chains.json names are what leadingNames gives for the committed units (Burger King, 7-Eleven, Harald Nyborg)", () => {
    const byCvr = new Map<string, string[]>();
    for (const x of allUnits()) if (x.cvr) byCvr.set(x.cvr, [...(byCvr.get(x.cvr) ?? []), x.name]);
    for (const c of chains()) expect(leadingNames(byCvr.get(c.cvr)!), c.cvr).toEqual(c.names);
    const first = new Map(chains().map((c) => [c.cvr, c.names[0].name]));
    expect(first.get("19033546")).toBe("Burger King");
    expect(first.get("27367364")).toBe("7-Eleven");
    expect(first.get("37783315")).toBe("Harald Nyborg");
    expect(first.get("35954716")).toBe("Netto");
  });
});

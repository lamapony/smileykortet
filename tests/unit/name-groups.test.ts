import { describe, expect, it } from "vitest";
import { buildNameGroups, findNameGroup, nameKeys } from "@/lib/name-groups";
import { findChains } from "@/lib/chain-search";
import { allUnits, chainLabel, chains, nameGroups } from "@/lib/data";
import { CHAIN_MIN_UNITS } from "@/lib/constants";

describe("nameKeys", () => {
  it("takes the first word and the first two words, with punctuation as a space and dropped", () => {
    expect(nameKeys("REMA 1000 Valby")).toEqual(["rema", "rema 1000"]);
    expect(nameKeys("7-Eleven Butik")).toEqual(expect.arrayContaining(["7 eleven", "7eleven", "7eleven butik"]));
    expect(nameKeys("McDonald's Roskilde")).toEqual(expect.arrayContaining(["mcdonald", "mcdonald s", "mcdonalds", "mcdonalds roskilde"]));
  });
  it("folds Danish letters so a plain-letter query finds them", () => {
    expect(nameKeys("Min Købmand Aabybro")).toEqual(["min", "min kobmand"]);
  });
  it("leaves out one-letter keys", () => {
    expect(nameKeys("A Café")).toEqual(["a cafe"]);
  });
});

describe("buildNameGroups / findNameGroup", () => {
  const u = (name: string, cvr: string | null) => ({ name, cvr });
  const units = [
    ...Array.from({ length: 6 }, (_, i) => u(`REMA 1000 By${i}`, `1000000${i}`)),
    u("REMA 1000 Uden", null),
    ...Array.from({ length: 12 }, (_, i) => u(`Netto ${i}`, "35954716")),
  ];
  const groups = buildNameGroups(units, new Set(["35954716"]), 5);
  it("counts units, CVR numbers and units without one, outside the chains only", () => {
    expect(findNameGroup(groups, "rema 1000")).toEqual([7, 6, 1]);
    expect(findNameGroup(groups, "Netto")).toBeNull();
  });
  it("matches a whole leading word, in any case and spelling, not a part of one or three words", () => {
    expect(findNameGroup(groups, "REMA")).toEqual([7, 6, 1]);
    expect(findNameGroup(groups, "  Rema-1000 ")).toEqual([7, 6, 1]);
    expect(findNameGroup(groups, "rem")).toBeNull();
    expect(findNameGroup(groups, "rema 1000 by1")).toBeNull();
    expect(findNameGroup(groups, "")).toBeNull();
  });
  it("keeps only names with at least `min` units", () => {
    expect(buildNameGroups(units, new Set(["35954716"]), 8)).toEqual({});
  });
});

describe("committed data", () => {
  const list = chains().map((c) => ({ cvr: c.cvr, label: chainLabel(c), names: c.names.map((n) => n.name), units: c.units }));
  const chainCvrs = new Set(list.map((c) => c.cvr));
  const groups = nameGroups();

  it("REMA 1000 and Min Købmand: no chain, but hundreds of units under their own CVR numbers", () => {
    for (const q of ["REMA 1000", "rema", "Min Købmand", "min kobmand"]) {
      expect(findChains(list, q), q).toEqual([]);
      const g = findNameGroup(groups, q)!;
      expect(g, q).not.toBeNull();
      expect(g[0], q).toBeGreaterThanOrEqual(100);
    }
  });

  it("counts match a direct recount of the units, and every counted CVR is below the chain size", () => {
    const fold = (s: string) => s.toLocaleLowerCase("da").replace(/ø/g, "o");
    const rema = allUnits().filter((x) => fold(x.name).startsWith("rema 1000") && !(x.cvr && chainCvrs.has(x.cvr)));
    const cvrs = new Set(rema.filter((x) => x.cvr).map((x) => x.cvr));
    expect(findNameGroup(groups, "rema 1000")).toEqual([rema.length, cvrs.size, rema.filter((x) => !x.cvr).length]);
    const perCvr = new Map<string, number>();
    for (const x of allUnits()) if (x.cvr) perCvr.set(x.cvr, (perCvr.get(x.cvr) ?? 0) + 1);
    for (const c of cvrs) expect(perCvr.get(c!)!).toBeLessThan(CHAIN_MIN_UNITS);
  });

  it("stays small enough to ship in the home page", () => {
    expect(JSON.stringify(groups).length).toBeLessThan(15_000);
  });
});

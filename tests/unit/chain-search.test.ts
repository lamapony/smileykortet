import { describe, expect, it } from "vitest";
import { cvrQuery, findChains, matchedExtraNames, type ChainOption } from "@/lib/chain-search";
import { chainExtraNames, chainLabel, chains as loadChains } from "@/lib/data";
import type { ChainName } from "@/lib/types";

const c = (cvr: string, names: string[], units: number, extraNames?: ChainName[]): ChainOption => ({
  cvr,
  label: names.join(", "),
  names,
  ...(extraNames?.length ? { extraNames } : {}),
  units,
});
const list = [
  c("35954716", ["Netto", "føtex", "Bilka"], 1072, [
    { name: "Salling", count: 25 },
    { name: "Starbucks", count: 16 },
    { name: "Carl's Jr.", count: 16 },
  ]),
  c("10000001", ["SuperBrugsen", "Kvickly", "Brugsen"], 430, [{ name: "Coop", count: 26 }]),
  c("10000002", ["Café", "Aarhus"], 12),
  c("20000003", ["7-Eleven"], 150),
  c("10000004", ["Brugsen"], 20),
  c("30000005", ["Starbucks"], 15),
];
const cvrs = (q: string) => findChains(list, q).map((x) => x.cvr);

describe("findChains", () => {
  it("finds a brand that is not the first name of its chain", () => {
    expect(cvrs("føtex")).toEqual(["35954716"]);
    expect(cvrs("Bilka")).toEqual(["35954716"]);
    expect(cvrs("kvickly")).toEqual(["10000001"]);
  });
  it("is case-, accent- and æøå-tolerant", () => {
    expect(cvrs("FOTEX")).toEqual(["35954716"]);
    expect(cvrs("foetex")).toEqual(["35954716"]);
    expect(cvrs("cafe")).toEqual(["10000002"]);
  });
  it("matches the start of a word, not the middle", () => {
    expect(cvrs("ilka")).toEqual([]);
    expect(cvrs("eleven")).toEqual(["20000003"]);
    expect(cvrs("7-eleven")).toEqual(["20000003"]);
  });
  it("ranks an exact name first, then the main name, then by units", () => {
    expect(cvrs("bru")).toEqual(["10000004", "10000001"]);
    expect(cvrs("brugsen")).toEqual(["10000001", "10000004"]);
    expect(cvrs("super")).toEqual(["10000001"]);
  });
  it("finds a CVR by its first digits, with spaces or a DK prefix", () => {
    expect(cvrs("3595")).toEqual(["35954716"]);
    expect(cvrs("DK 35 95 47 16")).toEqual(["35954716"]);
    expect(cvrs("1000")).toEqual(["10000001", "10000004", "10000002"]);
    expect(cvrs("99999999")).toEqual([]);
  });
  it("finds a brand beyond the top three names and ranks visible names ahead of extra names", () => {
    expect(cvrs("coop")).toEqual(["10000001"]);
    expect(cvrs("salling")).toEqual(["35954716"]);
    expect(cvrs("carl")).toEqual(["35954716"]);
    expect(cvrs("starbucks")).toEqual(["30000005", "35954716"]);
  });
  it("explains extra-name hits only when the visible label or CVR did not match", () => {
    expect(matchedExtraNames(list[0], "starbucks")).toEqual([{ name: "Starbucks", count: 16 }]);
    expect(matchedExtraNames(list[0], "bilka")).toEqual([]);
    expect(matchedExtraNames(list[0], "35954716")).toEqual([]);
  });
  it("an empty query lists nothing and the limit holds", () => {
    expect(cvrs("  ")).toEqual([]);
    expect(findChains(list, "1", 2)).toHaveLength(2);
  });
});

describe("cvrQuery", () => {
  it("returns digits only for number-like input", () => {
    expect(cvrQuery("35.95.47.16")).toBe("35954716");
    expect(cvrQuery("Netto")).toBeNull();
  });
});

describe("real chain list", () => {
  const chains = loadChains().map((x) =>
    c(
      x.cvr,
      x.names.map((n) => n.name),
      x.units,
      chainExtraNames(x.cvr),
    ),
  );
  it("every chain is reachable by its CVR, by each of its top three names, and by every 10+ unit extra brand", () => {
    let extraCount = 0;
    for (const ch of chains) {
      expect(findChains(chains, ch.cvr).map((x) => x.cvr)).toContain(ch.cvr);
      for (const n of ch.names) expect(findChains(chains, n, chains.length).map((x) => x.cvr), n).toContain(ch.cvr);
      const shown = new Set(ch.names.map((n) => n.toLocaleLowerCase("da")));
      for (const e of ch.extraNames ?? []) {
        extraCount++;
        expect(shown.has(e.name.toLocaleLowerCase("da")), `${ch.cvr} duplicate extra ${e.name}`).toBe(false);
        expect(findChains(chains, e.name, chains.length).map((x) => x.cvr), e.name).toContain(ch.cvr);
      }
    }
    expect(extraCount).toBeGreaterThan(0);
    expect(findChains(chains, "Starbucks").map((x) => x.cvr)).toContain("35954716");
    expect(findChains(chains, "Coop").map((x) => x.cvr)).toContain("26259495");
    expect(findChains(chains, "Herlev Hospital").map((x) => x.cvr)).toContain("29190623");
    expect(chainLabel(loadChains().find((x) => x.cvr === "35954716")!)).toBe("Netto, føtex, Bilka");
  });
});

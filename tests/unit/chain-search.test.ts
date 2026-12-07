import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cvrQuery, findChains, type ChainOption } from "@/lib/chain-search";
import type { Chain } from "@/lib/types";

const c = (cvr: string, names: string[], units: number): ChainOption => ({ cvr, label: names.join(", "), names, units });
const list = [
  c("35954716", ["Netto", "føtex", "Bilka"], 1072),
  c("10000001", ["SuperBrugsen", "Kvickly", "Brugsen"], 430),
  c("10000002", ["Café", "Aarhus"], 12),
  c("20000003", ["7-Eleven"], 150),
  c("10000004", ["Brugsen"], 20),
  c("26589355", ["JOE & THE JUICE", "Food", "Pink"], 87),
  c("30000005", ["Andersen Bageri"], 15),
];
const cvrs = (q: string) => findChains(list, q).map((x) => x.cvr);

describe("findChains", () => {
  it("reads og and and as &", () => {
    expect(cvrs("joe and the juice")).toEqual(["26589355"]);
    expect(cvrs("joe og the")).toEqual(["26589355"]);
    expect(cvrs("joe & the juice")).toEqual(["26589355"]);
  });
  it("a lone and is the start of a name, not &", () => expect(cvrs("and")).toEqual(["30000005"]));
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
  const chains = (JSON.parse(readFileSync("data/chains.json", "utf8")) as Chain[]).map((x) =>
    c(x.cvr, x.names.map((n) => n.name), x.units),
  );
  it("every chain is reachable by its CVR and by each of its names", () => {
    for (const ch of chains) {
      expect(findChains(chains, ch.cvr).map((x) => x.cvr)).toContain(ch.cvr);
      for (const n of ch.names) expect(findChains(chains, n, chains.length).map((x) => x.cvr), n).toContain(ch.cvr);
    }
  });
});

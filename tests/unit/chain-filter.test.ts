import { describe, expect, it } from "vitest";
import { chainMatches, filterChains, matchedFilterExtras } from "@/lib/chain-filter";
import { chainExtraNames, chainLabel, chains as loadChains } from "@/lib/data";
import type { ChainName } from "@/lib/types";

const c = (label: string, cvr = "12345678", extraNames?: ChainName[]) => ({ label, cvr, ...(extraNames?.length ? { extraNames } : {}) });
const chains = loadChains();
const rows = chains.map((x) => ({ label: chainLabel(x), cvr: x.cvr, extraNames: chainExtraNames(x.cvr) }));

describe("chainMatches", () => {
  it("finds a brand that is not the first name in the label", () => expect(chainMatches(c("Netto, føtex, Bilka"), "bilka")).toBe(true));
  it("folds Danish letters and case", () => {
    expect(chainMatches(c("Netto, føtex, Bilka"), "FOETEX")).toBe(true);
    expect(chainMatches(c("Netto, føtex, Bilka"), "fotex")).toBe(true);
  });
  it("ignores punctuation in the name", () => expect(chainMatches(c("McDonald's"), "mcdonalds")).toBe(true));
  it("finds a CVR typed with spaces or a DK prefix", () => {
    expect(chainMatches(c("Netto", "35954716"), "35 95 47 16")).toBe(true);
    expect(chainMatches(c("Netto", "35954716"), "DK35954716")).toBe(true);
    expect(chainMatches(c("Netto", "35954716"), "3595")).toBe(true);
  });
  it("requires every word", () => {
    expect(chainMatches(c("Burger, King"), "burger king")).toBe(true);
    expect(chainMatches(c("Burger, King"), "burger queen")).toBe(false);
  });
  it("matches extra brands beyond the top three and reports which extra brand matched", () => {
    const salling = c("Netto, føtex, Bilka", "35954716", [
      { name: "Salling", count: 25 },
      { name: "Starbucks", count: 16 },
      { name: "Carl's Jr.", count: 16 },
    ]);
    expect(chainMatches(salling, "starbucks")).toBe(true);
    expect(chainMatches(salling, "carls jr")).toBe(true);
    expect(matchedFilterExtras(salling, "starbucks")).toEqual([{ name: "Starbucks", count: 16 }]);
    expect(matchedFilterExtras(salling, "carls")).toEqual([{ name: "Carl's Jr.", count: 16 }]);
    expect(matchedFilterExtras(salling, "bilka")).toEqual([]);
    expect(matchedFilterExtras(salling, "35954716")).toEqual([]);
  });
  it("an empty query keeps every row", () => expect(filterChains([c("a"), c("b")], "  ")).toHaveLength(2));
});

describe("on the published chains", () => {
  it("every chain is found by its CVR number, each top three name, and every 10+ unit extra brand", () => {
    for (const x of chains) {
      expect(filterChains(rows, x.cvr).map((r) => r.cvr)).toEqual([x.cvr]);
      for (const n of x.names) expect(filterChains(rows, n.name).map((r) => r.cvr)).toContain(x.cvr);
      for (const e of chainExtraNames(x.cvr)) expect(filterChains(rows, e.name).map((r) => r.cvr), e.name).toContain(x.cvr);
    }
  });
  it("finds 7-Eleven, McDonald's, Starbucks, Coop and Herlev Hospital as typed", () => {
    expect(filterChains(rows, "7-eleven").map((r) => r.label)).toEqual(expect.arrayContaining([expect.stringMatching(/Eleven/)]));
    expect(filterChains(rows, "mcdonalds").length).toBeGreaterThanOrEqual(2);
    expect(filterChains(rows, "starbucks").map((r) => r.cvr)).toContain("35954716");
    expect(filterChains(rows, "coop").map((r) => r.cvr)).toContain("26259495");
    expect(filterChains(rows, "herlev hospital").map((r) => r.cvr)).toContain("29190623");
  });
});

import { describe, expect, it } from "vitest";
import { chainMatches, filterChains } from "@/lib/chain-filter";
import { chainLabel, chains as loadChains } from "@/lib/data";

const c = (label: string, cvr = "12345678") => ({ label, cvr });
const chains = loadChains();
const rows = chains.map((x) => ({ label: chainLabel(x), cvr: x.cvr }));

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
  it("reads og and and as &", () => {
    expect(chainMatches(c("JOE & THE JUICE, Food, Pink"), "joe and the juice")).toBe(true);
    expect(chainMatches(c("JEM & FIX, jem&"), "jem og fix")).toBe(true);
    expect(chainMatches(c("Basic & More"), "basic and less")).toBe(false);
    expect(chainMatches(c("JEM & FIX, jem&"), "og")).toBe(false);
  });
  it("finds every published chain with & in a name when & is typed as og or and", () => {
    const amp = chains.filter((x) => x.names.some((n) => / & /.test(n.name)));
    expect(amp.length).toBeGreaterThan(0);
    for (const w of ["og", "and"])
      for (const x of amp) {
        const q = x.names.find((n) => / & /.test(n.name))!.name.replace(/ & /, ` ${w} `);
        expect(filterChains(rows, q).map((r) => r.cvr)).toContain(x.cvr);
      }
  });
  it("an empty query keeps every row", () => expect(filterChains([c("a"), c("b")], "  ")).toHaveLength(2));
});

describe("on the published chains", () => {
  it("every chain is found by its CVR number and by each of its names", () => {
    for (const x of chains) {
      expect(filterChains(rows, x.cvr).map((r) => r.cvr)).toEqual([x.cvr]);
      for (const n of x.names) expect(filterChains(rows, n.name).map((r) => r.cvr)).toContain(x.cvr);
    }
  });
  it("finds 7-Eleven and McDonald's as typed", () => {
    expect(filterChains(rows, "7-eleven").map((r) => r.label)).toEqual(expect.arrayContaining([expect.stringMatching(/Eleven/)]));
    expect(filterChains(rows, "mcdonalds").length).toBeGreaterThanOrEqual(2);
  });
});

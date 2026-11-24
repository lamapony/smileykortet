import { describe, expect, it } from "vitest";
import { filterUnits, fold, matches, suggestPostcodes } from "@/lib/search";
import { postcodes } from "@/lib/data";
import { loadFixture } from "./fixture";

const u = (name: string, address = "Nørrebrogade 1") => ({ name, address });

describe("fold", () => {
  it("lower-cases, folds accents and Danish letters", () => {
    expect(fold("Café ÆBLE Søstrene Å")).toBe("cafe aeble soestrene aa");
  });
});

describe("matches", () => {
  it("is case-insensitive", () => expect(matches(u("PIZZA HUT"), "pizza")).toBe(true));
  it("finds é without the accent", () => expect(matches(u("Café Hvepsereden"), "cafe")).toBe(true));
  it("finds ø typed as oe or o", () => {
    expect(matches(u("Kiosk"), "noerrebro")).toBe(true);
    expect(matches(u("Kiosk"), "norrebro")).toBe(true);
    expect(matches(u("Kiosk"), "nørrebro")).toBe(true);
  });
  it("finds å typed as aa or a", () => {
    expect(matches(u("Bager", "Åboulevard 3"), "aaboulevard")).toBe(true);
    expect(matches(u("Bager", "Åboulevard 3"), "aboulevard")).toBe(true);
  });
  it("requires every word, in name or address", () => {
    expect(matches(u("Netto", "Jagtvej 12"), "netto jagtvej")).toBe(true);
    expect(matches(u("Netto", "Jagtvej 12"), "netto amager")).toBe(false);
  });
  it("an empty query matches everything", () => expect(filterUnits([u("a"), u("b")], "  ")).toHaveLength(2));
});

describe("search over a loaded shard (fixture)", async () => {
  const { units } = await loadFixture();
  it("finds every fixture unit by its own name", () => {
    for (const x of units) expect(filterUnits(units, x.name)).toContain(x);
  });
  it("finds names with Danish letters without them", () => {
    const withAe = units.filter((x) => /[æøå]/i.test(x.name));
    expect(withAe.length).toBeGreaterThan(0);
    for (const x of withAe) {
      const ascii = x.name.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa");
      expect(filterUnits(units, ascii)).toContain(x);
    }
  });
});

describe("suggestPostcodes (home search, real postcode index)", () => {
  const index = postcodes().map((p) => [p.postcode, p.city, p.units] as [string, string, number]);
  const pcs = (q: string) => suggestPostcodes(index, q).map((p) => p[0]);
  // The plain-letter spelling a phone without a Danish keyboard produces: o for ø, a for å (æ is usually typed ae).
  const plain = (s: string) => s.replace(/ø/g, "o").replace(/Ø/g, "O").replace(/å/g, "a").replace(/Å/g, "A").replace(/æ/g, "ae").replace(/Æ/g, "Ae");

  it("digits match the start of a postcode", () => expect(pcs("800")).toContain("8000"));
  it("a town with Danish letters is found with them", () => expect(pcs("København Ø")).toContain("2100"));
  it("a town is found typed with o for ø and a for å", () => {
    expect(pcs("Kobenhavn O")).toContain("2100");
    expect(pcs("Arhus")).toContain("8000");
    expect(pcs("Koge")).toContain("4600");
    expect(pcs("Hillerod")).toContain("3400");
  });
  it("every postcode is suggested for its own town typed with plain letters", () => {
    for (const [pc, city] of index) {
      expect(suggestPostcodes(index, plain(city), index.length).map((p) => p[0]), city).toContain(pc);
    }
  });
  it("the Danish spelling keeps its matches first", () => {
    const f = fold("Aa");
    const got = suggestPostcodes(index, "Aa", index.length);
    const firstPlain = got.findIndex((p) => !fold(p[1]).startsWith(f));
    expect(firstPlain).toBeGreaterThan(0);
    expect(got.slice(firstPlain).every((p) => !fold(p[1]).startsWith(f))).toBe(true);
  });
  it("caps at 8 and ignores empty or punctuation-only input", () => {
    expect(pcs("K").length).toBeLessThanOrEqual(8);
    expect(pcs("  ")).toEqual([]);
    expect(pcs("-")).toEqual([]);
  });
});

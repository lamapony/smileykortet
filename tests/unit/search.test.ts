import { describe, expect, it } from "vitest";
import { filterUnits, fold, matches } from "@/lib/search";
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
  it("finds names with punctuation typed without it", () => {
    expect(matches(u("McDonald's Østerbrogade"), "mcdonalds")).toBe(true);
    expect(matches(u("McDonald’s"), "mc donalds")).toBe(true);
    expect(matches(u("7-Eleven Butik 1"), "7eleven")).toBe(true);
    expect(matches(u("H.C. Andersens Cafe"), "hc andersen")).toBe(true);
    expect(matches(u("Hotel D'Angleterre Restaurant"), "dangleterre")).toBe(true);
  });
  it("reads & as og or and", () => {
    expect(matches(u("JOE & THE JUICE"), "joe and the juice")).toBe(true);
    expect(matches(u("Magasin, Mad & Vin Fisk"), "mad og vin")).toBe(true);
    expect(matches(u("Green&Yellow"), "green and yellow")).toBe(true);
  });
  it("still requires every word after joining", () => {
    expect(matches(u("McDonald's", "Jagtvej 12"), "mcdonalds amager")).toBe(false);
    expect(matches(u("JOE & THE JUICE"), "joe and the pizza")).toBe(false);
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

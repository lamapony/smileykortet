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
  it("an empty query matches everything", () => expect(filterUnits([u("a"), u("b")], "  ")).toHaveLength(2));
});

describe("place matching (lists across many postcodes: a chain, the canteens)", () => {
  const netto = (address: string, postcode: string, city: string) => ({ name: "Netto", address, postcode, city });
  const units = [netto("Jagtvej 12", "2200", "København N"), netto("Søndergade 1", "8000", "Aarhus C"), netto("Vestergade 9", "8210", "Aarhus V"), netto("Algade 4", "5000", "Odense C")];
  it("finds units by town, with or without Danish letters", () => {
    expect(filterUnits(units, "aarhus", { place: true }).map((x) => x.postcode)).toEqual(["8000", "8210"]);
    expect(filterUnits(units, "netto aarhus", { place: true })).toHaveLength(2);
    expect(filterUnits(units, "kobenhavn", { place: true }).map((x) => x.postcode)).toEqual(["2200"]);
  });
  it("finds units by postcode", () => {
    expect(filterUnits(units, "8000", { place: true }).map((x) => x.postcode)).toEqual(["8000"]);
    expect(filterUnits(units, "netto 5000", { place: true }).map((x) => x.city)).toEqual(["Odense C"]);
  });
  it("still requires every word", () => expect(filterUnits(units, "aarhus jagtvej", { place: true })).toHaveLength(0));
  it("is off by default, so a postcode page does not match every unit on its own town", () => {
    expect(filterUnits(units, "aarhus")).toHaveLength(0);
    expect(matches(units[1], "8000")).toBe(false);
  });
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

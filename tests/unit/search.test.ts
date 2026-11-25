import { describe, expect, it } from "vitest";
import { filterUnits, fold, matches, matchTowns, townMatches } from "@/lib/search";
import { postcodes as loadPostcodes } from "@/lib/data";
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

describe("matchTowns", () => {
  const towns = ["København K", "Køge", "Aarhus C", "Kolding", "Ærøskøbing", "Åbyhøj"];
  const m = (q: string) => matchTowns(towns, (t) => t, q);
  it("matches the official spelling", () => expect(m("København")).toEqual(["København K"]));
  it("matches Danish letters typed as plain ones", () => {
    expect(m("Kobenhavn")).toEqual(["København K"]);
    expect(m("koebenhavn")).toEqual(["København K"]);
    expect(m("Koge")).toEqual(["Køge"]);
    expect(m("Arhus")).toEqual(["Aarhus C"]);
    expect(m("Aroskobing")).toEqual(["Ærøskøbing"]);
    expect(m("Abyhoj")).toEqual(["Åbyhøj"]);
  });
  it("lists exact spellings before plain-letter matches", () =>
    expect(matchTowns(["Køge", "Kogle"], (t) => t, "Kog")).toEqual(["Kogle", "Køge"]));
  it("is a prefix match and ignores an empty query", () => {
    expect(m("benhavn")).toEqual([]);
    expect(m("  ")).toEqual([]);
  });
  it("caps the list", () => expect(matchTowns(towns, (t) => t, "a", 2)).toHaveLength(2));
});

describe("townMatches: towns take turns", () => {
  const pc = (n: string, town: string) => ({ n, town });
  const rows = [
    ...Array.from({ length: 10 }, (_, i) => pc(`10${i}0`, "København K")),
    ...Array.from({ length: 3 }, (_, i) => pc(`15${i}0`, "København V")),
    pc("2100", "København Ø"),
    pc("2200", "København N"),
    pc("4600", "Køge"),
  ];
  const ids = (r: { n: string }[]) => r.map((x) => x.n);
  it("lists the first row of every matching town before a second row of any", () =>
    expect(ids(matchTowns(rows, (r) => r.town, "København", 6))).toEqual(["1000", "1500", "2100", "2200", "1010", "1510"]));
  it("returns every match, so the caller can count the ones that did not fit", () =>
    expect(townMatches(rows, (r) => r.town, "København")).toHaveLength(15));
  it("keeps the rows of one town in input order", () =>
    expect(ids(matchTowns(rows, (r) => r.town, "København K", 3))).toEqual(["1000", "1010", "1020"]));
  it("still puts exact spellings before plain-letter matches", () =>
    expect(ids(matchTowns([...rows, pc("9999", "Kobberup")], (r) => r.town, "Kob", 3))).toEqual(["9999", "1000", "1500"]));
  it("on real data, typing København reaches every København district (data/postcodes.json)", () => {
    const shown = new Set(matchTowns(loadPostcodes(), (p) => p.city, "København").map((p) => p.city));
    for (const d of ["København K", "København V", "København Ø", "København N", "København S", "København NV", "København SV"])
      expect(shown).toContain(d);
  });
});

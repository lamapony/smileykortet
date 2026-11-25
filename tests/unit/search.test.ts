import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { filterUnits, fold, matches, matchTowns, typedPostcode } from "@/lib/search";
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

describe("typedPostcode", () => {
  it("reads the postcode as the site prints it, with its town", () => {
    expect(typedPostcode("2200 København N")).toBe("2200");
    expect(typedPostcode(" 8000 Aarhus C ")).toBe("8000");
    expect(typedPostcode("2200 kbh")).toBe("2200");
  });
  it("reads a bare postcode and a DK- prefix", () => {
    expect(typedPostcode("0999")).toBe("0999");
    expect(typedPostcode("DK-2200")).toBe("2200");
    expect(typedPostcode("dk 5000 Odense C")).toBe("5000");
  });
  it("reads the postcode at the end of a pasted address", () =>
    expect(typedPostcode("Nørrebrogade 1, 2200 København N")).toBe("2200"));
  it("ignores a trailing house number, longer numbers and plain names", () => {
    expect(typedPostcode("Algade 1234")).toBeNull();
    expect(typedPostcode("Café 1900")).toBeNull();
    expect(typedPostcode("22000")).toBeNull();
    expect(typedPostcode("220")).toBeNull();
    expect(typedPostcode("Aarhus")).toBeNull();
  });
  it("finds every published postcode typed with its town (all 958 were a dead end)", () => {
    const pcs: { postcode: string; city: string }[] = JSON.parse(readFileSync("data/postcodes.json", "utf8"));
    expect(pcs.length).toBeGreaterThan(900);
    for (const p of pcs) expect(typedPostcode(`${p.postcode} ${p.city}`)).toBe(p.postcode);
  });
});

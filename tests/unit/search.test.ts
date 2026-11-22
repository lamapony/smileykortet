import { describe, expect, it } from "vitest";
import { filterUnits, fold, matches, placeInQuery } from "@/lib/search";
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

describe("placeInQuery", () => {
  const towns: Record<string, string> = { "2200": "København N", "2900": "Hellerup", "8000": "Aarhus C", "1432": "København K" };
  const cityOf = (pc: string) => towns[pc];
  it("finds the postcode in a pasted address and keeps the street for the name filter", () => {
    expect(placeInQuery("Jægersborggade 41, 2200 København N", cityOf)).toEqual({ postcode: "2200", filter: "Jægersborggade" });
    expect(placeInQuery("Nørrebrogade 10, 2. th, 2200 København N, Danmark", cityOf)).toEqual({ postcode: "2200", filter: "Nørrebrogade" });
  });
  it("keeps a name typed beside the postcode", () => {
    expect(placeInQuery("2200 pizza", cityOf)).toEqual({ postcode: "2200", filter: "pizza" });
    expect(placeInQuery("Noma, Refshalevej 96, 1432 København K", cityOf)).toEqual({ postcode: "1432", filter: "Noma Refshalevej" });
  });
  it("drops the town, also typed without Danish letters or as Kbh", () => {
    for (const q of ["2200 København N", "København N 2200", "2200 Kobenhavn", "Kbh N 2200", "8000 Aarhus"]) {
      expect(placeInQuery(q, cityOf)?.filter).toBe("");
    }
  });
  it("takes the last known postcode, so a 4-digit house number is not read as one", () => {
    expect(placeInQuery("Strandvejen 2200, 2900 Hellerup", cityOf)).toEqual({ postcode: "2900", filter: "Strandvejen" });
  });
  it("leaves digits-only queries, unknown postcodes and longer numbers alone", () => {
    expect(placeInQuery("2200", cityOf)).toBeNull();
    expect(placeInQuery("Vestergade 5, 9999 Ingenby", cityOf)).toBeNull();
    expect(placeInQuery("CVR 22001234", cityOf)).toBeNull();
    expect(placeInQuery("Aarhus", cityOf)).toBeNull();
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
  it("finds every fixture unit from its address written with postcode and town", () => {
    for (const x of units) {
      const place = placeInQuery(`${x.address}, ${x.postcode} ${x.city}`, (pc) => (pc === x.postcode ? x.city : undefined));
      expect(place?.postcode).toBe(x.postcode);
      expect(filterUnits(units, place!.filter)).toContain(x);
    }
  });
});

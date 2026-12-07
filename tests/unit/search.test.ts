import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { filterUnits, fold, matches, matchTowns } from "@/lib/search";
import type { PostcodeEntry } from "@/lib/types";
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

  const multi = [
    "København N",
    "København Ø",
    "Frederiksberg C",
    "Kongens Lyngby",
    "Lynge",
    "Store Heddinge",
    "Stenløse",
    "Kirke Såby",
    "Sæby",
    "Kirke Hyllinge",
    "Kruså",
    "Nørre Alslev",
    "Nørre Aaby",
    "Sønder Omme",
    "Vester Skerninge",
    "Øster Assels",
    "Bylderup-Bov",
    "Bøvlingbjerg",
    "Nykøbing F",
    "Nykøbing M",
    "Nykøbing Sj",
    "Viby J",
    "Stoholm Jyll",
    "Toreby L",
    "Lem St",
    "Odense M",
    "Charlottenlund",
  ];
  const mm = (q: string) => matchTowns(multi, (t) => t, q);

  it("expands standard Danish town abbreviations", () => {
    expect(mm("Kbh N")).toEqual(["København N"]);
    expect(mm("Kbh Ø")).toEqual(["København Ø"]);
    expect(mm("Kbh O")).toEqual(["København Ø"]);
    expect(mm("Frb C")).toEqual(["Frederiksberg C"]);
    expect(mm("Kgs. Lyngby")).toEqual(["Kongens Lyngby"]);
    expect(mm("Nr. Alslev")).toEqual(["Nørre Alslev"]);
    expect(mm("Nr Aby")).toEqual(["Nørre Aaby"]);
    expect(mm("Sdr. Omme")).toEqual(["Sønder Omme"]);
    expect(mm("St. Heddinge")).toEqual(["Store Heddinge"]);
    expect(mm("Kr. Hyllinge")).toEqual(["Kirke Hyllinge"]);
    expect(mm("Kr Saby")).toEqual(["Kirke Såby"]);
    expect(mm("V. Skerninge")).toEqual(["Vester Skerninge"]);
    expect(mm("Ø. Assels")).toEqual(["Øster Assels"]);
    expect(mm("O. Assels")).toEqual(["Øster Assels"]);
  });

  it("does not expand short ambiguous abbreviations until a second word is typed", () => {
    expect(mm("Kr")).toEqual(["Kruså"]);
    expect(mm("St")).toEqual(["Store Heddinge", "Stenløse", "Stoholm Jyll"]);
  });

  it("matches full region names for towns whose official name abbreviates the region", () => {
    expect(mm("Nykøbing Falster")).toEqual(["Nykøbing F"]);
    expect(mm("Nykobing Falster")).toEqual(["Nykøbing F"]);
    expect(mm("Nykøbing Mors")).toEqual(["Nykøbing M"]);
    expect(mm("Nykøbing Sjælland")).toEqual(["Nykøbing Sj"]);
    expect(mm("Viby Jylland")).toEqual(["Viby J"]);
    expect(mm("Stoholm Jylland")).toEqual(["Stoholm Jyll"]);
    expect(mm("Toreby Lolland")).toEqual(["Toreby L"]);
    expect(mm("Lem Stationsby")).toEqual(["Lem St"]);
    // Odense M is a postal district, not Mors.
    expect(mm("Odense Mors")).toEqual([]);
    expect(mm("Odense M")).toEqual(["Odense M"]);
  });

  it("matches a later word of a multi-word town, after full-name starts and before loose matches", () => {
    expect(mm("Lyngby")).toEqual(["Kongens Lyngby"]);
    expect(mm("lyng")).toEqual(["Lynge", "Kongens Lyngby"]);
    expect(mm("Heddinge")).toEqual(["Store Heddinge"]);
    expect(mm("Såby")).toEqual(["Kirke Såby", "Sæby"]);
    expect(mm("Saby")).toEqual(["Sæby", "Kirke Såby"]);
    expect(mm("Bov")).toEqual(["Bylderup-Bov", "Bøvlingbjerg"]);
    // Single-letter queries never match trailing district codes like "C".
    expect(mm("c")).toEqual(["Charlottenlund"]);
  });

  it("finds real multi-word, abbreviated and region-suffixed postcodes in data/postcodes.json", () => {
    const postcodes = JSON.parse(readFileSync(path.join(process.cwd(), "data/postcodes.json"), "utf8")) as PostcodeEntry[];
    const codes = (q: string) => matchTowns(postcodes, (p) => p.city, q).map((p) => p.postcode);
    expect(codes("Lyngby")).toEqual(["2800"]);
    expect(codes("Kgs. Lyngby")).toEqual(["2800"]);
    expect(codes("Kbh N")).toEqual(["2200", "2400"]);
    expect(codes("Kbh Ø")).toEqual(["2100"]);
    expect(codes("Kbh O")).toEqual(["2100"]);
    expect(codes("Frb C")[0]).toBe("1800");
    expect(codes("Nr. Alslev")).toEqual(["4840"]);
    expect(codes("Sdr. Omme")).toEqual(["7260"]);
    expect(codes("St. Heddinge")).toEqual(["4660"]);
    expect(codes("Kr. Hyllinge")).toEqual(["4070"]);
    expect(codes("Heddinge")).toEqual(["4660"]);
    expect(codes("Såby")[0]).toBe("4060");
    expect(codes("Bov")[0]).toBe("6372");
    expect(codes("Nykøbing Falster")).toEqual(["4800"]);
    expect(codes("Nykøbing Mors")).toEqual(["7900"]);
    expect(codes("Nykøbing Sjælland")).toEqual(["4500"]);
    expect(codes("Viby Jylland")).toEqual(["8260"]);
    expect(codes("Odense Mors")).toEqual([]);
  });
});

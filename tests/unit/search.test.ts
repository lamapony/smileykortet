import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { filterUnits, fold, matches, matchTowns } from "@/lib/search";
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

  it("treats a number as a door, not as digits inside a longer number", () => {
    const row = (address: string, name = "Stedet") => ({ name, address });
    const list = [
      row("Nørrebrogade 1"),
      row("Nørrebrogade 1B"),
      row("Nørrebrogade 10"),
      row("Nørrebrogade 16"),
      row("Nørrebrogade 155B"),
      row("Nørrebrogade 51 2"),
      row("Nørrebrogade 190", "7-Eleven Butik 16"),
      row("Kongens Nytorv 8-16"),
      row("6. Julivej 85 st"),
      row("Jagtvej 12", "365discount"),
    ];
    expect(filterUnits(list, "nørrebrogade 1").map((x) => x.address)).toEqual(["Nørrebrogade 1", "Nørrebrogade 1B"]);
    expect(filterUnits(list, "norrebrogade 1").map((x) => x.address)).toEqual(["Nørrebrogade 1", "Nørrebrogade 1B"]);
    // 16 is also the store number in the name, so that unit stays. 160 and 190's other digits do not.
    expect(filterUnits(list, "nørrebrogade 16").map((x) => x.address)).toEqual(["Nørrebrogade 16", "Nørrebrogade 190"]);
    expect(filterUnits(list, "nørrebrogade 155").map((x) => x.address)).toEqual(["Nørrebrogade 155B"]);
    expect(filterUnits(list, "nørrebrogade 2")).toEqual([]);
    expect(filterUnits(list, "kongens nytorv 16").map((x) => x.address)).toEqual(["Kongens Nytorv 8-16"]);
    expect(filterUnits(list, "kongens nytorv 8").map((x) => x.address)).toEqual(["Kongens Nytorv 8-16"]);
    expect(filterUnits(list, "6 julivej 85").map((x) => x.address)).toEqual(["6. Julivej 85 st"]);
    // A store number in the name still matches, with or without the street.
    expect(filterUnits(list, "365").map((x) => x.address)).toEqual(["Jagtvej 12"]);
    expect(filterUnits(list, "jagtvej 365").map((x) => x.address)).toEqual(["Jagtvej 12"]);
    // The department number is part of the name, and the street is repeated there. The name still finds the unit.
    const named = row("Pedershave Alle 4", "Omsorgscenteret Pedershave Afd. C 13-24");
    expect(filterUnits([named], named.name)).toEqual([named]);
    // "A/S" folds to the letters a and s, which occur inside the street. The name is still found.
    const company = row("Vestergade 4", "21-5 A/S");
    expect(filterUnits([company], company.name)).toEqual([company]);
    expect(filterUnits([company], "vestergade 21")).toEqual([company]);
    expect(filterUnits([company], "vestergade 9")).toEqual([]);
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

describe("house numbers in the committed 2200 shard", () => {
  const shard = JSON.parse(readFileSync("data/units/2200.json", "utf8")) as { rows: (string | null)[][] };
  const units = shard.rows.map((r) => ({ name: String(r[2]), address: String(r[3]) }));
  const addresses = (q: string) => filterUnits(units, q).map((x) => `${x.address} | ${x.name}`);

  it("nørrebrogade 1 is the two units at that door", () => {
    expect(addresses("norrebrogade 1")).toEqual(["Nørrebrogade 1 | Nbro Shop", "Nørrebrogade 1 | ALEFARM NBRO ApS"]);
  });

  it("155 finds 155 and 155B, and 16 finds door 16 plus a unit named Butik 16", () => {
    expect(addresses("nørrebrogade 155")).toEqual([
      "Nørrebrogade 155B | Cismofytten",
      "Nørrebrogade 155 | 7-Eleven Butik 2",
    ]);
    expect(addresses("nørrebrogade 16")).toEqual([
      "Nørrebrogade 16 | 365discount Kbh N. Nørrebrogade",
      "Nørrebrogade 190 | 7-Eleven Butik 16",
    ]);
  });

  it("a floor written after the door is not door 2; a store named Butik 2 still is", () => {
    expect(addresses("nørrebrogade 2")).toEqual(["Nørrebrogade 155 | 7-Eleven Butik 2"]);
  });
});

describe("a unit's own name still finds it when the name contains a number", () => {
  it("holds in every committed postcode", () => {
    for (const f of readdirSync("data/units").filter((x) => /^\d{4}\.json$/.test(x))) {
      const shard = JSON.parse(readFileSync(`data/units/${f}`, "utf8")) as { rows: (string | null)[][] };
      for (const r of shard.rows) {
        const x = { name: String(r[2]), address: String(r[3]) };
        if (!/\d/.test(x.name)) continue;
        expect(matches(x, x.name), `${f} ${x.name}`).toBe(true);
      }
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

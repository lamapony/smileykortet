import { readFileSync } from "node:fs";
import path from "node:path";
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
});

describe("matches: abbreviated street words", () => {
  const at = (address: string) => u("Kiosk", address);
  it("finds an abbreviated street by its full words", () => {
    expect(matches(at("Gl. Kongevej 10"), "gammel kongevej 10")).toBe(true);
    expect(matches(at("Sct. Clemens Torv 3"), "sankt clemens torv")).toBe(true);
    expect(matches(at("Ndr. Strandvej 2"), "nordre strandvej")).toBe(true);
    expect(matches(at("Ll. Risemarksvej 5"), "lille risemarksvej")).toBe(true);
    expect(matches(at("Nr. Tvedevej 27"), "nørre tvedevej")).toBe(true);
    expect(matches(at("Kgs. Bastionsvej 2"), "kongens bastionsvej")).toBe(true);
    expect(matches(at("Chr. Winthersvej 9a"), "christian winthersvej")).toBe(true);
  });
  it("finds a street written in full by its abbreviation", () => {
    expect(matches(at("Gammel Mønt 17"), "gl mønt")).toBe(true);
    expect(matches(at("Gammel Mønt 17"), "Gl. Mønt 17")).toBe(true);
    expect(matches(at("Søndre Fasanvej 73"), "sdr fasanvej")).toBe(true);
    expect(matches(at("Sankt Petri Passage 5"), "skt petri")).toBe(true);
  });
  it("treats Skt. and Sct. as the same word", () => {
    expect(matches(at("Skt. Clemens Torv 9"), "Sct. Clemens Torv")).toBe(true);
    expect(matches(at("Sct.Clemens Torv 17 kld."), "Skt. Clemens Torv")).toBe(true);
  });
  it("reads Sdr. as Søndre or Sønder, also typed without ø", () => {
    expect(matches(at("Sdr. Boulevard 4"), "sønder boulevard")).toBe(true);
    expect(matches(at("Sdr. Ringvej 43"), "søndre ringvej")).toBe(true);
    expect(matches(at("Sdr. Ringvej 43"), "sondre ringvej")).toBe(true);
    expect(matches(at("Sdr. Ringvej 43"), "soen")).toBe(true);
  });
  it("finds the full word while it is still being typed", () => expect(matches(at("Gl. Kongevej 10"), "gamm")).toBe(true));
  it("keeps every other word strict", () => {
    expect(matches(at("Algade 1"), "constructor")).toBe(false);
    expect(matches(u("Constructor", "Algade 1"), "constructor")).toBe(true);
    expect(matches(at("Gl. Kongevej 10"), "gammel strand")).toBe(false);
    // "st" is mostly "stuen" (ground floor), so it is not read as Store or Sankt.
    expect(matches(at("Jagtvej 4 st"), "store")).toBe(false);
    expect(matches(at("Jagtvej 4 st"), "sankt")).toBe(false);
    // Only a whole abbreviation counts: "chr" inside a word is not Christian.
    expect(matches(u("Schrøders Bageri", "Algade 1"), "christian")).toBe(false);
  });
});

describe("abbreviated street words in the committed data", () => {
  // The other spelling of each word, as a reader would type it.
  const OTHER: Record<string, string> = {
    gl: "Gammel", gammel: "Gl.", skt: "Sankt", sct: "Sankt", sankt: "Skt.", ndr: "Nordre", nordre: "Ndr.", sdr: "Søndre",
    soendre: "Sdr.", soender: "Sdr.", ll: "Lille", lille: "Ll.", nr: "Nørre", noerre: "Nr.", kgs: "Kongens", kongens: "Kgs.",
    chr: "Christian", christian: "Chr.",
  };
  // 8000: Skt. and Sct. Clemens Torv side by side; 2605: Søndre Ringvej and Sdr. Ringvej.
  for (const pc of ["8000", "2605"]) {
    it(`${pc}: every unit is found when its street is typed with the other spelling`, () => {
      const shard = JSON.parse(readFileSync(path.resolve(__dirname, `../../data/units/${pc}.json`), "utf8")) as { rows: string[][] };
      const units = shard.rows.map((r) => ({ name: r[2], address: r[3] ?? "" }));
      let checked = 0;
      for (const x of units) {
        const m = /^(.*?)\s(\d+\w*)/.exec(x.address);
        if (!m) continue;
        const words = m[1].split(/\s+/);
        const i = words.findIndex((w) => fold(w) in OTHER);
        if (i < 0) continue;
        const typed = [...words.slice(0, i), OTHER[fold(words[i])], ...words.slice(i + 1), m[2]].join(" ");
        expect(filterUnits(units, typed), `${x.address} typed as ${typed}`).toContain(x);
        checked++;
      }
      expect(checked).toBeGreaterThan(0);
    });
  }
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

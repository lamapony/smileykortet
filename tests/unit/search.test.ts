import { describe, expect, it } from "vitest";
import { editDistance, filterUnits, fold, matches, nearUnits } from "@/lib/search";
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

describe("editDistance", () => {
  it("counts insert, delete, substitute and a swap of neighbours as one", () => {
    expect(editDistance("hvepsereden", "hvepserden", 2)).toBe(1);
    expect(editDistance("pizza", "pizzza", 2)).toBe(1);
    expect(editDistance("netto", "nwtto", 2)).toBe(1);
    expect(editDistance("bager", "baegr", 2)).toBe(1);
    expect(editDistance("same", "same", 1)).toBe(0);
  });
  it("stops above the limit", () => expect(editDistance("abcdef", "uvwxyz", 1)).toBe(2));
});

describe("nearUnits (only used when nothing matches)", () => {
  const list = [u("Café Hvepsereden", "Mimersgade 113"), u("Netto", "Jagtvej 12"), u("Pizza Bella", "Nørrebrogade 1")];
  it("finds a name with one typo", () => expect(nearUnits(list, "hvepserden")).toEqual([list[0]]));
  it("finds a typo in a word typed only in part", () => expect(nearUnits(list, "hvepser")).toEqual([list[0]]));
  it("finds a street with a typo and without ø", () => expect(nearUnits(list, "norebrogade")).toEqual([list[2]]));
  it("needs every word: exact or a small typo away", () => {
    expect(nearUnits(list, "nwtto jagtvej")).toEqual([list[1]]);
    expect(nearUnits(list, "nwtto amager")).toEqual([]);
  });
  it("allows no typos in short words or numbers", () => {
    expect(nearUnits(list, "nto")).toEqual([]);
    expect(nearUnits(list, "114")).toEqual([]);
  });
  it("allows two typos only from 8 letters", () => {
    expect(nearUnits(list, "hvepsrden")).toEqual([list[0]]);
    expect(nearUnits(list, "nwtte")).toEqual([]);
  });
  it("keeps the list order, never ranks by closeness", () => {
    const two = [u("Bager B"), u("Bagar A")];
    expect(nearUnits(two, "bagor")).toEqual(two);
  });
  it("an empty query finds nothing", () => expect(nearUnits(list, "  ")).toEqual([]));
});

describe("near matches over a loaded shard (fixture)", async () => {
  const { units } = await loadFixture();
  it("finds every fixture unit by its longest name word with one letter dropped", () => {
    for (const x of units) {
      const w = fold(x.name)
        .split(" ")
        .filter((s) => s.length >= 5 && !/\d/.test(s))
        .sort((a, b) => b.length - a.length)[0];
      if (!w) continue;
      const typo = w.slice(0, 2) + w.slice(3);
      if (filterUnits(units, typo).length > 0) continue;
      expect(nearUnits(units, typo), `${x.name} as "${typo}"`).toContain(x);
    }
  });
});

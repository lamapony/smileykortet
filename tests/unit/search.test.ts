import { describe, expect, it } from "vitest";
import { filterUnits, findByName, fold, matches, nameEntries } from "@/lib/search";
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

describe("findByName (nationwide name list on the home search)", async () => {
  const { units } = await loadFixture();
  const byPc = new Map<string, string[]>();
  for (const x of units) byPc.set(x.postcode, [...(byPc.get(x.postcode) ?? []), x.name]);
  const entries = nameEntries([[...byPc]]);

  /** What the postcode page's own filter would find, on names only, grouped the same way. */
  const viaFilter = (q: string) => {
    const m = new Map<string, number>();
    for (const x of filterUnits(units.map((x) => ({ ...x, address: "" })), q)) m.set(x.postcode, (m.get(x.postcode) ?? 0) + 1);
    return [...m].sort(([a], [b]) => a.localeCompare(b));
  };

  it("finds the same units as the list filter (on the name), for every fixture name and some partial queries", () => {
    const queries = [...units.map((x) => x.name), "pizza", "cafe", "noerre", "norre", "kobenhavn", "aps", "zzqqxx"];
    for (const q of queries) expect(findByName(entries, q).map((h) => [h.postcode, h.units]), q).toEqual(viaFilter(q));
  });

  it("returns postcodes in number order with distinct names and a unit count", () => {
    const hits = findByName(
      nameEntries([[["8000", ["Netto", "Netto", "Netto Søndergade"]], ["2200", ["Netto", "Bager"]]]]),
      "netto",
    );
    expect(hits).toEqual([
      { postcode: "2200", names: ["Netto"], units: 1 },
      { postcode: "8000", names: ["Netto", "Netto Søndergade"], units: 3 },
    ]);
  });

  it("an empty query finds nothing", () => expect(findByName(entries, " ,. ")).toEqual([]));
});

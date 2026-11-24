import { describe, expect, it } from "vitest";
import { filterByResult, filterUnits, fold, matches, resultGroup, resultGroupCounts } from "@/lib/search";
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

describe("result filter", () => {
  // The second inspection is an older code 1: only the latest one may decide the group.
  const r = (name: string, result: 1 | 2 | 3 | 4 | null) => ({ name, inspections: [{ result }, { result: 1 }] });
  const list = [r("A", 1), r("B", 2), r("C", null), r("D", 4), r("E", 3), r("F", 1)];

  it("groups by the latest result only: 1, 2-4, none (missing is never counted as 1)", () => {
    expect(list.map((u) => resultGroup(u))).toEqual(["ingen", "anm", "uden", "anm", "anm", "ingen"]);
    expect(resultGroup({ inspections: [] })).toBe("uden");
  });

  it("keeps the input order, so an alphabetical list stays alphabetical", () => {
    expect(filterByResult(list, "anm").map((u) => u.name)).toEqual(["B", "D", "E"]);
    expect(filterByResult(list, "ingen").map((u) => u.name)).toEqual(["A", "F"]);
    expect(filterByResult(list, "uden").map((u) => u.name)).toEqual(["C"]);
    expect(filterByResult(list, "alle")).toBe(list);
  });

  it("counts add up to the total", () => {
    const c = resultGroupCounts(list);
    expect(c).toEqual({ alle: 6, ingen: 2, anm: 3, uden: 1 });
    expect(c.ingen + c.anm + c.uden).toBe(c.alle);
  });
});

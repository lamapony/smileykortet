import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { citySiblings } from "@/lib/siblings";
import type { PostcodeEntry } from "@/lib/types";

const pc = (postcode: string, city: string, units: number): PostcodeEntry => ({
  postcode, city, units, rated: units, none: 0, counts: { 1: units, 2: 0, 3: 0, 4: 0 }, canteens: 0,
});

const sample = [
  pc("1050", "København K", 53), pc("1051", "København K", 7), pc("1052", "København K", 2), pc("1060", "København K", 9),
  pc("1100", "København K", 30), pc("1200", "København K", 4), pc("1300", "København K", 1), pc("1400", "København K", 12),
  pc("2200", "København N", 888), pc("6700", "Esbjerg", 421), pc("6701", "Esbjerg", 1),
];

describe("citySiblings", () => {
  it("is null for a town with one postcode and for an unknown postcode", () => {
    expect(citySiblings(sample, "2200")).toBeNull();
    expect(citySiblings(sample, "9999")).toBeNull();
  });

  it("counts every postcode and unit of the town, this one included", () => {
    const s = citySiblings(sample, "1052")!;
    expect(s.city).toBe("København K");
    expect(s.count).toBe(8);
    expect(s.units).toBe(53 + 7 + 2 + 9 + 30 + 4 + 1 + 12);
    expect(s.others.map((p) => p.postcode)).toEqual(["1050", "1051", "1060", "1100", "1200", "1300", "1400"]);
  });

  it("lists the closest postcodes by number, in postcode order, never itself", () => {
    const s = citySiblings(sample, "1052", 3)!;
    expect(s.nearest.map((p) => p.postcode)).toEqual(["1050", "1051", "1060"]);
    expect(citySiblings(sample, "1400", 2)!.nearest.map((p) => p.postcode)).toEqual(["1200", "1300"]);
  });

  it("works for a town with two postcodes", () => {
    const s = citySiblings(sample, "6701")!;
    expect(s.count).toBe(2);
    expect(s.nearest.map((p) => p.postcode)).toEqual(["6700"]);
    expect(s.others).toEqual(s.nearest);
  });

  it("covers the split towns in the committed data", () => {
    const all = JSON.parse(readFileSync(path.join(process.cwd(), "data/postcodes.json"), "utf8")) as PostcodeEntry[];
    const split = all.filter((p) => citySiblings(all, p.postcode));
    // Every postcode of a split town gets the section, and each lists all of its siblings.
    for (const p of split) {
      const s = citySiblings(all, p.postcode)!;
      expect(s.others.length).toBe(all.filter((x) => x.city === p.city).length - 1);
      expect(s.nearest.length).toBe(Math.min(6, s.others.length));
    }
    expect(split.length).toBeGreaterThan(0);
  });
});

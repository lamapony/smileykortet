import { describe, expect, it } from "vitest";
import { areaLabel, AREAS, areasFromPostcodes, areaSpread, remarkCount } from "@/lib/areas";
import { manifest, postcodes } from "@/lib/data";
import type { PostcodeEntry } from "@/lib/types";

describe("areas", () => {
  it("formats area labels as plain postcode ranges", () => {
    expect(areaLabel("2")).toBe("Postnr. 2000-2999");
    expect(areaLabel("ukendt")).toBe("Ukendt postnummer");
  });

  it("rolls up postcodes into the nine postcode areas without inventing shares for empty areas", () => {
    const sample: PostcodeEntry[] = [
      { postcode: "2100", city: "København Ø", units: 100, rated: 90, none: 10, counts: { 1: 87, 2: 2, 3: 1, 4: 0 }, canteens: 2 },
      { postcode: "2200", city: "København N", units: 10, rated: 10, none: 0, counts: { 1: 8, 2: 1, 3: 0, 4: 1 }, canteens: 0 },
      { postcode: "8000", city: "Aarhus C", units: 50, rated: 50, none: 0, counts: { 1: 45, 2: 4, 3: 0, 4: 1 }, canteens: 1 },
      { postcode: "ukendt", city: "", units: 4, rated: 1, none: 3, counts: { 1: 1, 2: 0, 3: 0, 4: 0 }, canteens: 0 },
    ];
    const areas = areasFromPostcodes(sample);
    expect(areas.map((a) => a.area)).toEqual(AREAS);

    const a2 = areas.find((a) => a.area === "2")!;
    expect(a2).toMatchObject({
      total: 110,
      rated: 100,
      none: 10,
      counts: { 1: 95, 2: 3, 3: 1, 4: 1 },
      remarks: 5,
      share1: 95,
      remarkShare: 5,
    });

    const a8 = areas.find((a) => a.area === "8")!;
    expect(a8.remarks).toBe(5);
    expect(a8.remarkShare).toBe(10);

    // Empty areas keep null shares, never 0 %.
    const a1 = areas.find((a) => a.area === "1")!;
    expect(a1.total).toBe(0);
    expect(a1.share1).toBeNull();
    expect(a1.remarkShare).toBeNull();

    const spread = areaSpread(areas);
    expect(spread?.min.area).toBe("2");
    expect(spread?.max.area).toBe("8");
  });

  it("matches the committed dataset totals and accounts for unknown postcodes", () => {
    const m = manifest();
    const areas = areasFromPostcodes(postcodes());
    const knownTotal = areas.reduce((s, a) => s + a.total, 0);
    const knownRated = areas.reduce((s, a) => s + a.rated, 0);
    const knownRemarks = areas.reduce((s, a) => s + a.remarks, 0);

    expect(knownTotal).toBeLessThanOrEqual(m.rows.units);
    expect(knownRated).toBeLessThanOrEqual(m.rows.withResult);
    expect(knownRemarks).toBeLessThanOrEqual(remarkCount(m.rows.latestCounts));
    expect(areas.every((a) => a.rated > 0 && a.remarkShare != null)).toBe(true);

    const spread = areaSpread(areas)!;
    expect(spread.min.remarkShare!).toBeLessThan(spread.max.remarkShare!);
  });
});

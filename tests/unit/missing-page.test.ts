import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { classifyMissing, nearestPostcodes } from "@/lib/missing-page";

type Pc = [string, string, number];
const index: Pc[] = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/postcodes.json"), "utf8")).map(
  (p: { postcode: string; city: string; units: number }) => [p.postcode, p.city, p.units] as Pc,
);

describe("classifyMissing", () => {
  it("reads a four-digit postcode, also with a trailing slash", () => {
    expect(classifyMissing("/postnummer/0999")).toEqual({ kind: "postcode", postcode: "0999" });
    expect(classifyMissing("/postnummer/0999/")).toEqual({ kind: "postcode", postcode: "0999" });
  });
  it("flags a postcode that is not four digits", () => {
    expect(classifyMissing("/postnummer/22")).toEqual({ kind: "postcode-format", value: "22" });
    expect(classifyMissing("/postnummer/k%C3%B8benhavn")).toEqual({ kind: "postcode-format", value: "københavn" });
  });
  it("reads an eight-digit CVR on a chain path, anything else is generic", () => {
    expect(classifyMissing("/kaede/12345678")).toEqual({ kind: "chain", cvr: "12345678" });
    expect(classifyMissing("/kaede/abc")).toEqual({ kind: "other" });
    expect(classifyMissing("/nope")).toEqual({ kind: "other" });
  });
});

describe("nearestPostcodes", () => {
  const tiny: Pc[] = [["1000", "A", 1], ["2000", "B", 2], ["3000", "C", 3], ["4000", "D", 4], ["5000", "E", 5]];
  it("returns up to `each` below and above, ascending, never the number itself", () => {
    expect(nearestPostcodes(tiny, "3500", 2).map((p) => p[0])).toEqual(["2000", "3000", "4000", "5000"]);
    expect(nearestPostcodes(tiny, "3000", 1).map((p) => p[0])).toEqual(["2000", "4000"]);
  });
  it("fills only the side that exists at the ends of the range", () => {
    expect(nearestPostcodes(tiny, "0999", 3).map((p) => p[0])).toEqual(["1000", "2000", "3000"]);
    expect(nearestPostcodes(tiny, "9999", 3).map((p) => p[0])).toEqual(["3000", "4000", "5000"]);
  });
  it("on the real index, every suggestion is a postcode with units and a page", () => {
    const pcs = new Set(index.map((p: Pc) => p[0]));
    for (const nr of ["0999", "2199", "6999", "9999"]) {
      const near = nearestPostcodes(index, nr);
      expect(near.length).toBeGreaterThan(0);
      expect(near.length).toBeLessThanOrEqual(6);
      for (const p of near) expect(pcs.has(p[0]) && p[2] > 0).toBe(true);
    }
  });
});

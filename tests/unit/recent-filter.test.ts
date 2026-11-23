import { describe, expect, it } from "vitest";
import { filterRecent } from "@/lib/recent-filter";

type R = [string, string, string, string, string, number, string];
const rows: R[] = [
  ["1", "Force Majeure", "Borggade 5 st", "8000", "Aarhus C", 2, "2026-11-18"],
  ["2", "Café Øst", "Vestergade 2", "5000", "Odense C", 2, "2026-11-17"],
  ["3", "Pizza Nord", "Nørregade 9", "5200", "Odense V", 3, "2026-11-16"],
  ["4", "Kiosken", "Algade 1", "4000", "Roskilde", 2, "2026-11-15"],
];
const ids = (r: R[]) => r.map((x) => x[0]);

describe("filterRecent", () => {
  it("keeps every row with no area and no query", () => expect(ids(filterRecent(rows, "", ""))).toEqual(["1", "2", "3", "4"]));
  it("finds a town across its postcodes", () => expect(ids(filterRecent(rows, "", "odense"))).toEqual(["2", "3"]));
  it("finds a postcode", () => expect(ids(filterRecent(rows, "", "8000"))).toEqual(["1"]));
  it("finds a name typed without Danish letters", () => expect(ids(filterRecent(rows, "", "cafe ost"))).toEqual(["2"]));
  it("combines the area and the query", () => {
    expect(ids(filterRecent(rows, "5", "pizza"))).toEqual(["3"]);
    expect(ids(filterRecent(rows, "8", "odense"))).toEqual([]);
  });
  it("keeps the feed order", () => expect(ids(filterRecent([...rows].reverse(), "", "odense"))).toEqual(["3", "2"]));
});

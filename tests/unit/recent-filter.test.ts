import { describe, expect, it } from "vitest";
import { countRecentByArea, countRemarkCodes, filterRecent, type RecentRow } from "@/lib/recent-filter";
import { recent } from "@/lib/data";

const row = (id: string, postcode: string, result: 2 | 3 | 4, date: string): RecentRow => [
  id, `Sted ${id}`, "Hovedgaden 1", postcode, "By", result, date, null, "Detail",
];

describe("recent-filter", () => {
  const sample: RecentRow[] = [
    row("1", "2200", 2, "2026-11-18"),
    row("2", "2100", 4, "2026-11-16"),
    row("3", "8000", 3, "2026-11-09"),
    row("4", "9000", 2, "2026-11-05"),
    row("5", "2200", 4, "2026-10-22"),
  ];

  it("countRemarkCodes totals each remark code and handles empty input", () => {
    expect(countRemarkCodes([])).toEqual({ total: 0, counts: { 2: 0, 3: 0, 4: 0 } });
    expect(countRemarkCodes([2, 4, 3, 2, 4])).toEqual({ total: 5, counts: { 2: 2, 3: 1, 4: 2 } });
  });

  it("countRecentByArea counts nationwide or within one postcode area", () => {
    expect(countRecentByArea(sample, "")).toEqual({ total: 5, counts: { 2: 2, 3: 1, 4: 2 } });
    expect(countRecentByArea(sample, "2")).toEqual({ total: 3, counts: { 2: 1, 3: 0, 4: 2 } });
    expect(countRecentByArea(sample, "9")).toEqual({ total: 1, counts: { 2: 1, 3: 0, 4: 0 } });
    expect(countRecentByArea(sample, "5")).toEqual({ total: 0, counts: { 2: 0, 3: 0, 4: 0 } });
  });

  it("filterRecent combines postcode area and result code while preserving chronological order", () => {
    expect(filterRecent(sample, "", null).map((r) => r[0])).toEqual(["1", "2", "3", "4", "5"]);
    expect(filterRecent(sample, "", 4).map((r) => r[0])).toEqual(["2", "5"]);
    expect(filterRecent(sample, "", 3).map((r) => r[0])).toEqual(["3"]);
    expect(filterRecent(sample, "2", null).map((r) => r[0])).toEqual(["1", "2", "5"]);
    expect(filterRecent(sample, "2", 4).map((r) => r[0])).toEqual(["2", "5"]);
    expect(filterRecent(sample, "9", 4)).toEqual([]);
  });

  it("counts on the committed data/recent.json add up to the total", () => {
    const units = recent().units;
    const summary = countRemarkCodes(units.map((u) => u.result));
    expect(summary.total).toBe(units.length);
    expect(summary.counts[2] + summary.counts[3] + summary.counts[4]).toBe(units.length);
  });
});

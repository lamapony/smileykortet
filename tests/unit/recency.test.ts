import { describe, expect, it } from "vitest";
import { copenhagenDate, minusDays, recentRemarks } from "@/lib/smiley-core.mjs";
import { loadFixture } from "./fixture";

const unit = (id: string, result: 1 | 2 | 3 | 4 | null, date: string | null, postcode = "2200") => ({
  id, name: `Enhed ${id}`, postcode, inspections: [{ result, date }, { result: 2 as const, date: "2026-11-17" }],
});

describe("recentRemarks", () => {
  const today = "2026-11-18";
  it("keeps result 2-4 within the 30 days up to and including the fetch date", () => {
    const units = [
      unit("today", 2, "2026-11-18"),
      unit("day29", 3, "2026-10-20"),
      unit("day30", 4, "2026-10-19"), // 30 days before: outside (window is the 30 days ending today)
      unit("future", 2, "2026-11-19"),
      unit("clean", 1, "2026-11-10"),
      unit("noresult", null, "2026-11-10"),
    ];
    expect(recentRemarks(units, today, 30).map((u) => u.id)).toEqual(["today", "day29"]);
  });
  it("looks only at the latest inspection, not earlier ones", () => {
    expect(recentRemarks([unit("x", 1, "2026-11-18")], today, 30)).toEqual([]);
  });
  it("sorts by date (newest first), then postcode, then name: a feed, not a ranking", () => {
    const units = [unit("b", 4, "2026-11-01", "8000"), unit("a", 2, "2026-11-01", "2200"), unit("c", 3, "2026-11-10", "9000")];
    expect(recentRemarks(units, today, 30).map((u) => u.id)).toEqual(["c", "a", "b"]);
  });
  it("finds the recent remarks in the real fixture", async () => {
    const { units } = await loadFixture();
    const recent = recentRemarks(units, today, 30);
    expect(recent.length).toBeGreaterThan(0);
    for (const u of recent) expect([2, 3, 4]).toContain(u.inspections[0].result);
  });
});

describe("dates", () => {
  it("minusDays handles month and year boundaries", () => {
    expect(minusDays("2026-03-01", 1)).toBe("2026-02-28");
    expect(minusDays("2026-01-05", 30)).toBe("2025-12-06");
  });
  it("copenhagenDate uses Danish time (23:30 UTC on 31 Dec is 1 Jan in Copenhagen)", () => {
    expect(copenhagenDate(new Date("2025-12-31T23:30:00Z"))).toBe("2026-01-01");
  });
});

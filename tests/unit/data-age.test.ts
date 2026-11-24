import { describe, expect, it } from "vitest";
import { daysSince } from "@/lib/format";

describe("daysSince", () => {
  it("counts Copenhagen calendar days from the fetch date", () => {
    expect(daysSince("2026-11-18", new Date("2026-11-18T22:00:00Z"))).toBe(0);
    expect(daysSince("2026-11-18", new Date("2026-11-23T12:00:00Z"))).toBe(5);
    expect(daysSince("2026-11-18", new Date("2026-11-27T10:00:00Z"))).toBe(9);
  });

  it("uses the Copenhagen date, not UTC, around midnight", () => {
    // 23:30 UTC on 18.11 is already 19.11 in Copenhagen (UTC+1).
    expect(daysSince("2026-11-18", new Date("2026-11-18T23:30:00Z"))).toBe(1);
  });

  it("is not thrown off by the switch to or from summer time", () => {
    expect(daysSince("2026-03-28", new Date("2026-03-30T10:00:00Z"))).toBe(2);
    expect(daysSince("2026-10-24", new Date("2026-10-26T10:00:00Z"))).toBe(2);
  });
});

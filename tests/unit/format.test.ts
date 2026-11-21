import { describe, expect, it } from "vitest";
import { ageText, date, num, pct } from "@/lib/format";

describe("Danish formats", () => {
  it("numbers, shares and dates", () => {
    expect(num(58909)).toBe("58.909");
    expect(pct(97.9)).toBe("97,9 %");
    expect(pct(null)).toBeNull();
    expect(date("2026-11-18")).toBe("18.11.2026");
  });
});

describe("data age (calendar days in Copenhagen)", () => {
  const fetched = "2026-11-18T13:17:15.011Z"; // 14.17 Copenhagen time
  it("same day, next day, later", () => {
    expect(ageText(fetched, new Date("2026-11-18T22:59:00Z"))).toBe("i dag");
    expect(ageText(fetched, new Date("2026-11-18T23:01:00Z"))).toBe("i går"); // 00.01 on 19.11 in Copenhagen
    expect(ageText(fetched, new Date("2026-11-21T09:00:00Z"))).toBe("for 3 dage siden");
    expect(ageText(fetched, new Date("2027-03-01T09:00:00Z"))).toBe("for 103 dage siden");
  });
  it("shows no age when the device clock is before the fetch", () => {
    expect(ageText(fetched, new Date("2026-11-17T09:00:00Z"))).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { filterIndustry, industryCounts } from "@/lib/industry-filter";

const u = (name: string, industry: string) => ({ name, industry });
const list = [u("A", "Dagligvareforretninger"), u("B", "Restauranter"), u("C", "Restauranter"), u("D", "Bagere"), u("E", ""), u("F", "Bagere"), u("G", "Restauranter")];

describe("industry filter", () => {
  it("counts industries present, most units first, ties A-Z, skips a missing industry", () => {
    expect(industryCounts(list)).toEqual([
      ["Restauranter", 3],
      ["Bagere", 2],
      ["Dagligvareforretninger", 1],
    ]);
  });

  it("keeps only the chosen industry, in the original order", () => {
    expect(filterIndustry(list, "Restauranter").map((x) => x.name)).toEqual(["B", "C", "G"]);
  });

  it("an empty choice keeps every unit, including one without industry", () => {
    expect(filterIndustry(list, "")).toBe(list);
  });
});

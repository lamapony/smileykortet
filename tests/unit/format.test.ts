import { describe, expect, it } from "vitest";
import { plural } from "@/lib/format";

describe("plural", () => {
  it("uses the singular for exactly one and Danish thousands separators", () => {
    expect(plural(1, "enhed", "enheder")).toBe("1 enhed");
    expect(plural(0, "enhed", "enheder")).toBe("0 enheder");
    expect(plural(5, "enhed", "enheder")).toBe("5 enheder");
    expect(plural(1234, "fødevarevirksomhed", "fødevarevirksomheder")).toBe("1.234 fødevarevirksomheder");
  });
});

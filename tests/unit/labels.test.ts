import { describe, expect, it } from "vitest";
import { distributionText, isWholesaleOnly, noResultReason, resultText, tone, unitResultText } from "@/lib/labels";
import { CHAIN_MIN_UNITS, NO_RESULT_REASON, NO_RESULT_REASON_WHOLESALE, RECENT_DAYS } from "@/lib/constants";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("result labels (official wording, findsmiley.dk 'Det betyder ikonerne', verified 2026-11-18)", () => {
  it("uses the publisher's exact text per code", () => {
    expect(resultText(1)).toBe("Ingen anmærkninger");
    expect(resultText(2)).toBe("Indskærpelse");
    expect(resultText(3)).toBe("Påbud, forbud eller tvangsbøder");
    expect(resultText(4)).toBe("Bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget");
  });
  it("shows a missing result as not published, never as a result", () => {
    expect(resultText(null)).toBe("Intet kontrolresultat offentliggjort");
    expect(tone(null)).toBe("none");
  });
});

describe("result wording per unit type (retail codes 2 and 3 are not verified)", () => {
  it("wholesale (Engros) units get the numbered wording for every code", () => {
    for (const c of [1, 2, 3, 4] as const) expect(unitResultText(c, "Engros")).toBe(resultText(c));
  });
  it("retail (Detail) units with code 2 or 3 show the published number only", () => {
    expect(unitResultText(2, "Detail")).toBe("Resultatkode 2");
    expect(unitResultText(3, "Detail")).toBe("Resultatkode 3");
  });
  it("retail codes 1 and 4 keep their wording (identical on the three-smiley scale)", () => {
    expect(unitResultText(1, "Detail")).toBe("Ingen anmærkninger");
    expect(unitResultText(4, "Detail")).toBe(resultText(4));
  });
  it("an unknown type is treated like retail, and a missing result stays missing", () => {
    expect(unitResultText(2, "")).toBe("Resultatkode 2");
    expect(unitResultText(null, "Detail")).toBe("Intet kontrolresultat offentliggjort");
  });
});

describe("no-result explanation per unit type (findsmiley.dk 'Det betyder ikonerne', verified 2026-11-30)", () => {
  it("gives retail (Detail) the retail sentence including risk group ultralav", () => {
    expect(noResultReason("Detail")).toBe(NO_RESULT_REASON);
  });
  it("gives wholesale (Engros) the wholesale sentence without risk group ultralav", () => {
    expect(noResultReason("Engros")).toBe(NO_RESULT_REASON_WHOLESALE);
    expect(noResultReason("Engros")).not.toContain("ultralav");
  });
  it("returns null for an unknown unit type rather than guessing", () => {
    expect(noResultReason("")).toBeNull();
    expect(noResultReason("Andet")).toBeNull();
  });
});

describe("distribution labels (aggregates follow the same rule as one unit)", () => {
  it("mixed or retail populations show codes 2 and 3 as numbers only", () => {
    expect(distributionText(1, false)).toBe("Ingen anmærkninger");
    expect(distributionText(2, false)).toBe("Resultatkode 2");
    expect(distributionText(3, false)).toBe("Resultatkode 3");
    expect(distributionText(4, false)).toBe(resultText(4));
  });
  it("wholesale-only populations keep the numbered wording", () => {
    for (const c of [1, 2, 3, 4] as const) expect(distributionText(c, true)).toBe(resultText(c));
  });
  it("a population is wholesale-only only if every unit is Engros and it is not empty", () => {
    expect(isWholesaleOnly([{ type: "Engros" }, { type: "Engros" }])).toBe(true);
    expect(isWholesaleOnly([{ type: "Engros" }, { type: "Detail" }])).toBe(false);
    expect(isWholesaleOnly([{ type: "Engros" }, { type: "" }])).toBe(false);
    expect(isWholesaleOnly([])).toBe(false);
  });
});

describe("constants stay in sync with the data script", () => {
  const script = readFileSync(path.resolve(__dirname, "../../scripts/fetch-smiley.mjs"), "utf8");
  it("chain threshold and recency window", () => {
    expect(script).toContain(`const CHAIN_MIN_UNITS = ${CHAIN_MIN_UNITS};`);
    expect(script).toContain(`const RECENT_DAYS = ${RECENT_DAYS};`);
  });
  it("npm run dev builds public/data first (a fresh checkout has no public/data)", () => {
    const pkg = JSON.parse(readFileSync(path.resolve(__dirname, "../../package.json"), "utf8"));
    expect(pkg.scripts.predev).toBe("npm run data:build");
  });
});

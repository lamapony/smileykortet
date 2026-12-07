import { describe, expect, it } from "vitest";
import { distributionText, isWholesaleOnly, remarkBreakdown, resultText, RETAIL_MIDDLE_TEXT, tone, unitResultText } from "@/lib/labels";
import { CHAIN_MIN_UNITS, RECENT_DAYS } from "@/lib/constants";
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

describe("result wording per unit type (plain-language official smiley meanings)", () => {
  it("wholesale (Engros) units get the numbered wording for every code", () => {
    for (const c of [1, 2, 3, 4] as const) expect(unitResultText(c, "Engros")).toBe(resultText(c));
  });
  it("retail (Detail) units with code 2 or 3 use the official retail middle-smiley wording", () => {
    expect(unitResultText(2, "Detail")).toBe(RETAIL_MIDDLE_TEXT);
    expect(unitResultText(3, "Detail")).toBe(RETAIL_MIDDLE_TEXT);
    expect(RETAIL_MIDDLE_TEXT).toBe("Indskærpelse, påbud, forbud eller tvangsbøder");
  });
  it("retail codes 1 and 4 keep their wording (identical on the three-smiley scale)", () => {
    expect(unitResultText(1, "Detail")).toBe("Ingen anmærkninger");
    expect(unitResultText(4, "Detail")).toBe(resultText(4));
  });
  it("an unknown type is treated like retail, and a missing result stays missing", () => {
    expect(unitResultText(2, "")).toBe(RETAIL_MIDDLE_TEXT);
    expect(unitResultText(null, "Detail")).toBe("Intet kontrolresultat offentliggjort");
  });
});

describe("distribution labels (plain-language smiley meanings for mixed/retail, 1-4 for wholesale-only)", () => {
  it("mixed or retail populations use the official three-smiley meanings, never Resultatkode N", () => {
    expect(distributionText(1, false)).toBe("Ingen anmærkninger");
    expect(distributionText(2, false)).toBe(RETAIL_MIDDLE_TEXT);
    expect(distributionText(3, false)).toBe(RETAIL_MIDDLE_TEXT);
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

describe("remarkBreakdown (plain-language inline summary for chain rows)", () => {
  it("returns empty string when there are no remarks", () => {
    expect(remarkBreakdown({ 1: 10, 2: 0, 3: 0, 4: 0 })).toBe("");
  });
  it("names only the middle smiley when only codes 2 or 3 are present", () => {
    expect(remarkBreakdown({ 1: 10, 2: 3, 3: 1, 4: 0 })).toBe("indskærpelse, påbud, forbud eller tvangsbøder");
  });
  it("names only the severe smiley when only code 4 is present", () => {
    expect(remarkBreakdown({ 1: 10, 2: 0, 3: 0, 4: 2 })).toBe(
      "bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget",
    );
  });
  it("splits counts between middle and severe smileys when both are present", () => {
    expect(remarkBreakdown({ 1: 1000, 2: 32, 3: 1, 4: 3 })).toBe(
      "33 indskærpelse, påbud, forbud eller tvangsbøder; 3 bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget",
    );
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

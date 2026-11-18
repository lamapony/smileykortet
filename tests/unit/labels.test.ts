import { describe, expect, it } from "vitest";
import { resultText, tone } from "@/lib/labels";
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

describe("constants stay in sync with the data script", () => {
  const script = readFileSync(path.resolve(__dirname, "../../scripts/fetch-smiley.mjs"), "utf8");
  it("chain threshold and recency window", () => {
    expect(script).toContain(`const CHAIN_MIN_UNITS = ${CHAIN_MIN_UNITS};`);
    expect(script).toContain(`const RECENT_DAYS = ${RECENT_DAYS};`);
  });
});

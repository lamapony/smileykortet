import { NO_RESULT_REASON, NO_RESULT_REASON_WHOLESALE, NO_RESULT_TEXT, RESULT_TEXT, type ResultCode } from "./constants";

/** Official text for a result code; null (no published result) gets the explicit "not published" wording. */
export function resultText(code: ResultCode | null | undefined): string {
  return code ? RESULT_TEXT[code] : NO_RESULT_TEXT;
}

/**
 * Result wording for one named unit. The numbered wording (RESULT_TEXT) is published for wholesale (Engros) units.
 * For retail and unknown types FVST does not state how codes 2 and 3 map to the three retail smileys, so those two
 * codes are shown as the published number only ("Resultatkode 2"); the official wording is in the report.
 * Codes 1 and 4 have the same wording on both scales.
 */
export function unitResultText(code: ResultCode | null | undefined, type: string): string {
  if (code && !wordingVerified(code, type)) return `Resultatkode ${code}`;
  return resultText(code);
}

/** True when the code's numbered wording is verified for this unit type (see unitResultText). */
export function wordingVerified(code: ResultCode, type: string): boolean {
  return type === "Engros" || code === 1 || code === 4;
}

/**
 * Label for a code in a distribution over many units. The numbered wording is the wholesale list, so it is used only when
 * every counted unit is Engros; any retail or unknown-type unit in the population makes codes 2 and 3 neutral
 * ("Resultatkode 2"), the same rule as for a single unit (unitResultText).
 */
export function distributionText(code: ResultCode, wholesaleOnly: boolean): string {
  return unitResultText(code, wholesaleOnly ? "Engros" : "");
}

/** True when a non-empty population consists of wholesale (Engros) units only. */
export function isWholesaleOnly(units: readonly { type: string }[]): boolean {
  return units.length > 0 && units.every((u) => u.type === "Engros");
}

/**
 * Official explanation for a registered unit with no published result and no inspection date.
 * findsmiley.dk publishes different wording for retail ("Detail") and wholesale ("Engros"): risk group "ultralav"
 * applies to retail only. An unknown unit type gets null rather than guessing.
 */
export function noResultReason(type: string): string | null {
  if (type === "Engros") return NO_RESULT_REASON_WHOLESALE;
  if (type === "Detail") return NO_RESULT_REASON;
  return null;
}

/** Short tone key for styling: r1..r4 or none. Never used without the text. */
export function tone(code: ResultCode | null | undefined): "r1" | "r2" | "r3" | "r4" | "none" {
  return code ? (`r${code}` as const) : "none";
}

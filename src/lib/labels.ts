import { NO_RESULT_TEXT, RESULT_TEXT, RETAIL_SMILEY_TEXT, type ResultCode } from "./constants";
import { num } from "./format";
import type { Counts } from "./types";

/** Official retail middle-smiley wording covering dataset codes 2 and 3 (findsmiley.dk & BEK 1225/2024 bilag 6). */
export const RETAIL_MIDDLE_TEXT = RETAIL_SMILEY_TEXT[1];

/** Official text for a result code; null (no published result) gets the explicit "not published" wording. */
export function resultText(code: ResultCode | null | undefined): string {
  return code ? RESULT_TEXT[code] : NO_RESULT_TEXT;
}

/**
 * Result wording for one named unit. Wholesale (Engros) units use the numbered 1-4 wording (RESULT_TEXT).
 * Retail (Detail) and unknown-type units with code 2 or 3 use the official retail middle-smiley wording
 * ("Indskærpelse, påbud, forbud eller tvangsbøder"), because findsmiley.dk shows three smileys for retail
 * and does not publish a 2-vs-3 split on the retail scale; the exact sanction is always in the official report.
 * Codes 1 and 4 have the same wording on both scales.
 */
export function unitResultText(code: ResultCode | null | undefined, type: string): string {
  if (code && !wordingVerified(code, type)) return RETAIL_MIDDLE_TEXT;
  return resultText(code);
}

/** True when the 1-4 numbered wording is verified for this unit type (Engros, or code 1 / 4 which match both scales). */
export function wordingVerified(code: ResultCode, type: string): boolean {
  return type === "Engros" || code === 1 || code === 4;
}

/**
 * Label for a code in a distribution over many units. Wholesale-only populations use the numbered 1-4 wording;
 * mixed or retail populations use the official three-smiley wording (codes 2 and 3 share RETAIL_MIDDLE_TEXT).
 */
export function distributionText(code: ResultCode, wholesaleOnly: boolean): string {
  return unitResultText(code, wholesaleOnly ? "Engros" : "");
}

/** Plain-language breakdown of remark counts (codes 2+3 vs code 4) using official smiley wording, for inline summaries. */
export function remarkBreakdown(counts: Counts): string {
  const mid = counts[2] + counts[3];
  const severe = counts[4];
  const midText = RETAIL_SMILEY_TEXT[1].toLowerCase();
  const severeText = RETAIL_SMILEY_TEXT[2].toLowerCase();
  if (mid > 0 && severe > 0) return `${num(mid)} ${midText}; ${num(severe)} ${severeText}`;
  if (mid > 0) return midText;
  if (severe > 0) return severeText;
  return "";
}

/** True when a non-empty population consists of wholesale (Engros) units only. */
export function isWholesaleOnly(units: readonly { type: string }[]): boolean {
  return units.length > 0 && units.every((u) => u.type === "Engros");
}

/** Short tone key for styling: r1..r4 or none. Never used without the text. */
export function tone(code: ResultCode | null | undefined): "r1" | "r2" | "r3" | "r4" | "none" {
  return code ? (`r${code}` as const) : "none";
}

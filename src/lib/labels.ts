import { NO_RESULT_TEXT, RESULT_TEXT, type ResultCode } from "./constants";
import { num } from "./format";

/** Official text for a result code; null (no published result) gets the explicit "not published" wording. */
export function resultText(code: ResultCode | null | undefined): string {
  return code ? RESULT_TEXT[code] : NO_RESULT_TEXT;
}

/**
 * Result wording for one named unit. Fødevarestyrelsen confirms (both on findsmiley.dk "Det betyder ikonerne" and on
 * foedevarestyrelsen.dk "Hvilke sanktioner må Fødevarestyrelsen bruge") that codes 1-4 mean the same sanctions on both
 * retail and wholesale inspection reports (retail displays codes 2 and 3 under the same straight-mouth smiley).
 */
export function unitResultText(code: ResultCode | null | undefined, _type?: string): string {
  void _type;
  return resultText(code);
}

/** Plain-language label for a result code in a distribution over many units. */
export function distributionText(code: ResultCode, _wholesaleOnly?: boolean): string {
  void _wholesaleOnly;
  return RESULT_TEXT[code];
}

/** Plain-language summary of remark counts (codes 2, 3 and 4), omitting zero buckets. */
export function remarkBreakdown(counts: { 2: number; 3: number; 4: number }): string {
  const parts: string[] = [];
  if (counts[2]) parts.push(`indskærpelse: ${num(counts[2])}`);
  if (counts[3]) parts.push(`påbud, forbud eller tvangsbøder: ${num(counts[3])}`);
  if (counts[4]) parts.push(`bødeforlæg m.v.: ${num(counts[4])}`);
  return parts.join(", ");
}

/** True when a non-empty population consists of wholesale (Engros) units only. */
export function isWholesaleOnly(units: readonly { type: string }[]): boolean {
  return units.length > 0 && units.every((u) => u.type === "Engros");
}

/** Short tone key for styling: r1..r4 or none. Never used without the text. */
export function tone(code: ResultCode | null | undefined): "r1" | "r2" | "r3" | "r4" | "none" {
  return code ? (`r${code}` as const) : "none";
}

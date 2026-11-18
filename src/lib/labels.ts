import { NO_RESULT_TEXT, RESULT_TEXT, type ResultCode } from "./constants";

/** Official text for a result code; null (no published result) gets the explicit "not published" wording. */
export function resultText(code: ResultCode | null | undefined): string {
  return code ? RESULT_TEXT[code] : NO_RESULT_TEXT;
}

/** Short tone key for styling: r1..r4 or none. Never used without the text. */
export function tone(code: ResultCode | null | undefined): "r1" | "r2" | "r3" | "r4" | "none" {
  return code ? (`r${code}` as const) : "none";
}

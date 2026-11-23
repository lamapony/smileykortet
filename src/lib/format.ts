import { copenhagenDate } from "./smiley-core.mjs";

const nf = new Intl.NumberFormat("da-DK");
const pf = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 1234 -> "1.234" */
export const num = (n: number) => nf.format(n);

/** 97.9 -> "97,9 %"; null -> null (callers show "Ikke beregnet" instead of 0). */
export const pct = (p: number | null) => (p == null ? null : `${pf.format(p)}\u00a0%`);

/** "2026-11-12" -> "12.11.2026". null -> null. */
export function date(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : null;
}

const MONTHS = ["januar", "februar", "marts", "april", "maj", "juni", "juli", "august", "september", "oktober", "november", "december"];
/** "2026-11-12" -> "12. november 2026" */
export function longDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d}. ${MONTHS[m - 1]} ${y}`;
}

/** ISO instant -> "18.11.2026 kl. 14.17" in Copenhagen time. */
export function dateTime(instant: string | Date): string {
  const d = typeof instant === "string" ? new Date(instant) : instant;
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("da-DK", {
      timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.day}.${parts.month}.${parts.year} kl. ${parts.hour}.${parts.minute}`;
}

/** Whole calendar days from `fetchDate` (YYYY-MM-DD, Copenhagen) to the Copenhagen date of `now`. */
export function daysSince(fetchDate: string, now: Date): number {
  const day = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
  return Math.round((day(copenhagenDate(now)) - day(fetchDate)) / 86_400_000);
}

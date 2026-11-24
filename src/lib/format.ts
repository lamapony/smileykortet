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

/**
 * Whole calendar years from `fromIso` to `toIso` (both "YYYY-MM-DD"), and whether `toIso` is exactly on an anniversary.
 * 29 February counts its anniversary only on 29 February. null for a missing or later date.
 */
export function wholeYears(fromIso: string | null | undefined, toIso: string): { years: number; exact: boolean } | null {
  const a = /^(\d{4})-(\d{2})-(\d{2})/.exec(fromIso ?? "");
  const b = /^(\d{4})-(\d{2})-(\d{2})/.exec(toIso);
  if (!a || !b) return null;
  const [fy, fm, fd] = a.slice(1).map(Number);
  const [ty, tm, td] = b.slice(1).map(Number);
  const beforeAnniversary = tm < fm || (tm === fm && td < fd);
  const years = ty - fy - (beforeAnniversary ? 1 : 0);
  if (years < 0) return null;
  return { years, exact: tm === fm && td === fd };
}

/**
 * Age of a result date as of the data's fetch date, shown only from `minYears` whole years: "for over 12 år siden".
 * Counted to the fetch date, so it is a lower bound that stays true however long after the fetch the page is read.
 */
export function ageNote(iso: string | null | undefined, fetchDate: string, minYears: number): string | null {
  const w = wholeYears(iso, fetchDate);
  if (!w || w.years < minYears) return null;
  return w.exact ? `for ${num(w.years)} år siden` : `for over ${num(w.years)} år siden`;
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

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

const WEEKDAYS = ["Søndag", "Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag"];
/** "2026-11-18" -> "Onsdag 18.11.2026" (day headings: the weekday helps scanning, the date keeps the 18.11.2026 format). */
export function dayHeading(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${date(iso)}`;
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
  // No-break space after "kl.": the time never wraps away from it.
  return `${parts.day}.${parts.month}.${parts.year} kl.\u00a0${parts.hour}.${parts.minute}`;
}

/** Calendar date (YYYY-MM-DD) of an instant in Copenhagen time. */
function cphDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/**
 * Age of the data snapshot in calendar days (Copenhagen): "i dag", "i går", "for 3 dage siden". null when `now` is
 * before the fetch (wrong device clock): better no age than a wrong one.
 */
export function ageText(fetchedAt: string, now: Date): string | null {
  const days = Math.round((Date.parse(cphDay(now)) - Date.parse(cphDay(new Date(fetchedAt)))) / 86_400_000);
  if (!Number.isFinite(days) || days < 0) return null;
  if (days === 0) return "i dag";
  if (days === 1) return "i går";
  return `for ${nf.format(days)} dage siden`;
}

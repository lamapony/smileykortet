import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const DATA = path.resolve(__dirname, "../../data");
export const readData = <T,>(f: string): T => JSON.parse(readFileSync(path.join(DATA, f), "utf8")) as T;

export type RawUnit = { postcode: string; id: string; name: string; address: string; r1: number | null; d1: string | null; url: string; type: string };

/** Committed records straight from data/units (not the built client files). */
export function committedUnits(): RawUnit[] {
  const out: RawUnit[] = [];
  const industries = readData<Record<string, { type: string }>>("industries.json");
  for (const f of readdirSync(path.join(DATA, "units")).filter((x) => /^\d{4}\.json$/.test(x))) {
    const shard = readData<{ fields: string[]; rows: (string | number | null)[][] }>(`units/${f}`);
    const at = (k: string) => shard.fields.indexOf(k);
    for (const r of shard.rows)
      out.push({
        postcode: String(r[at("postcode")]), id: String(r[at("id")]), name: String(r[at("name")]), address: String(r[at("address")]),
        r1: r[at("r1")] as number | null, d1: r[at("d1")] as string | null, url: String(r[at("url")]),
        type: industries[String(r[at("industryCode")])]?.type ?? "",
      });
  }
  return out;
}

export const RESULT_TEXT: Record<string, string> = {
  1: "Ingen anmærkninger",
  2: "Indskærpelse",
  3: "Påbud, forbud eller tvangsbøder",
  4: "Bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget",
};
/**
 * Expected text for a unit's result, written out independently of src/lib/labels.ts: the numbered wording is verified
 * for wholesale only, so retail (and unknown type) codes 2 and 3 render as "Resultatkode N".
 */
export function expectedResultText(r: number | null, type: string): string {
  if (r == null) return "Intet kontrolresultat offentliggjort";
  if ((r === 2 || r === 3) && type !== "Engros") return `Resultatkode ${r}`;
  return RESULT_TEXT[r];
}
export const isoToDk = (iso: string) => iso.split("-").reverse().join(".");

/**
 * Expected age note beside the latest date, written out independently of src/lib/format.ts: whole years from the
 * inspection date to the fetch date; shown from 2 years; "over" unless the fetch date is the exact anniversary.
 */
export function expectedAgeNote(d1: string | null, fetchDate: string): string | null {
  if (!d1) return null;
  const from = new Date(`${d1}T00:00:00Z`);
  const to = new Date(`${fetchDate}T00:00:00Z`);
  let years = to.getUTCFullYear() - from.getUTCFullYear();
  const anniversary = new Date(from);
  anniversary.setUTCFullYear(from.getUTCFullYear() + years);
  // setUTCFullYear rolls 29 February into 1 March in a non-leap year, which is the anniversary rule we want.
  if (anniversary > to) years--;
  if (years < 2) return null;
  const exact = from.getUTCMonth() === to.getUTCMonth() && from.getUTCDate() === to.getUTCDate();
  return exact ? `for ${years} år siden` : `for over ${years} år siden`;
}

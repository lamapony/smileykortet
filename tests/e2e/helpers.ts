import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const DATA = path.resolve(__dirname, "../../data");
export const readData = <T,>(f: string): T => JSON.parse(readFileSync(path.join(DATA, f), "utf8")) as T;

export type RawInspection = { r: number | null; d: string | null };
export type RawUnit = {
  postcode: string; id: string; name: string; address: string; r1: number | null; d1: string | null; url: string; type: string;
  /** Inspections 2-4 as committed, empty slots (no result and no date) dropped. */
  earlier: RawInspection[];
};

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
        earlier: [2, 3, 4]
          .map((i) => ({ r: r[at(`r${i}`)] as number | null, d: r[at(`d${i}`)] as string | null }))
          .filter((x) => x.r != null || x.d != null),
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
export const RETAIL_MIDDLE_TEXT = "Indskærpelse, påbud, forbud eller tvangsbøder";
/**
 * Expected text for a unit's result, written out independently of src/lib/labels.ts: wholesale units use the numbered
 * 1-4 wording; retail (and unknown type) codes 2 and 3 use the official retail middle-smiley wording.
 */
export function expectedResultText(r: number | null, type: string): string {
  if (r == null) return "Intet kontrolresultat offentliggjort";
  if ((r === 2 || r === 3) && type !== "Engros") return RETAIL_MIDDLE_TEXT;
  return RESULT_TEXT[r];
}
export const isoToDk = (iso: string) => iso.split("-").reverse().join(".");

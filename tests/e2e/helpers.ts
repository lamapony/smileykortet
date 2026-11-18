import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const DATA = path.resolve(__dirname, "../../data");
export const readData = <T,>(f: string): T => JSON.parse(readFileSync(path.join(DATA, f), "utf8")) as T;

export type RawUnit = { postcode: string; id: string; name: string; address: string; r1: number | null; d1: string | null; url: string };

/** Committed records straight from data/units (not the built client files). */
export function committedUnits(): RawUnit[] {
  const out: RawUnit[] = [];
  for (const f of readdirSync(path.join(DATA, "units")).filter((x) => /^\d{4}\.json$/.test(x))) {
    const shard = readData<{ fields: string[]; rows: (string | number | null)[][] }>(`units/${f}`);
    const at = (k: string) => shard.fields.indexOf(k);
    for (const r of shard.rows)
      out.push({
        postcode: String(r[at("postcode")]), id: String(r[at("id")]), name: String(r[at("name")]), address: String(r[at("address")]),
        r1: r[at("r1")] as number | null, d1: r[at("d1")] as string | null, url: String(r[at("url")]),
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
export const isoToDk = (iso: string) => iso.split("-").reverse().join(".");

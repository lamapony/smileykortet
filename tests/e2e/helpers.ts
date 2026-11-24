import { readFileSync, readdirSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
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
 * The row of a committed unit on its open postcode page. Postcodes with a name filter get the name and address typed in;
 * small postcodes (at most 5 units, no filter) list every unit already.
 */
export async function unitRowOnPostcodePage(page: Page, u: Pick<RawUnit, "id" | "name" | "address" | "postcode">) {
  const units = readData<{ postcode: string; units: number }[]>("postcodes.json").find((p) => p.postcode === u.postcode)?.units ?? 0;
  if (units > 5) {
    const filter = page.getByLabel("Filtrer på navn eller adresse");
    await expect(filter).toBeEnabled();
    await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
  }
  return page.locator(`[data-unit-id="${u.id}"]`).last();
}

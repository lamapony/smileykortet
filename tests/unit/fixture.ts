import path from "node:path";
import { parseXml } from "../../scripts/fetch-smiley.mjs";
import { normaliseRow } from "@/lib/smiley-core.mjs";
import type { Unit } from "@/lib/types";

export const FIXTURE = path.resolve(__dirname, "../fixtures/smiley-sample.xml");

/** Raw rows and normalised units from the committed test fixture (43 real rows from Smileydata.xml). */
export async function loadFixture(): Promise<{ rows: Record<string, string>[]; units: Unit[] }> {
  const { rows } = (await parseXml(FIXTURE)) as { rows: Record<string, string>[] };
  return { rows, units: rows.map((r) => normaliseRow(r) as Unit) };
}

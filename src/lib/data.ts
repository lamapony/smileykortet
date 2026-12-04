// Build-time loaders for static pages (server components only). Reads the committed JSON in data/.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fromRow, leadingNames } from "./smiley-core.mjs";
import { CHAIN_MIN_UNITS } from "./constants";
import type { Chain, ChainName, Manifest, PostcodeEntry, RecentUnit, Unit, Dist } from "./types";

const DATA = path.join(process.cwd(), "data");
const cache = new Map<string, unknown>();
function read<T>(file: string): T {
  if (!cache.has(file)) cache.set(file, JSON.parse(readFileSync(path.join(DATA, file), "utf8")));
  return cache.get(file) as T;
}

type Industries = Record<string, { industry: string; text: string; type: string }>;
type Shard = { fields: string[]; rows: (string | number | null)[][] };

export const manifest = () => read<Manifest>("manifest.json");
export const postcodes = () => read<PostcodeEntry[]>("postcodes.json");
export const chains = () => read<Chain[]>("chains.json");
export const recent = () => read<{ today: string; days: number; units: RecentUnit[] }>("recent.json");
export const canteenSummary = () => read<{ national: Dist; byArea: (Dist & { area: string })[] }>("canteens.json");
const industries = () => read<Industries>("industries.json");

/** A postcode entry as a distribution: `units` is the total (the JSON has no `total` field). */
export function postcodeDist(p: PostcodeEntry): Dist {
  return { total: p.units, rated: p.rated, none: p.none, counts: p.counts };
}

export function postcode(pc: string): PostcodeEntry | undefined {
  return postcodes().find((p) => p.postcode === pc);
}

export function unitsIn(pc: string): Unit[] {
  const file = `units/${pc}.json`;
  if (!existsSync(path.join(DATA, file))) return [];
  const shard = read<Shard>(file);
  return shard.rows.map(([p, ...row]) => fromRow(row, String(p), industries()) as Unit);
}

let all: Unit[] | null = null;
export function allUnits(): Unit[] {
  if (!all) all = [...postcodes().map((p) => p.postcode), "ukendt"].flatMap(unitsIn);
  return all;
}

export function chain(cvr: string): Chain | undefined {
  return chains().find((c) => c.cvr === cvr);
}

export function unitsOfChain(cvr: string): Unit[] {
  return allUnits().filter((u) => u.cvr === cvr);
}

/** Display label for a chain: what its unit names most often start with, e.g. "Burger King" (the dump has no company name). */
export function chainLabel(c: Pick<Chain, "names">): string {
  return c.names.map((n) => n.name).join(", ");
}

let extraByCvr: Map<string, ChainName[]> | null = null;
/**
 * Further leading unit-name groups beyond the top three in `chain.names` that carry at least `CHAIN_MIN_UNITS` (10)
 * units under the same CVR — e.g. Salling (25), Starbucks (16), Carl's Jr. (16) under CVR 35954716 ("Netto, føtex,
 * Bilka"), Coop (26) under CVR 26259495, or Herlev/Bispebjerg/Hvidovre/Gentofte Hospital under CVR 29190623.
 */
export function chainExtraNames(cvr: string): ChainName[] {
  if (!extraByCvr) {
    extraByCvr = new Map();
    const byCvr = new Map<string, string[]>();
    for (const u of allUnits()) {
      if (!u.cvr) continue;
      const list = byCvr.get(u.cvr);
      if (list) list.push(u.name);
      else byCvr.set(u.cvr, [u.name]);
    }
    for (const c of chains()) {
      const names = byCvr.get(c.cvr);
      if (!names) continue;
      const shown = new Set(c.names.map((n) => n.name.toLocaleLowerCase("da")));
      const extra = leadingNames(names, Infinity).filter(
        (n) => n.count >= CHAIN_MIN_UNITS && !shown.has(n.name.toLocaleLowerCase("da")),
      );
      if (extra.length) extraByCvr.set(c.cvr, extra);
    }
  }
  return extraByCvr.get(cvr) ?? [];
}

// Build-time loaders for static pages (server components only). Reads the committed JSON in data/.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fromRow } from "./smiley-core.mjs";
import type { Chain, Manifest, PostcodeEntry, RecentUnit, Unit, Dist } from "./types";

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

/**
 * CVR -> number of units, for the chains (CVR with >= 10 units) that occur in `units`, or for every chain when no units
 * are given. Unit rows use it to link a unit to its chain page; pages pass only the CVRs they show.
 */
export function chainSizes(units?: Pick<Unit, "cvr">[]): Record<string, number> {
  const wanted = units ? new Set(units.map((u) => u.cvr)) : null;
  return Object.fromEntries(chains().filter((c) => !wanted || wanted.has(c.cvr)).map((c) => [c.cvr, c.units]));
}

/** Display label for a chain: most common leading words of its unit names (the dump has no company name). */
export function chainLabel(c: Pick<Chain, "names">): string {
  return c.names.map((n) => n.name).join(", ");
}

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
 * Words that say what a unit is, not whose it is ("Børnehuset", "Kantine", "The"). A label made of them named the wrong
 * party or nobody: "ISS, Nordea, The" headed 164 ISS units, "Kantine, Coor, Rigspolitiet" a Coor CVR (v2 r2 launch check).
 */
const GENERIC_NAME_WORDS = new Set(
  (
    "the de den det og i a enhed kantine kantinen kantinerne køkken køkkenet cafe café pizza pizzeria restaurant hotel kiosk " +
    "bageri grill sushi mad madservice center centret børnehuset børnehaven børnehave vuggestuen vuggestue daginstitutionen " +
    "daginstitution børneinstitution plejecenter plejecentret plejehjemmet plejehjem plejeboliger plejeboligerne områdecenter " +
    "ældrecenter ældrecentret omsorgscenter omsorgscentret omsorgscenteret lokalcenter bofællesskabet bofællesskab boenhed " +
    "bostedet botilbud bo leve klub skole"
  ).split(" "),
);
/** A name heads the label only if it starts at least this share of the CVR's unit names. */
const LABEL_MIN_SHARE = 0.3;

/**
 * The names a chain label is made of (v2 r2): the dataset has no company name, only the first words of unit names. A
 * name is used only when it is distinctive (not a generic word or a number) and the first one covers at least 30 % of
 * the units; further names need 5 % and at least 3 units. Otherwise the CVR number is the label. Pure display rule:
 * the counts in `c.names` are unchanged and shown in "Om overskriften".
 */
export function chainLabelNames(c: Pick<Chain, "names" | "units">): string[] {
  const ok = c.names.filter((n) => !GENERIC_NAME_WORDS.has(n.name.toLocaleLowerCase("da")) && !/^\d+$/.test(n.name));
  if (!ok.length || ok[0].count / c.units < LABEL_MIN_SHARE) return [];
  return [ok[0].name, ...ok.slice(1).filter((n) => n.count >= 3 && n.count / c.units >= 0.05).map((n) => n.name)];
}

/** Display label for a chain: its distinctive leading names, or "CVR 12345678" when no name covers enough units. */
export function chainLabel(c: Pick<Chain, "names" | "units" | "cvr">): string {
  const names = chainLabelNames(c);
  return names.length ? names.join(", ") : `CVR ${c.cvr}`;
}

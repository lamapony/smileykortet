// Browser-side decoding of public/data files. Same row format as the committed data (ROW_FIELDS).
import { fromRow } from "./smiley-core.mjs";
import type { ClientList, ClientShard, Row, Unit } from "./types";

function industryTable(map: Record<string, string>) {
  return Object.fromEntries(Object.entries(map).map(([code, industry]) => [code, { industry, text: "", type: "" }]));
}

export function decodeShard(shard: ClientShard): Unit[] {
  const ind = industryTable(shard.industries);
  return shard.rows.map((row) => fromRow(row, shard.postcode, ind) as Unit);
}

/** Rows that carry their postcode first (chain and canteen files). */
export function decodeList(list: ClientList): Unit[] {
  const ind = industryTable(list.industries);
  return list.rows.map(([pc, ...row]: Row) => fromRow(row, String(pc), ind) as Unit);
}

export async function loadJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

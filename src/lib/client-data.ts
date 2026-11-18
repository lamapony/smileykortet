// Browser-side decoding of public/data files. Same row format as the committed data (ROW_FIELDS).
import { fromRow } from "./smiley-core.mjs";
import type { ClientIndustries, ClientList, ClientShard, Row, Unit } from "./types";

function industryTable(map: ClientIndustries) {
  return Object.fromEntries(Object.entries(map).map(([code, [industry, type]]) => [code, { industry, text: "", type }]));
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

/** Snapshot id of the data this build was made from (set in next.config.ts from data/manifest.json). */
export const DATA_VERSION = process.env.NEXT_PUBLIC_DATA_VERSION ?? "";

/** A public/data path with the snapshot id, e.g. /data/pc/2200.json?v=20261118131728. */
export function dataUrl(path: string, version: string = DATA_VERSION): string {
  return version ? `${path}?v=${encodeURIComponent(version)}` : path;
}

/** Fetches a public/data file of the current snapshot. */
export async function loadJson<T>(path: string): Promise<T> {
  const res = await fetch(dataUrl(path));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

/**
 * Latest-request gate: each call starts a request and returns `isCurrent()`, which stays true only until the next call.
 * Lists use it so a slow response for an earlier source cannot overwrite a newer one.
 */
export function latestGate() {
  let n = 0;
  return () => {
    const id = ++n;
    return () => id === n;
  };
}

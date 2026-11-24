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
/** Fetch date of that snapshot, "YYYY-MM-DD" (manifest.fetchDate, set in next.config.ts). Empty outside a build. */
export const FETCH_DATE = process.env.NEXT_PUBLIC_FETCH_DATE ?? "";

/**
 * The URL of a public/data file in this build's snapshot folder: /data/pc/2200.json -> /data/20261118131728/pc/2200.json.
 * npm run data:build writes only the current snapshot's folder, so a page opened on an older snapshot can never receive
 * newer rows: after a deploy its URLs return 404 (SnapshotGoneError) instead of another snapshot's data.
 */
export function dataUrl(path: string, version: string = DATA_VERSION): string {
  if (!/^\d{14}$/.test(version)) throw new Error(`Invalid data snapshot id "${version}"`);
  if (!path.startsWith("/data/")) throw new Error(`Not a public/data path: ${path}`);
  return `/data/${version}/${path.slice("/data/".length)}`;
}

/** The snapshot this page was built from is no longer deployed. Retrying cannot help; reloading the page does. */
export class SnapshotGoneError extends Error {
  constructor(url: string) {
    super(`Data snapshot no longer available: ${url}`);
    this.name = "SnapshotGoneError";
  }
}

/** Fetches a public/data file of the current snapshot. Throws SnapshotGoneError on 404. */
export async function loadJson<T>(path: string, version: string = DATA_VERSION): Promise<T> {
  const url = dataUrl(path, version);
  const res = await fetch(url);
  if (res.status === 404) throw new SnapshotGoneError(url);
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

import type { ResultCode } from "./constants";

export type Inspection = { result: ResultCode | null; date: string | null };
export type Unit = {
  id: string; name: string; address: string; postcode: string; city: string; cvr: string | null;
  industry: string; industryCode: string; industryText: string; type: string;
  inspections: Inspection[]; url: string; canteen: boolean;
};
export type Counts = { 1: number; 2: number; 3: number; 4: number };
export type Dist = { total: number; rated: number; none: number; counts: Counts };
/** data/postcodes.json row. The count field is `units` (no `total`): convert with `postcodeDist` before charting. */
export type PostcodeEntry = Omit<Dist, "total"> & { postcode: string; city: string; units: number; canteens: number };
export type ChainName = { name: string; count: number };
export type Chain = {
  cvr: string; names: ChainName[]; units: number; rated: number; none: number; counts: Counts;
  share1: number | null; postcodes: number; industries: { industry: string; units: number; rated: number; none: number; counts: Counts }[];
};
export type RecentUnit = { id: string; name: string; address: string; postcode: string; city: string; result: 2 | 3 | 4; date: string; url: string };
export type Manifest = {
  sample: boolean;
  source: { publisher: string; dataset: string; url: string; alternateUrl: string; page: string; lastModified: string; etag: string; bytes: number; httpStatus: number; licence: string; licenceUrl: string; termsCheckedOn: string };
  fetchedAt: string; fetchDate: string; previousRows: number | null;
  rows: { units: number; withResult: number; withoutResult: number; latestCounts: Counts; postcodes: number; shards: number; chains: number; recent: number; canteens: number; advertisingProtected: number };
  fields: string[]; keptFields: string[]; droppedFields: string[];
};
/** Compact client row (see ROW_FIELDS in smiley-core.mjs). */
export type Row = (string | number | null)[];
/** Client industry table: code -> [Smileybranche, Virksomhedstype]. */
export type ClientIndustries = Record<string, [industry: string, type: string]>;
export type ClientShard = { postcode: string; city: string; industries: ClientIndustries; rows: Row[] };
export type ClientList = { industries: ClientIndustries; rows: Row[] };

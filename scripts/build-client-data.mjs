#!/usr/bin/env node
// Turns the committed smiley JSON (data/) into the small files the browser loads, under public/data/<snapshot id>/
// (digits of manifest.fetchedAt). public/data/ is emptied first, so a deploy holds exactly one snapshot: a page still
// open on an older snapshot gets 404 for files it has not loaded yet, never rows from another snapshot (dataUrl()).
//   pc/<postcode>.json   units of one postcode (the home search and postcode pages load one of these)
//   chain/<cvr>.json     units of one chain (CVR with >= 10 units)
//   canteens.json        units flagged as canteens (for the canteen search)
//   postcodes.json       [postcode, city, units] for the postcode picker
//   chains.json          [cvr, label, units] for the chain picker
//   recent.json          latest remarks (result 2-4, last 30 days) for /seneste, with Virksomhedstype per row
//   names/<0..7>.json    every unit name as [[postcode, [names]], ...], split by postcode into NAME_PARTS files. The
//                        home search loads all parts at once to find a place by name, so no request depends on the text.
// Values are copied unchanged. A report URL equal to https://findsmiley.dk/<id> is stored as null and rebuilt by the
// client with the same pattern (tests/unit/client-data.test.ts proves the round trip for every unit).
// Fails if any file is over 300 KB or public/data/ is over 20 MB. Run with: npm run data:build
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fromRow, NAME_PARTS, snapshotId, toRow } from "../src/lib/smiley-core.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const OUT = path.join(ROOT, "public", "data");
export const MAX_FILE = 300 * 1024;
export const MAX_TOTAL = 20 * 1024 * 1024;

const read = async (f) => JSON.parse(await readFile(path.join(DATA, f), "utf8"));

/** All committed units as Unit objects. */
export async function loadUnits() {
  const industries = await read("industries.json");
  const units = [];
  for (const f of (await readdir(path.join(DATA, "units"))).filter((x) => x.endsWith(".json"))) {
    const shard = await read(`units/${f}`);
    for (const [pc, ...row] of shard.rows) units.push(fromRow(row, pc, industries));
  }
  return { units, industries };
}

/** Industry table limited to the codes used in `units`: { code: [Smileybranche, Virksomhedstype] }. */
function industryTable(units, industries) {
  const out = {};
  for (const u of units) out[u.industryCode] = [industries[u.industryCode].industry, industries[u.industryCode].type];
  return out;
}

export function buildFiles(units, industries, chains, postcodes, recent) {
  const files = {};
  const byPc = new Map();
  for (const u of units) {
    if (!/^\d{4}$/.test(u.postcode)) continue;
    byPc.set(u.postcode, [...(byPc.get(u.postcode) ?? []), u]);
  }
  const pcIndex = new Map(postcodes.map((p) => [p.postcode, p]));
  for (const [pc, list] of byPc) {
    files[`pc/${pc}.json`] = {
      postcode: pc,
      city: pcIndex.get(pc)?.city ?? list[0].city,
      industries: industryTable(list, industries),
      rows: list.map((u) => toRow(u, { compactUrl: true })),
    };
  }
  const chainCvrs = new Set(chains.map((c) => c.cvr));
  const byCvr = new Map();
  for (const u of units) if (u.cvr && chainCvrs.has(u.cvr)) byCvr.set(u.cvr, [...(byCvr.get(u.cvr) ?? []), u]);
  for (const [cvr, list] of byCvr) {
    files[`chain/${cvr}.json`] = {
      cvr,
      industries: industryTable(list, industries),
      rows: list.map((u) => [u.postcode, ...toRow(u, { compactUrl: true })]),
    };
  }
  const canteens = units.filter((u) => u.canteen);
  files["canteens.json"] = {
    industries: industryTable(canteens, industries),
    rows: canteens.map((u) => [u.postcode, ...toRow(u, { compactUrl: true })]),
  };
  files["postcodes.json"] = postcodes.map((p) => [p.postcode, p.city, p.units]);
  if (recent) {
    // Virksomhedstype per unit decides the result wording (retail codes 2 and 3 are shown as numbers only).
    const typeById = new Map(units.map((u) => [u.id, u.type]));
    files["recent.json"] = {
      today: recent.today,
      days: recent.days,
      rows: recent.units.map((u) => [u.id, u.name, u.address, u.postcode, u.city, u.result, u.date, u.url === `https://findsmiley.dk/${u.id}` ? null : u.url, typeById.get(u.id) ?? ""]),
    };
  }
  Object.assign(files, nameParts(byPc));
  files["chains.json"] = chains.map((c) => [c.cvr, c.names.map((n) => n.name).join(", "), c.units]);
  return files;
}

/**
 * Unit names by postcode, cut into NAME_PARTS files of about equal size (postcodes in order, never split). Which part
 * holds a name has nothing to do with the name, and the client always fetches every part.
 * @param {Map<string, { name: string }[]>} byPc
 */
export function nameParts(byPc) {
  const entries = [...byPc.keys()].sort().map((pc) => [pc, byPc.get(pc).map((u) => u.name)]);
  const total = entries.reduce((a, e) => a + JSON.stringify(e).length, 0);
  const parts = Array.from({ length: NAME_PARTS }, () => []);
  let size = 0;
  for (const e of entries) {
    const i = Math.min(NAME_PARTS - 1, Math.floor((size * NAME_PARTS) / total));
    parts[i].push(e);
    size += JSON.stringify(e).length;
  }
  return Object.fromEntries(parts.map((p, i) => [`names/${i}.json`, p]));
}

async function main() {
  const { units, industries } = await loadUnits();
  const chains = await read("chains.json");
  const postcodes = await read("postcodes.json");
  const files = buildFiles(units, industries, chains, postcodes, await read("recent.json"));
  const version = snapshotId(await read("manifest.json"));
  const dir = path.join(OUT, version);
  await rm(OUT, { recursive: true, force: true });
  let total = 0;
  let largest = ["", 0];
  for (const [name, body] of Object.entries(files)) {
    const text = JSON.stringify(body);
    const size = Buffer.byteLength(text);
    if (size > MAX_FILE) throw new Error(`public/data/${name} is ${(size / 1024).toFixed(0)} KB (> 300 KB budget)`);
    total += size;
    if (size > largest[1]) largest = [name, size];
    await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await writeFile(path.join(dir, name), text);
  }
  if (total > MAX_TOTAL) throw new Error(`public/data/ is ${(total / 1e6).toFixed(1)} MB (> 20 MB budget)`);
  console.log(
    `public/data/${version}: ${Object.keys(files).length} files, ${(total / 1024 / 1024).toFixed(1)} MB total, ` +
      `largest ${largest[0]} ${(largest[1] / 1024).toFixed(0)} KB (budget 300 KB / 20 MB)`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`FAILED: ${err.message}`);
    process.exit(1);
  });
}

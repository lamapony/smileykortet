#!/usr/bin/env node
// Downloads Fødevarestyrelsen's open smiley dump (Smileydata.xml), parses it with a streaming XML parser and writes
// compact committed JSON to data/. Run with: npm run data
//
// The raw dump goes to data/raw/ (gitignored). Values are stored as published: a missing result or date stays null,
// nothing is estimated. Only fields needed for the lookup purpose are kept (no P-number, no reklamebeskyttelse flag,
// the dump has no phone or email fields).
//
// Options: --offline  re-use data/raw/Smileydata.xml instead of downloading (headers from data/raw/headers.json).

import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sax from "sax";
import {
  chainRollup,
  copenhagenDate,
  distribution,
  latest,
  normaliseRow,
  postcodeArea,
  recentRemarks,
  ROW_FIELDS,
  toRow,
} from "../src/lib/smiley-core.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");
const RAW = path.join(DATA, "raw");
export const SOURCE_URL = "https://pub.fvst.dk/publikationer/Smileydata.xml";

// Must match src/lib/constants.ts (asserted by tests/unit/constants.test.ts).
const CHAIN_MIN_UNITS = 10;
const RECENT_DAYS = 30;

async function download(url, file, attempt = 1) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const headers = {
      status: res.status,
      lastModified: res.headers.get("last-modified"),
      etag: res.headers.get("etag"),
      contentLength: Number(res.headers.get("content-length")) || null,
      contentType: res.headers.get("content-type"),
    };
    await pipeline(Readable.fromWeb(res.body), createWriteStream(file));
    return headers;
  } catch (err) {
    if (attempt >= 4) throw err;
    const wait = 1000 * 2 ** attempt;
    console.warn(`  retry ${attempt} in ${wait} ms (${err.message})`);
    await new Promise((r) => setTimeout(r, wait));
    return download(url, file, attempt + 1);
  }
}

/** Streams the XML and returns the raw rows (tag -> text) plus the set of tags seen. */
export function parseXml(file) {
  return new Promise((resolve, reject) => {
    const parser = sax.createStream(true, { trim: false });
    const rows = [];
    const tags = new Set();
    let row = null;
    let field = null;
    let text = "";
    parser.on("opentag", (node) => {
      if (node.name === "Row") row = {};
      else if (row) {
        field = node.name;
        text = "";
      }
    });
    parser.on("text", (t) => {
      if (field) text += t;
    });
    parser.on("cdata", (t) => {
      if (field) text += t;
    });
    parser.on("closetag", (name) => {
      if (name === "Row") {
        rows.push(row);
        row = null;
      } else if (row && name === field) {
        row[field] = text;
        tags.add(field);
        field = null;
      }
    });
    parser.on("error", reject);
    parser.on("end", () => resolve({ rows, tags }));
    createReadStream(file).pipe(parser);
  });
}

const EXPECTED_TAGS = [
  "ID_nummer", "CVR_nummer", "P_nummer", "Smileybranche", "FVST_branchenummer", "FVST_branche", "Virksomhedstype",
  "Virksomhed", "Adresse", "Postnummer", "By", "Seneste_kontrol_resultat", "Seneste_kontrol_dato", "URL",
  "Reklamebeskyttelse",
];

/** One JSON object per line inside an array: small, and the weekly refresh diff stays readable. */
const jsonLines = (items) => "[\n" + items.map((x) => JSON.stringify(x)).join(",\n") + "\n]\n";
const shardJson = ({ rows, ...head }) =>
  JSON.stringify(head).slice(0, -1) + ',"rows":[\n' + rows.map((r) => JSON.stringify(r)).join(",\n") + "\n]}\n";

async function main() {
  const offline = process.argv.includes("--offline");
  await mkdir(RAW, { recursive: true });
  const xmlFile = path.join(RAW, "Smileydata.xml");
  const fetchedAt = new Date();
  let headers;
  if (offline) {
    headers = JSON.parse(await readFile(path.join(RAW, "headers.json"), "utf8"));
    console.log(`Offline: re-using ${path.relative(ROOT, xmlFile)} (Last-Modified ${headers.lastModified})`);
  } else {
    process.stdout.write(`Downloading ${SOURCE_URL} ... `);
    headers = await download(SOURCE_URL, xmlFile);
    headers.fetchedAt = fetchedAt.toISOString();
    await writeFile(path.join(RAW, "headers.json"), JSON.stringify(headers, null, 2) + "\n");
    console.log(`HTTP ${headers.status}, ${(headers.contentLength / 1e6).toFixed(1)} MB, Last-Modified ${headers.lastModified}`);
  }
  const fetchedIso = offline ? headers.fetchedAt : fetchedAt.toISOString();

  const { rows, tags } = await parseXml(xmlFile);
  const missingTags = EXPECTED_TAGS.filter((t) => !tags.has(t));
  if (missingTags.length) throw new Error(`Dump format changed: missing tags ${missingTags.join(", ")}`);
  const units = rows.map(normaliseRow);
  const ids = new Set(units.map((u) => u.id));
  if (ids.size !== units.length) throw new Error(`Duplicate ID_nummer in dump (${units.length - ids.size})`);
  const advertisingProtected = rows.filter((r) => (r.Reklamebeskyttelse ?? "").trim() === "1").length;
  console.log(`Parsed ${units.length} units, ${tags.size} fields: ${[...tags].join(", ")}`);

  // Sort for stable output: postcode, then id.
  units.sort((a, b) => a.postcode.localeCompare(b.postcode) || Number(a.id) - Number(b.id));

  // data/units/<postcode>.json
  const unitsDir = path.join(DATA, "units");
  await rm(unitsDir, { recursive: true, force: true });
  await mkdir(unitsDir, { recursive: true });
  const byPc = new Map();
  for (const u of units) byPc.set(u.postcode, [...(byPc.get(u.postcode) ?? []), u]);
  const shardName = (pc) => (/^\d{4}$/.test(pc) ? pc : "ukendt");
  const shards = new Map();
  for (const [pc, list] of byPc) shards.set(shardName(pc), [...(shards.get(shardName(pc)) ?? []), ...list]);
  for (const [name, list] of shards) {
    const body = { shard: name, fields: ["postcode", ...ROW_FIELDS], postcodes: [...new Set(list.map((u) => u.postcode))], rows: list.map((u) => [u.postcode, ...toRow(u)]) };
    // The shard "ukendt" collects rows with a postcode that is not 4 digits, so each row carries its postcode first.
    await writeFile(path.join(unitsDir, `${name}.json`), shardJson(body));
  }

  // data/industries.json: FVST_branchenummer -> Smileybranche, FVST_branche, Virksomhedstype (1:1 in the dump).
  const industries = {};
  for (const u of units) {
    const v = { industry: u.industry, text: u.industryText, type: u.type };
    const prev = industries[u.industryCode];
    if (prev && JSON.stringify(prev) !== JSON.stringify(v)) throw new Error(`Industry code ${u.industryCode} maps to two texts`);
    industries[u.industryCode] = v;
  }
  const sortedIndustries = Object.fromEntries(Object.entries(industries).sort((a, b) => a[0].localeCompare(b[0])));
  await writeFile(path.join(DATA, "industries.json"), JSON.stringify(sortedIndustries, null, 1) + "\n");

  // data/postcodes.json: one entry per valid postcode with its distribution (used for the postcode index and pages).
  const postcodes = [...byPc.entries()]
    .filter(([pc]) => /^\d{4}$/.test(pc))
    .map(([pc, list]) => {
      const cities = new Map();
      for (const u of list) cities.set(u.city, (cities.get(u.city) ?? 0) + 1);
      const city = [...cities.entries()].sort((a, b) => b[1] - a[1])[0][0];
      const d = distribution(list);
      return { postcode: pc, city, units: d.total, rated: d.rated, none: d.none, counts: d.counts, canteens: list.filter((u) => u.canteen).length };
    })
    .sort((a, b) => a.postcode.localeCompare(b.postcode));
  await writeFile(path.join(DATA, "postcodes.json"), jsonLines(postcodes));

  // data/chains.json
  const chains = chainRollup(units, CHAIN_MIN_UNITS);
  await writeFile(path.join(DATA, "chains.json"), jsonLines(chains));

  // data/recent.json
  const today = copenhagenDate(new Date(fetchedIso));
  const recent = recentRemarks(units, today, RECENT_DAYS).map((u) => ({
    id: u.id, name: u.name, address: u.address, postcode: u.postcode, city: u.city,
    result: latest(u).result, date: latest(u).date, url: u.url,
  }));
  await writeFile(path.join(DATA, "recent.json"), JSON.stringify({ today, days: RECENT_DAYS, units: recent }, null, 1) + "\n");

  // data/canteens.json: summary nationally and by postcode area (first digit).
  const canteenUnits = units.filter((u) => u.canteen);
  const areas = new Map();
  for (const u of canteenUnits) {
    const a = postcodeArea(u.postcode) ?? "ukendt";
    areas.set(a, [...(areas.get(a) ?? []), u]);
  }
  const canteens = {
    national: distribution(canteenUnits),
    byArea: [...areas.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([area, list]) => ({ area, ...distribution(list) })),
  };
  await writeFile(path.join(DATA, "canteens.json"), JSON.stringify(canteens, null, 1) + "\n");

  // data/manifest.json
  let previousRows = null;
  try {
    previousRows = JSON.parse(await readFile(path.join(DATA, "manifest.json"), "utf8")).rows?.units ?? null;
  } catch {}
  const all = distribution(units);
  const manifest = {
    sample: false,
    source: {
      publisher: "Fødevarestyrelsen",
      dataset: "Smiley-data (Smileydata.xml)",
      url: SOURCE_URL,
      alternateUrl: "https://pub.fvst.dk/publikationer/Smileydata.xlsx",
      lastModified: headers.lastModified,
      etag: headers.etag,
      bytes: headers.contentLength,
      httpStatus: headers.status,
      page: "https://www.findsmiley.dk/om-smiley/statistik-og-data/hent-smileydata",
      licence:
        "Vilkår for videreanvendelse af offentlige data (Digitaliseringsstyrelsen), suppleret med Fødevarestyrelsens betingelser: " +
        "Fødevarestyrelsen angives som kilde; Fødevarestyrelsens logo anvendes ikke; viste smileys skal til enhver tid svare til " +
        "virksomhedens aktuelle smiley; designkravene til smileysymbolerne overholdes. Ingen navngiven licens (fx CC0) er angivet.",
      licenceUrl: "https://digst.dk/data/videreanvendelse-af-offentlige-data/",
      termsCheckedOn: "2026-11-18",
    },
    fetchedAt: fetchedIso,
    fetchDate: today,
    previousRows,
    rows: {
      units: units.length,
      withResult: all.rated,
      withoutResult: all.none,
      latestCounts: all.counts,
      postcodes: postcodes.length,
      shards: shards.size,
      chains: chains.length,
      recent: recent.length,
      canteens: canteenUnits.length,
      advertisingProtected,
    },
    fields: [...tags],
    keptFields: ["ID_nummer", "Virksomhed", "Adresse", "Postnummer", "By", "CVR_nummer", "Smileybranche", "FVST_branchenummer", "FVST_branche", "Virksomhedstype", "4 x kontrol resultat + dato", "URL"],
    droppedFields: ["P_nummer", "Reklamebeskyttelse"],
  };
  await writeFile(path.join(DATA, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  const files = await readdir(unitsDir);
  console.log(
    `Wrote ${files.length} shards, ${postcodes.length} postcodes, ${chains.length} chains (>= ${CHAIN_MIN_UNITS} units), ` +
      `${recent.length} recent remarks (${RECENT_DAYS} days to ${today}), ${canteenUnits.length} canteens.`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`\nFAILED: ${err.message}`);
    process.exit(1);
  });
}

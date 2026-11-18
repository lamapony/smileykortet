#!/usr/bin/env node
// Sanity checks for the committed smiley JSON in data/. Run with: npm run data:check
// Fails (exit 1) on: row count off by more than 20 % from the previous manifest, a result outside the published code
// set, an unparseable or future date, a record without a report URL, or any phone/email-like field or value.
import { readFile, readdir } from "node:fs/promises";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RESULT_CODES } from "../src/lib/smiley-core.mjs";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data");
const read = async (f) => JSON.parse(await readFile(path.join(DATA, f), "utf8"));

const manifest = await read("manifest.json");
const industries = await read("industries.json");
assert.ok(manifest.source?.url?.startsWith("https://"), "manifest: source URL");
assert.ok(Date.parse(manifest.source.lastModified), "manifest: Last-Modified parses");
assert.ok(Date.parse(manifest.fetchedAt), "manifest: fetchedAt parses");
assert.ok(manifest.source.licence, "manifest: licence/terms recorded");

const fetchDay = manifest.fetchDate;
const BANNED_KEY = /phone|telefon|tlf|mail|e-?post|kontakt/i;
const PHONE = /(?:\+45[\s-]?)?\b\d{2}[\s-]\d{2}[\s-]\d{2}[\s-]\d{2}\b|\+45\s?\d{8}\b/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;

let units = 0;
let results = 0;
let dates = 0;
const ids = new Set();
const files = (await readdir(path.join(DATA, "units"))).filter((f) => f.endsWith(".json"));
for (const f of files) {
  const shard = await read(`units/${f}`);
  for (const k of shard.fields) assert.doesNotMatch(k, BANNED_KEY, `${f}: field ${k} looks like contact data`);
  const at = (k) => shard.fields.indexOf(k);
  const iId = at("id");
  const iUrl = at("url");
  const iCode = at("industryCode");
  for (const row of shard.rows) {
    units++;
    assert.equal(row.length, shard.fields.length, `${f}: row width`);
    const id = row[iId];
    assert.match(id, /^\d+$/, `${f}: id`);
    assert.ok(!ids.has(id), `${f}: duplicate id ${id}`);
    ids.add(id);
    assert.match(row[iUrl] ?? "", /^https:\/\/(www\.)?findsmiley\.dk\/\S+$/, `${f} ${id}: report URL`);
    assert.ok(industries[row[iCode]], `${f} ${id}: unknown industry code ${row[iCode]}`);
    for (let p = 1; p <= 4; p++) {
      const r = row[at(`r${p}`)];
      const d = row[at(`d${p}`)];
      if (r != null) {
        assert.ok(RESULT_CODES.includes(r), `${f} ${id}: result ${r} not in the published code set`);
        results++;
      }
      if (d != null) {
        assert.match(d, /^\d{4}-\d{2}-\d{2}$/, `${f} ${id}: date format`);
        assert.ok(!Number.isNaN(Date.parse(d)), `${f} ${id}: date parses`);
        assert.ok(d <= fetchDay, `${f} ${id}: date ${d} is after the fetch date ${fetchDay}`);
        dates++;
      }
    }
    for (const v of row) {
      if (typeof v !== "string" || v.startsWith("https://")) continue;
      assert.doesNotMatch(v, EMAIL, `${f} ${id}: email-like value`);
      assert.doesNotMatch(v, PHONE, `${f} ${id}: phone-like value "${v}"`);
    }
  }
}

assert.equal(units, manifest.rows.units, "unit rows equal manifest.rows.units");
if (manifest.previousRows) {
  const change = Math.abs(units - manifest.previousRows) / manifest.previousRows;
  assert.ok(change <= 0.2, `row count ${units} is ${(change * 100).toFixed(1)} % off the previous ${manifest.previousRows}`);
}

const chains = await read("chains.json");
for (const c of chains) {
  assert.ok(c.units >= 10, `chain ${c.cvr} has fewer than 10 units`);
  assert.equal(c.counts[1] + c.counts[2] + c.counts[3] + c.counts[4], c.rated, `chain ${c.cvr}: counts sum to rated`);
  assert.equal(c.rated + c.none, c.units, `chain ${c.cvr}: rated + none = units`);
}
const recent = await read("recent.json");
for (const u of recent.units) {
  assert.ok([2, 3, 4].includes(u.result), `recent ${u.id}: result`);
  assert.ok(u.date <= recent.today, `recent ${u.id}: date not in the future`);
}
const postcodes = await read("postcodes.json");
let unknownPc = 0;
try {
  unknownPc = (await read("units/ukendt.json")).rows.length;
} catch {}
assert.equal(postcodes.reduce((a, p) => a + p.units, 0) + unknownPc, units, "postcode index + unknown-postcode shard = all units");

console.log(
  `ok ${units} units in ${files.length} shards (manifest ${manifest.rows.units}, previous ${manifest.previousRows ?? "n/a"}), ` +
    `${results} results in {1,2,3,4}, ${dates} dates <= ${fetchDay}, every record has a report URL, no phone/email fields; ` +
    `${chains.length} chains >= 10 units; ${recent.units.length} recent remarks; source Last-Modified ${manifest.source.lastModified}`,
);

#!/usr/bin/env node
// Compares the freshly fetched manifest with the committed one and prints a Markdown summary for the refresh PR.
// Exit code 0 = the dump changed (summary on stdout), 3 = same file (same Last-Modified and ETag).
// Usage: node scripts/data-changes.mjs <old-manifest.json> [<new-manifest.json>] [<old-recent.json> <new-recent.json>]
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const fmt = (n) => new Intl.NumberFormat("da-DK").format(n);
const delta = (a, b) => (b - a === 0 ? "0" : `${b - a > 0 ? "+" : ""}${fmt(b - a)}`);

export function diffManifests(o, n) {
  const same = o.source.lastModified === n.source.lastModified && o.source.etag === n.source.etag;
  const rows = [
    ["Units", o.rows.units, n.rows.units],
    ["With a published result", o.rows.withResult, n.rows.withResult],
    ["Without a result", o.rows.withoutResult, n.rows.withoutResult],
    ["Latest result 1", o.rows.latestCounts[1], n.rows.latestCounts[1]],
    ["Latest result 2", o.rows.latestCounts[2], n.rows.latestCounts[2]],
    ["Latest result 3", o.rows.latestCounts[3], n.rows.latestCounts[3]],
    ["Latest result 4", o.rows.latestCounts[4], n.rows.latestCounts[4]],
    ["Postcodes", o.rows.postcodes, n.rows.postcodes],
    ["Chains (CVR >= 10 units)", o.rows.chains, n.rows.chains],
    ["Recent remarks (30 days)", o.rows.recent, n.rows.recent],
    ["Canteens", o.rows.canteens, n.rows.canteens],
  ];
  return { same, rows, from: o.source.lastModified, to: n.source.lastModified };
}

export function summary(d, recentChange) {
  const lines = [
    `Dump Last-Modified: ${d.from} -> ${d.to}`,
    "",
    "| Figure | Before | After | Change |",
    "|---|---:|---:|---:|",
    ...d.rows.map(([k, a, b]) => `| ${k} | ${fmt(a)} | ${fmt(b)} | ${delta(a, b)} |`),
  ];
  if (recentChange) lines.push("", `Recent-remarks feed: ${recentChange.added} units added, ${recentChange.removed} dropped out of the window.`);
  return lines.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [oldPath, newPath = "data/manifest.json", oldRecent, newRecent] = process.argv.slice(2);
  const o = JSON.parse(await readFile(oldPath, "utf8"));
  const n = JSON.parse(await readFile(newPath, "utf8"));
  const d = diffManifests(o, n);
  if (d.same) {
    console.error("The dump has the same Last-Modified and ETag as the committed data.");
    process.exit(3);
  }
  let recentChange = null;
  if (oldRecent && newRecent) {
    const a = new Set(JSON.parse(await readFile(oldRecent, "utf8")).units.map((u) => u.id));
    const b = new Set(JSON.parse(await readFile(newRecent, "utf8")).units.map((u) => u.id));
    recentChange = { added: [...b].filter((x) => !a.has(x)).length, removed: [...a].filter((x) => !b.has(x)).length };
  }
  console.log(summary(d, recentChange));
}

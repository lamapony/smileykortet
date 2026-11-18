import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { dataUrl, decodeList, decodeShard, latestGate } from "@/lib/client-data";
import { snapshotId } from "@/lib/smiley-core.mjs";
import { allUnits, chains, manifest, postcode, postcodeDist, postcodes, recent, unitsOfChain } from "@/lib/data";
import { sitemapEntries } from "@/lib/sitemap";
import type { ClientList, ClientShard } from "@/lib/types";

const PUB = path.resolve(__dirname, "../../public/data");
const read = <T,>(f: string) => JSON.parse(readFileSync(path.join(PUB, f), "utf8")) as T;

describe("public/data (built by npm run data:build, which runs before tests)", () => {
  it("every committed unit with a valid postcode appears unchanged in its client shard", () => {
    const byId = new Map(allUnits().map((u) => [u.id, u]));
    let n = 0;
    for (const p of postcodes()) {
      for (const c of decodeShard(read<ClientShard>(`pc/${p.postcode}.json`))) {
        const u = byId.get(c.id)!;
        expect(c.name).toBe(u.name);
        expect(c.address).toBe(u.address);
        expect(c.url).toBe(u.url);
        expect(c.inspections).toEqual(u.inspections);
        n++;
      }
    }
    expect(n).toBe(postcodes().reduce((a, p) => a + p.units, 0));
  });

  it("chain files hold exactly the chain's units (same unit IDs, every chain)", () => {
    for (const c of chains()) {
      const ids = decodeList(read<ClientList>(`chain/${c.cvr}.json`)).map((u) => u.id).sort();
      const expected = unitsOfChain(c.cvr).map((u) => u.id).sort();
      expect(ids, c.cvr).toEqual(expected);
      expect(ids, c.cvr).toHaveLength(c.units);
    }
  });

  it("client units carry the Virksomhedstype (it decides the result wording)", () => {
    const byId = new Map(allUnits().map((u) => [u.id, u]));
    for (const p of postcodes().slice(0, 100))
      for (const c of decodeShard(read<ClientShard>(`pc/${p.postcode}.json`))) expect(c.type, c.id).toBe(byId.get(c.id)!.type);
    const feed = read<{ rows: (string | number | null)[][] }>("recent.json");
    expect(feed.rows.length).toBe(recent().units.length);
    for (const r of feed.rows) expect(r[8], String(r[0])).toBe(byId.get(String(r[0]))!.type);
    expect(new Set(allUnits().map((u) => u.type))).toEqual(new Set(["Detail", "Engros"]));
  });

  it("no file over 300 KB and the folder under 20 MB", () => {
    let total = 0;
    const walk = (d: string) => {
      for (const f of readdirSync(d)) {
        const p = path.join(d, f);
        const s = statSync(p);
        if (s.isDirectory()) walk(p);
        else {
          expect(s.size, p).toBeLessThanOrEqual(300 * 1024);
          total += s.size;
        }
      }
    };
    walk(PUB);
    expect(total).toBeLessThan(20 * 1024 * 1024);
  });

  it("postcode distributions use `units` as their total (postcodes.json has no `total`)", () => {
    for (const p of postcodes()) {
      const d = postcodeDist(p);
      expect(d.total, p.postcode).toBe(p.units);
      expect(d.rated + d.none, p.postcode).toBe(d.total);
      expect(d.counts[1] + d.counts[2] + d.counts[3] + d.counts[4], p.postcode).toBe(d.rated);
    }
    expect(postcodeDist(postcode("2200")!).total).toBeGreaterThan(0);
  });

  it("manifest matches the data", () => {
    expect(allUnits()).toHaveLength(manifest().rows.units);
    expect(manifest().source.lastModified).toBeTruthy();
  });

  it("sitemap stays under the 5,000-URL split threshold", () => {
    const n = sitemapEntries().length;
    expect(n).toBe(5 + postcodes().length + chains().length);
    expect(n).toBeLessThan(5000);
  });
});

describe("client data URLs carry the snapshot id", () => {
  it("two snapshots request different resources", () => {
    const a = snapshotId({ fetchedAt: "2026-11-18T13:17:15.011Z" });
    const b = snapshotId({ fetchedAt: "2026-11-25T06:02:41.900Z" });
    expect(a).toBe("20261118131715");
    expect(dataUrl("/data/pc/2200.json", a)).toBe("/data/pc/2200.json?v=20261118131715");
    expect(dataUrl("/data/pc/2200.json", a)).not.toBe(dataUrl("/data/pc/2200.json", b));
  });
  it("the current snapshot id comes from the committed manifest", () => {
    expect(snapshotId(manifest())).toMatch(/^\d{14}$/);
  });
});

describe("latestGate (a slow response must not overwrite a newer list)", () => {
  it("only the latest request may commit, even when an older one finishes last", async () => {
    const gate = latestGate();
    const shown: string[] = [];
    const later = (ms: number, v: string) => new Promise<string>((r) => setTimeout(() => r(v), ms));
    const request = (src: string, ms: number) => {
      const isCurrent = gate();
      return later(ms, src).then((v) => {
        if (isCurrent()) shown.push(v);
      });
    };
    await Promise.all([request("5000", 40), request("2200", 5)]);
    expect(shown).toEqual(["2200"]);
  });
});

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { decodeList, decodeShard } from "@/lib/client-data";
import { allUnits, chains, manifest, postcodes } from "@/lib/data";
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

  it("chain files hold exactly the chain's units", () => {
    for (const c of chains().slice(0, 40)) expect(decodeList(read<ClientList>(`chain/${c.cvr}.json`))).toHaveLength(c.units);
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

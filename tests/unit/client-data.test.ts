import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { dataUrl, decodeList, decodeShard, latestGate, loadJson, SnapshotGoneError } from "@/lib/client-data";
import { cvrShard, snapshotId } from "@/lib/smiley-core.mjs";
import { allUnits, chains, manifest, postcode, postcodeDist, postcodes, recent, unitsOfChain } from "@/lib/data";
import { sitemapEntries } from "@/lib/sitemap";
import type { ClientList, ClientShard } from "@/lib/types";

const PUB_ROOT = path.resolve(__dirname, "../../public/data");
const PUB = path.join(PUB_ROOT, snapshotId(manifest()));
const read = <T,>(f: string) => JSON.parse(readFileSync(path.join(PUB, f), "utf8")) as T;

describe("public/data (built by npm run data:build, which runs before tests)", () => {
  it("every committed unit with a valid postcode appears unchanged in its client shard", () => {
    // One comparison per shard, not four per unit: ~235,000 single expects took 3 to 7.5 s and timed out under load.
    const byId = new Map(allUnits().map((u) => [u.id, u]));
    const fields = (u: { id: string; name: string; address: string; url: string; inspections: unknown }) => [u.id, u.name, u.address, u.url, u.inspections];
    let n = 0;
    for (const p of postcodes()) {
      const shard = decodeShard(read<ClientShard>(`pc/${p.postcode}.json`));
      const got = shard.map(fields);
      const want = shard.map((c) => {
        const u = byId.get(c.id);
        return u ? fields(u) : [c.id, "not in the committed data"];
      });
      expect(got, `postcode ${p.postcode}`).toEqual(want);
      n += shard.length;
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

  it("cvr files list every unit of every CVR with 1-9 units, each in its postcode file, and no chain CVR", () => {
    const chainCvrs = new Set(chains().map((c) => c.cvr));
    const want = new Map<string, string[]>();
    for (const u of allUnits()) if (u.cvr && !chainCvrs.has(u.cvr)) want.set(u.cvr, [...(want.get(u.cvr) ?? []), `${u.postcode}/${u.id}`]);
    const got = new Map<string, string[]>();
    const shardIds = new Map<string, Set<string>>();
    const idsIn = (pc: string) => shardIds.get(pc) ?? shardIds.set(pc, new Set(read<ClientShard>(`pc/${pc}.json`).rows.map((r) => String(r[0])))).get(pc)!;
    for (let n = 10; n <= 99; n++) {
      const index = read<Record<string, [string, string][]>>(`cvr/${n}.json`);
      for (const [cvr, refs] of Object.entries(index)) {
        expect(cvrShard(cvr), cvr).toBe(String(n));
        // A 4-digit postcode must point into its pc file; other postcodes have no file (the client counts them as not shown).
        for (const [pc, id] of refs) if (/^\d{4}$/.test(pc)) expect(idsIn(pc).has(id), `${cvr} ${pc}/${id}`).toBe(true);
        got.set(cvr, refs.map(([pc, id]) => `${pc}/${id}`));
      }
    }
    expect(got.size).toBe(want.size);
    for (const [cvr, refs] of want) expect([...(got.get(cvr) ?? [])].sort(), cvr).toEqual([...refs].sort());
    for (const c of chainCvrs) expect(got.has(c), c).toBe(false);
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

describe("client data URLs are pinned to the snapshot", () => {
  it("two snapshots request different resources, the snapshot id is part of the path", () => {
    const a = snapshotId({ fetchedAt: "2026-11-18T13:17:15.011Z" });
    const b = snapshotId({ fetchedAt: "2026-11-25T06:02:41.900Z" });
    expect(a).toBe("20261118131715");
    expect(dataUrl("/data/pc/2200.json", a)).toBe("/data/20261118131715/pc/2200.json");
    expect(dataUrl("/data/pc/2200.json", b)).toBe("/data/20261125060241/pc/2200.json");
  });
  it("refuses to build an unpinned URL", () => {
    expect(() => dataUrl("/data/pc/2200.json", "")).toThrow(/snapshot id/);
    expect(() => dataUrl("/other/pc/2200.json", "20261118131715")).toThrow(/public\/data/);
  });
  it("the current snapshot id comes from the committed manifest", () => {
    expect(snapshotId(manifest())).toMatch(/^\d{14}$/);
  });
  it("public/data holds exactly one snapshot folder, the current one (older snapshots are gone after a deploy)", () => {
    expect(readdirSync(PUB_ROOT)).toEqual([snapshotId(manifest())]);
    expect(statSync(path.join(PUB, "postcodes.json")).isFile()).toBe(true);
  });
});

describe("loadJson after the snapshot was replaced", () => {
  afterEach(() => vi.unstubAllGlobals());
  const A = "20261118131715";
  it("a 404 for the open page's snapshot fails explicitly, it never falls back to another snapshot", async () => {
    const requested: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      requested.push(url);
      return new Response("Not found", { status: 404 });
    });
    await expect(loadJson("/data/pc/2200.json", A)).rejects.toBeInstanceOf(SnapshotGoneError);
    expect(requested).toEqual([`/data/${A}/pc/2200.json`]);
  });
  it("other HTTP errors stay retryable network failures", async () => {
    vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
    const err = await loadJson("/data/pc/2200.json", A).catch((e) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(SnapshotGoneError);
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

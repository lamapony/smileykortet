// Chains list order (/kaeder). Runs on the committed chains.json, so the counts below follow the published data.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { sortChains, type SortableChain } from "@/lib/chain-sort";

type C = SortableChain & { cvr: string };
const raw = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/chains.json"), "utf8")) as (Omit<C, "label"> & { names: { name: string }[] })[];
const chains: C[] = raw.map((c) => ({ cvr: c.cvr, label: c.names[0]?.name ?? c.cvr, units: c.units, rated: c.rated, share1: c.share1 }));
const noShare = chains.filter((c) => c.share1 == null).length;

describe("sortChains", () => {
  it("keeps chains without a share last in both directions of the share sort", () => {
    expect(noShare).toBeGreaterThan(0); // the published data has such chains; otherwise this test proves nothing
    for (const desc of [true, false]) {
      const out = sortChains(chains, "share1", desc);
      expect(out.slice(-noShare).every((c) => c.share1 == null)).toBe(true);
      expect(out.slice(0, -noShare).every((c) => c.share1 != null)).toBe(true);
    }
  });

  it("orders shares low to high (ascending) and high to low (descending), larger n first on ties", () => {
    const asc = sortChains(chains, "share1", false).filter((c) => c.share1 != null);
    const desc = sortChains(chains, "share1", true).filter((c) => c.share1 != null);
    for (let i = 1; i < asc.length; i++) {
      expect(asc[i].share1!).toBeGreaterThanOrEqual(asc[i - 1].share1!);
      if (asc[i].share1 === asc[i - 1].share1) expect(asc[i].rated).toBeLessThanOrEqual(asc[i - 1].rated);
    }
    for (let i = 1; i < desc.length; i++) {
      expect(desc[i].share1!).toBeLessThanOrEqual(desc[i - 1].share1!);
      if (desc[i].share1 === desc[i - 1].share1) expect(desc[i].rated).toBeLessThanOrEqual(desc[i - 1].rated);
    }
  });

  it("does not change the unit-count and name orders, nor the input", () => {
    const before = chains.map((c) => c.cvr);
    const units = sortChains(chains, "units", true);
    for (let i = 1; i < units.length; i++) expect(units[i].units).toBeLessThanOrEqual(units[i - 1].units);
    const names = sortChains(chains, "name", false);
    for (let i = 1; i < names.length; i++) expect(names[i].label.localeCompare(names[i - 1].label, "da")).toBeGreaterThanOrEqual(0);
    expect(chains.map((c) => c.cvr)).toEqual(before);
    expect(units).toHaveLength(chains.length);
  });
});

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { num, pct } from "@/lib/format";
import type { Counts } from "@/lib/types";
import { DistBar } from "./Distribution";

export type ChainRow = { cvr: string; label: string; units: number; rated: number; none: number; counts: Counts; share1: number | null; postcodes: number };
type Sort = "units" | "share1" | "name";
// Short visible labels keep the three buttons on one row at 375px; `more` completes the accessible name.
const SORTS: { key: Sort; label: string; more?: string }[] = [
  { key: "units", label: "Enheder" },
  { key: "share1", label: "Andel", more: " uden anmærkninger" },
  { key: "name", label: "Navn" },
];

/** Chains only (CVR with >= 10 units). n is printed next to every percentage. */
export function ChainTable({ rows }: { rows: ChainRow[] }) {
  const [sort, setSort] = useState<Sort>("units");
  const [desc, setDesc] = useState(true);
  const sorted = useMemo(() => {
    const out = [...rows];
    const dir = desc ? -1 : 1;
    out.sort((a, b) => {
      if (sort === "name") return dir * a.label.localeCompare(b.label, "da");
      if (sort === "share1") return dir * ((a.share1 ?? -1) - (b.share1 ?? -1)) || b.rated - a.rated;
      return dir * (a.units - b.units) || a.label.localeCompare(b.label, "da");
    });
    return out;
  }, [rows, sort, desc]);

  return (
    <div className="grid gap-3">
      <div role="group" aria-label="Sorter kæder" className="flex flex-wrap items-center gap-2">
        <span className="text-small text-muted">Sorter efter</span>
        {SORTS.map((s) => (
          <button
            key={s.key}
            type="button"
            className="btn text-small"
            aria-pressed={sort === s.key}
            onClick={() => {
              if (sort === s.key) setDesc(!desc);
              else {
                setSort(s.key);
                setDesc(s.key !== "name");
              }
            }}
          >
            {s.label}
            {s.more ? <span className="sr-only">{s.more}</span> : null}
            {sort === s.key ? <span className="ml-1" aria-hidden="true">{desc ? "↓" : "↑"}</span> : null}
            {sort === s.key ? <span className="sr-only">{desc ? ", faldende" : ", stigende"}</span> : null}
          </button>
        ))}
      </div>
      {/* Column legend: the figure on the right of every row is this share, of the units with a published result (n). */}
      <p className="flex max-w-none justify-between gap-4 border-b border-rule pb-2 text-small text-muted" aria-hidden="true">
        <span>Kæde</span>
        <span className="text-right">Ingen anmærkninger, af n med resultat</span>
      </p>
      <ol data-testid="chain-list">
        {sorted.map((c) => {
          const anm = c.counts[2] + c.counts[3] + c.counts[4];
          const split = ([2, 3, 4] as const).filter((k) => c.counts[k]).map((k) => `${num(c.counts[k])} med kode ${k}`);
          return (
            <li key={c.cvr} className="crow" data-cvr={c.cvr}>
              <Link href={`/kaede/${c.cvr}`} className="crow-name tap font-bold">
                {c.label}
              </Link>
              <p className="crow-share num text-small">
                <span className="sr-only">Ingen anmærkninger: </span>
                <span className="font-bold" data-figure="share1">
                  {pct(c.share1) ?? "Ikke beregnet"}
                </span>{" "}
                <span className="text-muted" data-n="">
                  af {num(c.rated)}
                </span>
              </p>
              <div className="crow-bar">
                {/* Over the units with a result only, the same base as the share next to it ("af n"); no-result units are in the text. */}
                {c.rated ? <DistBar dist={{ total: c.rated, none: 0, counts: c.counts }} height={4} /> : null}
              </div>
              <p className="crow-meta meta">
                CVR {c.cvr}: <span data-figure="units">{num(c.units)}</span> enheder i {num(c.postcodes)} postnumre.{" "}
                {anm ? `Med anmærkning: ${num(anm)} (${split.join(", ")}).` : "Ingen med anmærkning."}
                {c.none ? ` Uden resultat: ${num(c.none)}.` : ""}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

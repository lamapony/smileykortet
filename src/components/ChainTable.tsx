"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import { num, pct } from "@/lib/format";
import type { Counts } from "@/lib/types";
import { DistBar } from "./Distribution";
import { matches } from "@/lib/search";
import { PAGE_SIZE } from "@/lib/constants";

export type ChainRow = { cvr: string; label: string; units: number; rated: number; none: number; counts: Counts; share1: number | null; postcodes: number };
type Sort = "units" | "share1" | "name";
// Short visible labels keep the three buttons on one row at 375px; `more` completes the accessible name. The direction is
// spelled out in the status line ("flest enheder først"), not as an arrow glyph (round 3).
const SORTS: { key: Sort; label: string; more?: string }[] = [
  { key: "units", label: "Enheder" },
  { key: "share1", label: "Andel", more: " uden anmærkninger" },
  { key: "name", label: "Navn" },
];

const SORT_TEXT: Record<Sort, [string, string]> = {
  units: ["flest enheder først", "færrest enheder først"],
  share1: ["højeste andel uden anmærkninger først", "laveste andel uden anmærkninger først"],
  name: ["navn Å-A", "navn A-Å"],
};

/**
 * Chains only (CVR with >= 10 units). n is printed next to every percentage. Round 3: a name/CVR filter and 25 rows at a
 * time, like every other list. The static HTML (no JavaScript) still lists all chains; paging starts after hydration and
 * only hides rows below the first screen, so nothing visible moves.
 */
export function ChainTable({ rows }: { rows: ChainRow[] }) {
  const [sort, setSort] = useState<Sort>("units");
  const [desc, setDesc] = useState(true);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(Infinity);
  useEffect(() => setShown(PAGE_SIZE), []);
  const inputId = useId();
  const hintId = useId();
  const statusId = useId();
  const sorted = useMemo(() => {
    const out = [...rows];
    const dir = desc ? -1 : 1;
    out.sort((a, b) => {
      if (sort === "name") return dir * a.label.localeCompare(b.label, "da");
      // Chains without a share ("Ikke beregnet") go last in both directions, so "lowest first" starts with a real share.
      if (sort === "share1") {
        if (a.share1 == null || b.share1 == null) return (a.share1 == null ? 1 : 0) - (b.share1 == null ? 1 : 0) || b.rated - a.rated;
        return dir * (a.share1 - b.share1) || b.rated - a.rated;
      }
      return dir * (a.units - b.units) || a.label.localeCompare(b.label, "da");
    });
    return out;
  }, [rows, sort, desc]);
  const matched = useMemo(() => sorted.filter((c) => matches({ name: c.label, address: c.cvr }, query)), [sorted, query]);
  const count = matched.length;
  const paged = Number.isFinite(shown);

  return (
    <div className="grid gap-3">
      <div className="grid gap-1">
        <label htmlFor={inputId} className="text-body font-bold">
          Filtrer på navn eller CVR-nummer
        </label>
        <p id={hintId} className="text-small text-muted">
          Fx netto, kommune eller de første cifre i CVR-nummeret
        </p>
        <input
          id={inputId}
          className="field min-h-[44px] text-body"
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(PAGE_SIZE);
          }}
          aria-describedby={`${hintId} ${statusId}`}
        />
      </div>
      <div role="group" aria-label="Sorter kæder" className="flex flex-wrap items-center gap-2">
        <span className="text-small text-muted">Sorter efter</span>
        <span className="seg">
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
                if (paged) setShown(PAGE_SIZE);
              }}
            >
              {s.label}
              {s.more ? <span className="sr-only">{s.more}</span> : null}
              {sort === s.key ? <span className="sr-only">{desc ? ", faldende" : ", stigende"}</span> : null}
            </button>
          ))}
        </span>
      </div>
      <p id={statusId} className="text-small text-muted" role="status" aria-live="polite" data-testid="chain-status">
        {count
          ? `Viser ${num(Math.min(shown, count))} af ${num(count)} kæder${query ? " der matcher" : ""}, ${SORT_TEXT[sort][desc ? 0 : 1]}.`
          : ""}
      </p>
      {count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="chain-empty">
          Ingen kæder matcher &ldquo;{query}&rdquo;. Prøv en del af navnet, fx &ldquo;netto&rdquo;, eller et CVR-nummer. Kæder er CVR-numre
          med mindst 10 enheder; en enkelt virksomhed finder du på dens postnummer.
        </p>
      )}
      {/* Column legend: the figure on the right of every row is this share, of the units with a published result (n). */}
      <p className="flex max-w-none justify-between gap-4 border-b border-rule pb-2 text-small text-muted" aria-hidden="true">
        <span>Kæde</span>
        <span className="text-right">Ingen anmærkninger, af n med resultat</span>
      </p>
      <ol data-testid="chain-list">
        {matched.map((c, i) => {
          const anm = c.counts[2] + c.counts[3] + c.counts[4];
          const split = ([2, 3, 4] as const).filter((k) => c.counts[k]).map((k) => `${num(c.counts[k])} med kode ${k}`);
          return (
            <li key={c.cvr} className="crow" data-cvr={c.cvr} hidden={i >= shown}>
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
      {count > shown && (
        <button type="button" className="btn justify-self-start" onClick={() => setShown((n) => n + PAGE_SIZE)}>
          Vis {num(Math.min(PAGE_SIZE, count - shown))} flere
          <span className="ml-1 font-normal">
            ({num(shown + 1)}&ndash;{num(Math.min(shown + PAGE_SIZE, count))} af {num(count)})
          </span>
        </button>
      )}
    </div>
  );
}

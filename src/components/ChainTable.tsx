"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { num, pct } from "@/lib/format";
import { filterChains } from "@/lib/chain-filter";
import { findNameGroup, type NameGroups } from "@/lib/name-groups";
import { NameGroupNote } from "./NameGroupNote";
import type { Counts } from "@/lib/types";

export type ChainRow = { cvr: string; label: string; units: number; rated: number; none: number; counts: Counts; share1: number | null; postcodes: number };
type Sort = "units" | "share1" | "name";
const SORTS: { key: Sort; label: string }[] = [
  { key: "units", label: "Flest enheder" },
  { key: "share1", label: "Andel uden anmærkninger" },
  { key: "name", label: "Navn" },
];

/** Chains only (CVR with >= 10 units). n is printed next to every percentage. A name or CVR filter narrows the list. */
export function ChainTable({ rows, minUnits, nameGroups }: { rows: ChainRow[]; minUnits: number; nameGroups: NameGroups }) {
  const [sort, setSort] = useState<Sort>("units");
  const [desc, setDesc] = useState(true);
  const [q, setQ] = useState("");
  const shown = useMemo(() => filterChains(rows, q), [rows, q]);
  const sorted = useMemo(() => {
    const out = [...shown];
    const dir = desc ? -1 : 1;
    out.sort((a, b) => {
      if (sort === "name") return dir * a.label.localeCompare(b.label, "da");
      if (sort === "share1") return dir * ((a.share1 ?? -1) - (b.share1 ?? -1)) || b.rated - a.rated;
      return dir * (a.units - b.units) || a.label.localeCompare(b.label, "da");
    });
    return out;
  }, [shown, sort, desc]);
  const filtering = q.trim() !== "";
  // Units outside the chains with the typed name (REMA 1000 is 443 CVR numbers): shown after the list, so it never moves it.
  const group = useMemo(() => findNameGroup(nameGroups, q), [nameGroups, q]);

  return (
    <div className="grid gap-3">
      <form
        role="search"
        aria-label="Find en kæde"
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          // Enter closes the phone keyboard so the matches below are visible.
          (e.currentTarget.elements.namedItem("kq") as HTMLInputElement | null)?.blur();
        }}
      >
        <label htmlFor="kq" className="text-lead font-bold">
          Find en kæde
        </label>
        <input
          id="kq"
          name="kq"
          type="search"
          className="field"
          placeholder="Navn eller CVR-nummer"
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        {/* Always rendered, so typing never moves the list. */}
        <p className="text-small text-muted" aria-live="polite" data-testid="chain-count">
          {filtering ? `${num(shown.length)} af ${num(rows.length)} kæder` : `${num(rows.length)} kæder`}
        </p>
      </form>
      <div role="group" aria-label="Sorter kæder" className="flex flex-wrap items-center gap-2">
        <span className="text-small text-muted">Sorter:</span>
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
            {sort === s.key ? <span className="ml-1" aria-hidden="true">{desc ? "↓" : "↑"}</span> : null}
            {sort === s.key ? <span className="sr-only">{desc ? ", faldende" : ", stigende"}</span> : null}
          </button>
        ))}
      </div>
      {filtering && shown.length === 0 ? (
        <p className="border-t border-rule pt-3 text-body" data-testid="chain-none">
          Ingen af de {num(rows.length)} kæder har et navn eller CVR-nummer med &ldquo;{q.trim()}&rdquo;. Her er kun CVR-numre med mindst{" "}
          {minUnits} enheder.
          {/* With a name group below, its own link says the same. */}
          {group ? null : (
            <>
              {" "}
              En enkelt virksomhed finder du via <Link href="/">postnummer eller by på forsiden</Link>.
            </>
          )}
        </p>
      ) : null}
      <ol className="border-t border-rule empty:hidden" data-testid="chain-list">
        {sorted.map((c) => {
          const anm = c.counts[2] + c.counts[3] + c.counts[4];
          return (
            <li key={c.cvr} className="crow" data-cvr={c.cvr}>
              {/* No prefetch: scrolling the 297 rows would fetch all 297 chain pages (3.6 MB on a phone). */}
              <Link href={`/kaede/${c.cvr}`} prefetch={false} className="tap font-bold">
                {c.label}
              </Link>
              <p className="meta">
                CVR {c.cvr}: <span data-figure="units">{num(c.units)}</span> enheder i {num(c.postcodes)} postnumre.
              </p>
              <p className="text-small">
                Ingen anmærkninger:{" "}
                <span className="font-bold" data-figure="share1">
                  {pct(c.share1) ?? "ikke beregnet"}
                </span>{" "}
                <span className="text-muted" data-n="">
                  af n = {num(c.rated)} med resultat
                </span>
                . Med anmærkning: {num(anm)}
                {anm ? ` (2: ${num(c.counts[2])}, 3: ${num(c.counts[3])}, 4: ${num(c.counts[4])})` : ""}.
                {c.none ? <span className="text-muted"> Uden resultat: {num(c.none)}.</span> : null}
              </p>
            </li>
          );
        })}
      </ol>
      {group && (
        <NameGroupNote group={group} typed={q.trim()} min={minUnits}>
          <Link href="/">Find en af dem via postnummer eller by på forsiden</Link>.
        </NameGroupNote>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { num, pct } from "@/lib/format";
import type { Counts } from "@/lib/types";
import { DistBar } from "./Distribution";
import { matches } from "@/lib/search";
import { CHAIN_MIN_UNITS, PAGE_SIZE } from "@/lib/constants";

export type ChainRow = {
  cvr: string; label: string; named: boolean; names: { name: string; count: number }[]; units: number; rated: number; none: number;
  counts: Counts; share1: number | null; postcodes: number;
};
/** The whole country on the same basis as every row (v2 r2: the list had no reference, T5 needed a second page). */
export type National = { rated: number; counts: Counts; share1: number | null };
type Sort = "units" | "share1" | "name";
// Short visible labels keep the three buttons on one row at 375px; `more` completes the accessible name (an aria-label
// that starts with the visible label). The direction is spelled out in the status line, not as an arrow glyph (round 3).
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
export function ChainTable({ rows, national }: { rows: ChainRow[]; national: National }) {
  const [sort, setSort] = useState<Sort>("units");
  const [desc, setDesc] = useState(true);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(Infinity);
  useEffect(() => setShown(PAGE_SIZE), []);
  const inputId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  // After "Vis 25 flere", focus moves to the first new row (v2 r2: it stayed on the button, which jumped far down).
  const focusFrom = useRef<number | null>(null);
  useEffect(() => {
    const i = focusFrom.current;
    focusFrom.current = null;
    if (i != null) listRef.current?.querySelectorAll<HTMLElement>(":scope > li")[i]?.querySelector<HTMLElement>("a")?.focus();
  }, [shown]);
  const hintId = useId();
  const statusId = useId();
  const sorted = useMemo(() => {
    const out = [...rows];
    const dir = desc ? -1 : 1;
    out.sort((a, b) => {
      if (sort === "name") return dir * a.label.localeCompare(b.label, "da");
      // Chains without a share ("Ikke beregnet") go last in both directions, so "lowest first" starts with a real share.
      // v2 r2: so do chains with fewer than 10 units with a result. "100 % af 1" is one unit's result, and sorting it next
      // to "99,0 % af 1.007" ranked a single unit; they stay in the list, after the others, in the same order.
      if (sort === "share1") {
        const low = (c: ChainRow) => (c.share1 == null ? 2 : c.rated < CHAIN_MIN_UNITS ? 1 : 0);
        if (low(a) !== low(b)) return low(a) - low(b);
        if (a.share1 == null || b.share1 == null) return b.rated - a.rated;
        return dir * (a.share1 - b.share1) || b.rated - a.rated;
      }
      return dir * (a.units - b.units) || a.label.localeCompare(b.label, "da");
    });
    return out;
  }, [rows, sort, desc]);
  // The filter also looks at the names behind a label (a chain labelled by its CVR is found by "Børnehuset" too).
  const matched = useMemo(
    () => sorted.filter((c) => matches({ name: `${c.label} ${c.names.map((n) => n.name).join(" ")}`, address: c.cvr }, query)),
    [sorted, query],
  );
  const lowShare = sort === "share1" && rows.some((c) => c.share1 != null && c.rated < CHAIN_MIN_UNITS);
  const count = matched.length;
  const paged = Number.isFinite(shown);

  return (
    <div className="grid gap-3">
      <div className="grid gap-1">
        <label htmlFor={inputId} className="text-body font-bold">
          Filtrer på navn eller CVR-nummer
        </label>
        <p id={hintId} className="text-small text-muted">
          Fx netto, matas eller de første cifre i CVR-nummeret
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
      <div role="group" aria-labelledby={`${inputId}-sort`} className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {/* A control label like every other one (bold, body size), beside the control so the list does not move down. */}
        <span id={`${inputId}-sort`} className="text-body font-bold">
          Sorter efter
        </span>
        <span className="seg">
          {SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              className="btn text-small"
              data-label={s.label}
              aria-label={`${s.label}${s.more ?? ""}${sort === s.key ? (desc ? ", faldende" : ", stigende") : ""}`}
              aria-pressed={sort === s.key}
              onClick={() => {
                if (sort === s.key) setDesc(!desc);
                else {
                  setSort(s.key);
                  // First press: most units first, lowest share first (T5: the journalist's question, one press), A-Z.
                  setDesc(s.key === "units");
                }
                if (paged) setShown(PAGE_SIZE);
              }}
            >
              {s.label}
            </button>
          ))}
        </span>
      </div>
      {/* Two lines reserved: a longer sort text or "der matcher" must not push the list down (v2 r2: 20px). */}
      <p id={statusId} className="min-h-10 text-small text-muted" role="status" aria-live="polite" data-testid="chain-status">
        {count
          ? `Viser ${num(Math.min(shown, count))} af ${num(count)} kæder${query.trim() ? " der matcher" : ""}, ${SORT_TEXT[sort][desc ? 0 : 1]}.${lowShare ? ` Kæder med under ${CHAIN_MIN_UNITS} enheder med resultat står sidst.` : ""}`
          : `Ingen kæder matcher “${query.trim()}”.`}
      </p>
      {count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="chain-empty">
          Prøv en del af navnet, fx &ldquo;netto&rdquo;, eller et CVR-nummer. Kæder er CVR-numre
          med mindst 10 enheder; en enkelt virksomhed finder du på dens postnummer.
        </p>
      )}
      {/* Column legend: the figure on the right of every row is this share, of the units with a published result (n). */}
      {count > 0 && (
        <>
          <p className="flex max-w-none justify-between gap-4 border-b border-rule pb-2 text-small text-muted" aria-hidden="true">
            <span>Kæde</span>
            <span className="text-right">Ingen anmærkninger, af n med resultat</span>
          </p>
          {/* Reference row (v2 r2): the country on the same basis and scale as every chain below, fixed above the list in
              every sort order. Not a chain and not a link, so it is set apart by a muted label and no CVR line. */}
          <div className="crow" data-testid="chain-national">
            <p className="crow-name tap text-body text-muted">Hele landet</p>
            <p className="crow-share num text-small">
              <span className="sr-only">Ingen anmærkninger: </span>
              <span className="font-bold" data-figure="dk-share1">
                {pct(national.share1) ?? "Ikke beregnet"}
              </span>{" "}
              <span className="text-muted">af {num(national.rated)}</span>
            </p>
            <div className="crow-bar">
              <DistBar dist={{ total: national.rated, none: 0, counts: national.counts }} height={4} />
            </div>
          </div>
        </>
      )}
      <ol data-testid="chain-list" ref={listRef}>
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
                {c.share1 != null ? (
                  <>
                    <span className="font-bold" data-figure="share1">
                      {pct(c.share1)}
                    </span>{" "}
                    <span className="text-muted" data-n="">
                      af {num(c.rated)}
                    </span>
                  </>
                ) : (
                  // Same as the breakdown rows: no "af 0" after a share that cannot be computed.
                  <span className="text-muted" data-figure="share1">
                    Ikke beregnet
                  </span>
                )}
              </p>
              <div className="crow-bar">
                {/* Over the units with a result only, the same base as the share next to it ("af n"); no-result units are in the text. */}
                {c.rated ? <DistBar dist={{ total: c.rated, none: 0, counts: c.counts }} height={4} /> : null}
              </div>
              <p className="crow-meta meta">
                {c.named ? `CVR ${c.cvr}: ` : null}
                <span data-figure="units">{num(c.units)}</span> enheder i {num(c.postcodes)} postnumre.{" "}
                {anm ? `Med anmærkning: ${num(anm)} (${split.join(", ")}).` : "Ingen med anmærkning."}
                {c.none ? ` Uden resultat: ${num(c.none)}.` : ""}
                {c.named ? "" : ` Hyppigste første ord: ${c.names.map((n) => `${n.name} (${num(n.count)})`).join(", ")}.`}
              </p>
            </li>
          );
        })}
      </ol>
      {count > shown && (
        <button
          type="button"
          className="btn justify-self-start"
          onClick={() => {
            focusFrom.current = shown;
            setShown((n) => n + PAGE_SIZE);
          }}
        >
          Vis {num(Math.min(PAGE_SIZE, count - shown))} flere
          <span className="ml-1 font-normal">
            ({num(shown + 1)}&ndash;{num(Math.min(shown + PAGE_SIZE, count))} af {num(count)})
          </span>
        </button>
      )}
    </div>
  );
}

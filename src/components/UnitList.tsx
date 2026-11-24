"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ClientList, ClientShard, Unit } from "@/lib/types";
import { decodeList, decodeShard, latestGate, loadJson } from "@/lib/client-data";
import { filterByResult, filterUnits, resultGroupCounts, type ResultFilter } from "@/lib/search";
import { num } from "@/lib/format";
import { UnitRow } from "./UnitRow";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Props = {
  /** public/data file to load, e.g. /data/pc/2200.json */
  src: string;
  kind: "shard" | "list";
  /** first page rendered at build time, shown until the file has loaded */
  initial?: Unit[];
  total: number;
  pageSize?: number;
  showPostcode?: boolean;
  groupByPostcode?: boolean;
  filterLabel?: string;
};

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

/** Option text and the phrase used in the status line ("Viser 3 af 3 enheder med anmærkning ..."). */
const RESULT_OPTIONS: { value: ResultFilter; label: string; phrase: string }[] = [
  { value: "alle", label: "Alle resultater", phrase: "" },
  { value: "anm", label: "Med anmærkning", phrase: "med anmærkning i seneste kontrol (resultat 2, 3 eller 4)" },
  { value: "ingen", label: "Ingen anmærkninger", phrase: "uden anmærkninger i seneste kontrol" },
  { value: "uden", label: "Intet resultat offentliggjort", phrase: "uden offentliggjort kontrolresultat" },
];

/**
 * Alphabetical list (never sorted by result) with a local name/address filter, a latest-result filter and "show more"
 * paging. The result filter only narrows the list; the order stays by name, so it never becomes a ranking.
 */
export function UnitList({ src, kind, initial = [], total, pageSize = 25, showPostcode = true, groupByPostcode = false, filterLabel = "Filtrer på navn eller adresse" }: Props) {
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<ResultFilter>("alle");
  const [shown, setShown] = useState(pageSize);
  const inputId = useId();
  const statusId = useId();
  const resultId = useId();

  // Only the latest request may commit: a slow response for an earlier `src` must not replace a newer selection.
  const gate = useRef(latestGate());
  const load = useCallback(() => {
    const isCurrent = gate.current();
    setError(null);
    loadJson<ClientShard | ClientList>(src)
      .then((d) => {
        if (!isCurrent()) return;
        const list = kind === "shard" ? decodeShard(d as ClientShard) : decodeList(d as ClientList);
        list.sort(groupByPostcode ? (a, b) => a.postcode.localeCompare(b.postcode) || byName(a, b) : byName);
        setUnits(list);
      })
      .catch((err) => {
        if (isCurrent()) setError(failure(err));
      });
  }, [src, kind, groupByPostcode]);

  useEffect(() => {
    setUnits(null);
    setShown(pageSize);
    load();
  }, [load, pageSize]);

  const named = useMemo(() => (units ? filterUnits(units, query) : null), [units, query]);
  const resultCounts = useMemo(() => (named ? resultGroupCounts(named) : null), [named]);
  const filtered = useMemo(() => (named ? filterByResult(named, result) : null), [named, result]);
  const narrowed = !!query || result !== "alle";
  const phrase = RESULT_OPTIONS.find((o) => o.value === result)!.phrase;
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of filtered ?? []) m.set(u.postcode, (m.get(u.postcode) ?? 0) + 1);
    return m;
  }, [filtered]);
  const visible = (filtered ?? initial).slice(0, shown);
  const count = filtered ? filtered.length : total;

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] sm:items-end">
        <div className="grid gap-1">
          <label htmlFor={inputId} className="text-body font-bold">
            {filterLabel}
          </label>
          <input
            id={inputId}
            className="field min-h-[44px] text-body"
            type="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            disabled={!units}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(pageSize);
            }}
            aria-describedby={statusId}
          />
        </div>
        <div className="grid gap-1">
          <label htmlFor={resultId} className="text-body font-bold">
            Seneste resultat
          </label>
          <select
            id={resultId}
            className="field min-h-[44px] text-body"
            value={result}
            disabled={!units}
            onChange={(e) => {
              setResult(e.target.value as ResultFilter);
              setShown(pageSize);
            }}
            aria-describedby={statusId}
            data-testid="result-filter"
          >
            {RESULT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
                {resultCounts ? ` (${num(resultCounts[o.value])})` : ""}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p id={statusId} className="text-small text-muted" role="status" aria-live="polite" data-testid="list-status">
        {error
          ? ""
          : !units
            ? "Henter enheder ..."
            : narrowed && count === 0
              ? ""
              : `Viser ${num(Math.min(shown, count))} af ${num(count)} enheder${query ? " der matcher" : ""}${phrase ? ` ${phrase}` : ""}, sorteret efter ${groupByPostcode ? "postnummer og navn" : "navn"}. Filteret virker kun i din browser.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {units && narrowed && count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="empty">
          {query && named?.length === 0 ? (
            <>
              Ingen enheder matcher &ldquo;{query}&rdquo;. Prøv en del af navnet eller vejnavnet, fx &ldquo;pizza&rdquo; eller &ldquo;nørrebrogade&rdquo;.
            </>
          ) : (
            <>
              Ingen enheder {query ? <>der matcher &ldquo;{query}&rdquo; </> : null}
              {phrase}. Vælg &ldquo;Alle resultater&rdquo; for at se hele listen.
            </>
          )}
        </p>
      )}
      <ul className="border-t border-rule" data-testid="unit-list">
        {visible.map((u, i) => {
          const header = groupByPostcode && (i === 0 || visible[i - 1].postcode !== u.postcode);
          return (
            <Fragment key={u.id} header={header ? `${u.postcode} ${u.city}` : null} count={groupCounts.get(u.postcode)}>
              <UnitRow unit={u} showPostcode={showPostcode && !groupByPostcode} />
            </Fragment>
          );
        })}
      </ul>
      {count > shown && (filtered || initial.length > 0) && (
        <button type="button" className="btn justify-self-start" onClick={() => setShown((s) => s + pageSize)} disabled={!filtered}>
          Vis {num(Math.min(pageSize, count - shown))} flere
        </button>
      )}
    </div>
  );
}

function Fragment({ header, count, children }: { header: string | null; count?: number; children: React.ReactNode }) {
  return (
    <>
      {header && (
        <li className="grp">
          <h3>{header}</h3>
          {count ? <span className="font-normal">{count === 1 ? "1 enhed" : `${num(count)} enheder`}</span> : null}
        </li>
      )}
      {children}
    </>
  );
}

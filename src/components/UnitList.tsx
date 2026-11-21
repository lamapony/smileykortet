"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ClientList, ClientShard, Unit } from "@/lib/types";
import { decodeList, decodeShard, latestGate, loadJson } from "@/lib/client-data";
import { filterUnits } from "@/lib/search";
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
  /** Hint under the filter label (above the field). Postcode pages: two words narrow a long list. */
  filterHint?: React.ReactNode;
  /** Called once with the decoded units when the file has loaded. */
  onLoad?: (units: Unit[]) => void;
  /** Add a native "Branche" select with counts next to the name filter (postcode pages). */
  industryFilter?: boolean;
};

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

/** Alphabetical list (never sorted by result) with a local name/address filter and "show more" paging. */
export function UnitList({ src, kind, initial = [], total, pageSize = 25, showPostcode = true, groupByPostcode = false, filterLabel = "Filtrer på navn eller adresse", filterHint = <>Navn, vej eller begge: &ldquo;pizza jagtvej&rdquo;</>, onLoad, industryFilter = false }: Props) {
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("");
  const industryId = useId();
  const hintId = useId();
  const [shown, setShown] = useState(pageSize);
  const inputId = useId();
  const statusId = useId();

  // Only the latest request may commit: a slow response for an earlier `src` must not replace a newer selection.
  const gate = useRef(latestGate());
  // Kept in a ref so a new callback identity on every parent render does not refetch the file.
  const onLoadRef = useRef(onLoad);
  useEffect(() => {
    onLoadRef.current = onLoad;
  });
  const load = useCallback(() => {
    const isCurrent = gate.current();
    setError(null);
    loadJson<ClientShard | ClientList>(src)
      .then((d) => {
        if (!isCurrent()) return;
        const list = kind === "shard" ? decodeShard(d as ClientShard) : decodeList(d as ClientList);
        list.sort(groupByPostcode ? (a, b) => a.postcode.localeCompare(b.postcode) || byName(a, b) : byName);
        setUnits(list);
        onLoadRef.current?.(list);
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

  // Industries of the loaded file with unit counts, alphabetical (a filter, never an order of the units).
  const industries = useMemo(() => {
    if (!industryFilter || !units) return [];
    const m = new Map<string, number>();
    for (const u of units) m.set(u.industry, (m.get(u.industry) ?? 0) + 1);
    return [...m].sort((a, b) => a[0].localeCompare(b[0], "da"));
  }, [industryFilter, units]);
  const filtered = useMemo(() => {
    if (!units) return null;
    const byText = filterUnits(units, query);
    return industry ? byText.filter((u) => u.industry === industry) : byText;
  }, [units, query, industry]);
  const narrowed = !!query || !!industry;
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of filtered ?? []) m.set(u.postcode, (m.get(u.postcode) ?? 0) + 1);
    return m;
  }, [filtered]);
  const visible = (filtered ?? initial).slice(0, shown);
  const count = filtered ? filtered.length : total;

  return (
    <div className="grid gap-3">
      {/* Name filter and (on postcode pages) industry select side by side from 640px, fields bottom-aligned (only the name filter has a hint). */}
      <div className={industryFilter ? "grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-end" : "grid"}>
        <div className="grid content-start gap-1">
          <label htmlFor={inputId} className="text-body font-bold">
            {filterLabel}
          </label>
          {/* Hint above the field (GOV.UK), not a placeholder that disappears on typing. */}
          <p id={hintId} className="text-small text-muted">
            {filterHint}
          </p>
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
            aria-describedby={`${hintId} ${statusId}`}
          />
        </div>
        {industryFilter && (
          <div className="grid content-start gap-1">
            <label htmlFor={industryId} className="text-body font-bold">
              Branche
            </label>
            {/* Its own hint (round 3), so both labels sit on one line beside each other. */}
            <p id={`${industryId}-hint`} className="text-small text-muted">
              Antal enheder står i parentes
            </p>
            <select
              id={industryId}
              className="field min-h-[44px] text-body"
              value={industry}
              disabled={!units}
              onChange={(e) => {
                setIndustry(e.target.value);
                setShown(pageSize);
              }}
              aria-describedby={`${industryId}-hint ${statusId}`}
            >
              <option value="">Alle brancher{units ? ` (${num(units.length)})` : ""}</option>
              {industries.map(([name, n]) => (
                <option key={name} value={name}>
                  {name} ({num(n)})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <p id={statusId} className="text-small text-muted" role="status" aria-live="polite" data-testid="list-status">
        {error
          ? ""
          : !units
            ? "Henter enheder ..."
            : narrowed && count === 0
              ? ""
              : `Viser ${num(Math.min(shown, count))} af ${num(count)} enheder${narrowed ? " der matcher" : ""}, sorteret efter ${groupByPostcode ? "postnummer og navn" : "navn"}. Det du skriver, bliver i din browser.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {units && narrowed && count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="empty">
          {query ? <>Ingen enheder matcher &ldquo;{query}&rdquo;{industry ? <> i branchen &ldquo;{industry}&rdquo;</> : null}. </> : null}
          Prøv en del af navnet eller vejnavnet, fx &ldquo;pizza&rdquo; eller &ldquo;nørrebrogade&rdquo;{industry ? ", eller vælg alle brancher" : ""}.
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
          <span className="ml-1 font-normal">
            ({num(shown + 1)}&ndash;{num(Math.min(shown + pageSize, count))} af {num(count)})
          </span>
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

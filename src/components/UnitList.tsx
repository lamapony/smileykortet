"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ClientList, ClientShard, Unit } from "@/lib/types";
import { decodeList, decodeShard, latestGate, loadJson } from "@/lib/client-data";
import { filterUnits } from "@/lib/search";
import { filterIndustry, industryCounts } from "@/lib/industry-filter";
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

/** Alphabetical list (never sorted by result) with a local name/address filter, an industry filter and "show more" paging. */
export function UnitList({ src, kind, initial = [], total, pageSize = 25, showPostcode = true, groupByPostcode = false, filterLabel = "Filtrer på navn eller adresse" }: Props) {
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("");
  const [shown, setShown] = useState(pageSize);
  const inputId = useId();
  const industryId = useId();
  const statusId = useId();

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
    setIndustry("");
    setShown(pageSize);
    load();
  }, [load, pageSize]);

  // Option counts come from the whole list, so the select never changes while the reader types.
  const industries = useMemo(() => (units ? industryCounts(units) : []), [units]);
  const filtered = useMemo(() => (units ? filterUnits(filterIndustry(units, industry), query) : null), [units, industry, query]);
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of filtered ?? []) m.set(u.postcode, (m.get(u.postcode) ?? 0) + 1);
    return m;
  }, [filtered]);
  const visible = (filtered ?? initial).slice(0, shown);
  const count = filtered ? filtered.length : total;
  const narrowed = Boolean(query) || Boolean(industry);

  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid content-start gap-1">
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
        <div className="grid content-start gap-1">
          <label htmlFor={industryId} className="text-body font-bold">
            Branche
          </label>
          {/* Always rendered (disabled while loading) so the list never jumps when the file arrives. */}
          <select
            id={industryId}
            className="field min-h-[44px] min-w-0 text-body"
            value={industry}
            disabled={!units}
            onChange={(e) => {
              setIndustry(e.target.value);
              setShown(pageSize);
            }}
            aria-describedby={statusId}
            data-testid="industry"
          >
            <option value="">Alle brancher{units ? ` (${num(units.length)})` : ""}</option>
            {industries.map(([name, n]) => (
              <option key={name} value={name}>
                {name} ({num(n)})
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
              : `Viser ${num(Math.min(shown, count))} af ${num(count)} enheder${industry ? ` i branchen ${industry}` : ""}${query ? " der matcher" : ""}, sorteret efter ${groupByPostcode ? "postnummer og navn" : "navn"}. Filteret virker kun i din browser.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {units && narrowed && count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="empty">
          Ingen enheder matcher &ldquo;{query}&rdquo;{industry ? <> i branchen {industry}. Vælg &ldquo;Alle brancher&rdquo; eller prøv</> : <>. Prøv</>} en del af navnet eller vejnavnet, fx &ldquo;pizza&rdquo; eller &ldquo;nørrebrogade&rdquo;.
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

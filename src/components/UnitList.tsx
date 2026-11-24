"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";
import type { ClientList, ClientShard, Unit } from "@/lib/types";
import { dataUrl, decodeList, decodeShard, latestGate, loadJson } from "@/lib/client-data";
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
};

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

/** Alphabetical list (never sorted by result) with a local name/address filter and "show more" paging. */
export function UnitList({ src, kind, initial = [], total, pageSize = 25, showPostcode = true, groupByPostcode = false, filterLabel = "Filtrer på navn eller adresse" }: Props) {
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(pageSize);
  // The filter takes typing from hydration on, not only once the file has arrived; the query is applied when it lands.
  const [hydrated, setHydrated] = useState(false);
  const inputId = useId();
  const statusId = useId();

  // Only the latest request may commit: a slow response for an earlier `src` must not replace a newer selection.
  const gate = useRef(latestGate());
  // Start the file download with the HTML (a <link rel="preload"> in the static page) instead of after hydration.
  // crossOrigin "anonymous" matches fetch()'s default same-origin credentials, so loadJson reuses this response.
  // An invalid snapshot id is reported by loadJson below as a load error, so it must not throw during render.
  try {
    preload(dataUrl(src), { as: "fetch", crossOrigin: "anonymous" });
  } catch {}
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
    setHydrated(true);
    setUnits(null);
    setShown(pageSize);
    load();
  }, [load, pageSize]);

  const filtered = useMemo(() => (units ? filterUnits(units, query) : null), [units, query]);
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of filtered ?? []) m.set(u.postcode, (m.get(u.postcode) ?? 0) + 1);
    return m;
  }, [filtered]);
  // A query typed before the file arrives hides the unfiltered first page rather than showing rows it may not match.
  const visible = (filtered ?? (query ? [] : initial)).slice(0, shown);
  const count = filtered ? filtered.length : total;

  return (
    <div className="grid gap-3">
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
          disabled={!hydrated}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(pageSize);
          }}
          aria-describedby={statusId}
        />
      </div>
      <p id={statusId} className="text-small text-muted" role="status" aria-live="polite" data-testid="list-status">
        {error
          ? ""
          : !units
            ? query
              ? `Henter alle ${num(total)} enheder, så filteret kan søge i dem ...`
              : "Henter enheder ..."
            : query && count === 0
              ? ""
              : `Viser ${num(Math.min(shown, count))} af ${num(count)} enheder${query ? " der matcher" : ""}, sorteret efter ${groupByPostcode ? "postnummer og navn" : "navn"}. Filteret virker kun i din browser.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {units && query && count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="empty">
          Ingen enheder matcher &ldquo;{query}&rdquo;. Prøv en del af navnet eller vejnavnet, fx &ldquo;pizza&rdquo; eller &ldquo;nørrebrogade&rdquo;.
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
      {count > shown && (filtered || (!query && initial.length > 0)) && (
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

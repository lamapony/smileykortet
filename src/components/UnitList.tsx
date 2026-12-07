"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ClientList, ClientShard, Unit } from "@/lib/types";
import { decodeList, decodeShard, latestGate, loadJson } from "@/lib/client-data";
import { filterUnits } from "@/lib/search";
import { num } from "@/lib/format";
import { UnitRow } from "./UnitRow";
import { PostcodeLink } from "./PostcodeLink";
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

/** Lists whose rows show their postcode (a chain, the canteens) also filter on postcode and town. */
const PLACE_LABEL = "Filtrer på navn eller adresse, postnummer eller by";

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

/** Alphabetical list (never sorted by result) with a local name/address (and, in many-postcode lists, postcode/town) filter and "show more" paging. */
export function UnitList({ src, kind, initial = [], total, pageSize = 25, showPostcode = true, groupByPostcode = false, filterLabel }: Props) {
  // The filter searches what a row shows: the postcode and town are on the row (or its group header) only in lists that
  // span many postcodes. On a postcode page every unit has the same town, so matching it would hide the name matches.
  const place = showPostcode || groupByPostcode;
  const label = filterLabel ?? (place ? PLACE_LABEL : "Filtrer på navn eller adresse");
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(pageSize);
  const inputId = useId();
  const statusId = useId();
  const fieldRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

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

  const filtered = useMemo(() => (units ? filterUnits(units, query, place) : null), [units, query, place]);
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of filtered ?? []) m.set(u.postcode, (m.get(u.postcode) ?? 0) + 1);
    return m;
  }, [filtered]);
  const visible = (filtered ?? initial).slice(0, shown);
  const count = filtered ? filtered.length : total;

  return (
    <div className="grid gap-3">
      <div ref={fieldRef} className="grid scroll-mt-2 gap-1">
        <label htmlFor={inputId} className="text-body font-bold">
          {label}
        </label>
        <input
          id={inputId}
          className="field min-h-[44px] text-body"
          type="search"
          autoComplete="off"
          spellCheck={false}
          value={query}
          disabled={!units}
          enterKeyHint="search"
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(pageSize);
          }}
          onKeyDown={(e) => {
            // Enter ("Søg" on a phone keyboard) goes to the results: focus leaves the field, so the keyboard closes and
            // stops covering the matches, and the field moves to the top of the screen with the matches right under it.
            if (e.key !== "Enter" || e.nativeEvent.isComposing || !filtered?.length) return;
            e.preventDefault();
            listRef.current?.focus({ preventScroll: true });
            fieldRef.current?.scrollIntoView({ block: "start" });
          }}
          aria-describedby={statusId}
        />
      </div>
      <p id={statusId} className="text-small text-muted" role="status" aria-live="polite" data-testid="list-status">
        {error
          ? ""
          : !units
            ? "Henter enheder ..."
            : query && count === 0
              ? ""
              : `Viser ${num(Math.min(shown, count))} af ${num(count)} enheder${query ? " der matcher" : ""}, sorteret efter ${groupByPostcode ? "postnummer og navn" : "navn"}. Filteret virker kun i din browser.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {units && query && count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="empty">
          Ingen enheder matcher &ldquo;{query}&rdquo;. {place ? (
            <>
              Prøv en del af navnet eller vejnavnet, et postnummer eller en by, fx &ldquo;nørrebrogade&rdquo;, &ldquo;2200&rdquo; eller &ldquo;aarhus&rdquo;.
            </>
          ) : (
            <>
              Prøv en del af navnet eller vejnavnet, fx &ldquo;pizza&rdquo; eller &ldquo;nørrebrogade&rdquo;.
            </>
          )}
        </p>
      )}
      {/* tabIndex -1: the target of Enter in the field. No ring on the list itself; the next Tab lands on the first row's link. */}
      <ul ref={listRef} tabIndex={-1} aria-labelledby={statusId} className="border-t border-rule focus:outline-none" data-testid="unit-list">
        {visible.map((u, i) => {
          const header = groupByPostcode && (i === 0 || visible[i - 1].postcode !== u.postcode);
          return (
            <Fragment key={u.id} header={header ? u : null} count={groupCounts.get(u.postcode)}>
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

/** Group header: the postcode links to its page (all units there, distribution, recent remarks). */
function Fragment({ header, count, children }: { header: Unit | null; count?: number; children: React.ReactNode }) {
  return (
    <>
      {header && (
        <li className="grp">
          <h3>
            <PostcodeLink postcode={header.postcode} city={header.city} className="tap" />
          </h3>
          {count ? <span className="font-normal">{count === 1 ? "1 enhed" : `${num(count)} enheder`}</span> : null}
        </li>
      )}
      {children}
    </>
  );
}

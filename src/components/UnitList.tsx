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
  /** v2 r2: the section heading is the field's label ("Find et sted i 2200"), one element instead of an H2 plus a label. */
  heading?: { id: string; text: string };
  /** Hint under the filter label (above the field). Postcode pages: two words narrow a long list. */
  filterHint?: React.ReactNode;
  /** Called once with the decoded units when the file has loaded. */
  onLoad?: (units: Unit[]) => void;
  /** Add a native "Branche" select with counts next to the name filter (postcode pages). */
  industryFilter?: boolean;
};

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

/** Alphabetical list (never sorted by result) with a local name/address filter and "show more" paging. */
export function UnitList({ src, kind, initial = [], total, pageSize = 25, showPostcode = true, groupByPostcode = false, filterLabel = "Filtrer på navn eller adresse", heading, filterHint = "Navn, vejnavn eller begge. Det du skriver, bliver i din browser.", onLoad, industryFilter = false }: Props) {
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [query, setQuery] = useState("");
  const [industry, setIndustry] = useState("");
  const industryId = useId();
  const hintId = useId();
  const [shown, setShown] = useState(pageSize);
  const inputId = useId();
  const statusId = useId();
  // Server HTML must read right without JavaScript (v2 r2: "Henter enheder ..." stayed forever and every control was
  // disabled). Loading wording appears only once the script runs.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // After "Vis 25 flere", focus moves to the first new row; after a successful "Prøv igen", back to the field (v2 r2).
  const focusFrom = useRef<number | null>(null);
  const retried = useRef(false);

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
        if (retried.current) {
          retried.current = false;
          inputRef.current?.focus();
        }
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
  const narrowed = !!query.trim() || !!industry;
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of filtered ?? []) m.set(u.postcode, (m.get(u.postcode) ?? 0) + 1);
    return m;
  }, [filtered]);
  const visible = (filtered ?? initial).slice(0, shown);
  const count = filtered ? filtered.length : total;
  const noun = (n: number) => (n === 1 ? "1 enhed" : `${num(n)} enheder`);
  useEffect(() => {
    const i = focusFrom.current;
    focusFrom.current = null;
    if (i != null) listRef.current?.querySelectorAll<HTMLElement>(":scope > li.row")[i]?.querySelector<HTMLElement>("a, summary")?.focus();
  }, [shown]);
  const order = groupByPostcode ? "postnummer og navn" : "navn";

  return (
    // data-list-state: lets tests (and nothing else) wait for the file; the controls are never disabled while it loads.
    <div className="grid gap-3" data-list-state={units ? "loaded" : error ? "error" : "loading"}>
      {/* Name filter and (on postcode pages) industry select side by side from 640px, fields bottom-aligned (only the name filter has a hint). */}
      <div className={industryFilter ? "grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-end" : "grid"}>
        <div className="grid content-start gap-1">
          {heading ? (
            <h2 id={heading.id} className="text-title font-bold">
              <label htmlFor={inputId}>{heading.text}</label>
            </h2>
          ) : (
            <label htmlFor={inputId} className="text-body font-bold">
              {filterLabel}
            </label>
          )}
          {/* Hint above the field (GOV.UK), not a placeholder that disappears on typing. */}
          <p id={hintId} className="text-small text-muted">
            {filterHint}
          </p>
          {/* Never disabled (v2 r2): what is typed before the file arrives is applied as soon as it has loaded. */}
          <input
            id={inputId}
            ref={inputRef}
            className="field min-h-[44px] text-body"
            type="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            // Off only when a newer data fetch replaced this page's snapshot: the box above says to reload (never mix rows).
            disabled={error === "gone"}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(pageSize);
            }}
            aria-describedby={`${hintId} ${statusId}`}
          />
        </div>
        {industryFilter && (
          <div className="grid content-start gap-1">
            {/* No hint since v2 r2 (the counts in the options explain themselves): on phones the matching row is 24px closer
                to the field (T2). From 640px the two fields stay bottom-aligned. */}
            <label htmlFor={industryId} className="text-body font-bold">
              Branche
            </label>
            <select
              id={industryId}
              className="field min-h-[44px] text-body"
              value={industry}
              onChange={(e) => {
                setIndustry(e.target.value);
                setShown(pageSize);
              }}
              aria-describedby={statusId}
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
      {/* Two lines reserved, so "der matcher" or a longer count never pushes the list down while typing (v2 r2: 20px). */}
      <p id={statusId} className="min-h-10 text-small text-muted sm:min-h-5" role="status" aria-live="polite" data-testid="list-status">
        {error
          ? ""
          : !units
            ? hydrated
              ? "Henter enheder ..."
              : `Viser ${num(Math.min(shown, total))} af ${noun(total)}, efter ${order}.`
            : narrowed && count === 0
              ? `Ingen enheder matcher${query.trim() ? ` “${query.trim()}”` : ""}${industry ? ` i branchen “${industry}”` : ""}.`
              : `Viser ${num(Math.min(shown, count))} af ${noun(count)}${narrowed ? " der matcher" : ""}, efter ${order}.`}
      </p>
      <noscript>
        <p className="text-small text-muted">Filteret og resten af listen kræver JavaScript. Uden JavaScript vises de første {num(Math.min(pageSize, total))}.</p>
      </noscript>
      {error && (
        <LoadError
          kind={error}
          what="Listen"
          text={`Filteret og resten af listen kunne ikke hentes. ${initial.length ? `De første ${num(initial.length)} af ${num(total)} står herunder. ` : ""}Tjek din forbindelse og prøv igen.`}
          onRetry={() => {
            retried.current = true;
            load();
          }}
        />
      )}
      {units && narrowed && count === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="empty">
          Prøv en kortere del af navnet eller vejnavnet{industry ? ", eller vælg alle brancher" : ""}.
        </p>
      )}
      <ul className="border-t border-rule" data-testid="unit-list" ref={listRef}>
        {visible.map((u, i) => {
          const header = groupByPostcode && (i === 0 || visible[i - 1].postcode !== u.postcode);
          return (
            <Fragment key={u.id} header={header ? `${u.postcode} ${u.city}` : null} count={groupCounts.get(u.postcode)}>
              {/* Under a postcode group heading (h3) the unit name is one level lower (v2 r2: both were h3). */}
              <UnitRow unit={u} showPostcode={showPostcode && !groupByPostcode} nameTag={groupByPostcode ? "h4" : "h3"} />
            </Fragment>
          );
        })}
      </ul>
      {/* Only once the file has loaded: before that (or without JavaScript) a pager would be a dead button. */}
      {filtered && count > shown && (
        <button
          type="button"
          className="btn justify-self-start"
          onClick={() => {
            focusFrom.current = shown;
            setShown((s) => s + pageSize);
          }}
        >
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

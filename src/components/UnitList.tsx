"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { ClientList, ClientShard, Unit } from "@/lib/types";
import { decodeList, decodeShard, latestGate, loadJson } from "@/lib/client-data";
import { filterUnits } from "@/lib/search";
import { num } from "@/lib/format";
import { reportUrl } from "@/lib/smiley-core.mjs";
import { UnitRow, unitAnchor } from "./UnitRow";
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
/** Unit id from a #enhed-<id> hash (a shared unit link), else null. */
const hashTarget = () => /^#enhed-(\d+)$/.exec(window.location.hash)?.[1] ?? null;

/** Alphabetical list (never sorted by result) with a local name/address filter and "show more" paging. */
export function UnitList({ src, kind, initial = [], total, pageSize = 25, showPostcode = true, groupByPostcode = false, filterLabel = "Filtrer på navn eller adresse" }: Props) {
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(pageSize);
  const inputId = useId();
  const statusId = useId();
  // A shared unit link (#enhed-<id>): page down to that row, scroll to it and mark it, however deep it is in the list.
  const [target, setTarget] = useState<string | null>(null);
  const scrolledTo = useRef<string | null>(null);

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

  useEffect(() => {
    const read = () => setTarget(hashTarget());
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const targetIndex = useMemo(() => (units && target ? units.findIndex((u) => u.id === target) : -1), [units, target]);
  useEffect(() => {
    if (targetIndex < 0) return;
    setQuery("");
    setShown((s) => Math.max(s, Math.ceil((targetIndex + 1) / pageSize) * pageSize));
  }, [targetIndex, pageSize]);

  const filtered = useMemo(() => (units ? filterUnits(units, query) : null), [units, query]);
  const groupCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const u of filtered ?? []) m.set(u.postcode, (m.get(u.postcode) ?? 0) + 1);
    return m;
  }, [filtered]);
  const visible = (filtered ?? initial).slice(0, shown);
  const count = filtered ? filtered.length : total;
  const targetShown = !!target && visible.some((u) => u.id === target);

  const targetMissing = !!units && !!target && targetIndex < 0;
  const missingRef = useRef<HTMLParagraphElement>(null);

  // Runs once per target, after the row is rendered (static first page or a later page once the file has loaded), or
  // after the list has loaded without it: then the note saying so is brought into view instead.
  useEffect(() => {
    if (!target || (!targetShown && !targetMissing) || scrolledTo.current === target) return;
    const el = targetShown ? document.getElementById(unitAnchor(target)) : missingRef.current;
    if (!el) return;
    scrolledTo.current = target;
    el.scrollIntoView({ block: "start" });
    el.focus({ preventScroll: true });
  }, [target, targetShown, targetMissing]);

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
          disabled={!units}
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
            ? "Henter enheder ..."
            : query && count === 0
              ? ""
              : `Viser ${num(Math.min(shown, count))} af ${num(count)} enheder${query ? " der matcher" : ""}, sorteret efter ${groupByPostcode ? "postnummer og navn" : "navn"}. Filteret virker kun i din browser.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {targetMissing && (
        <p ref={missingRef} tabIndex={-1} className="scroll-mt-12 rounded-md border border-rule bg-surface p-4 text-body" data-testid="target-missing">
          Linket peger på en enhed, som ikke er på denne liste i de data, siden bygger på.{" "}
          <a href={reportUrl(target)} rel="noopener noreferrer" target="_blank">
            Se enheden på findsmiley.dk<span className="sr-only"> (åbner i nyt vindue)</span>
          </a>
          .
        </p>
      )}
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
              <UnitRow unit={u} showPostcode={showPostcode && !groupByPostcode} anchor target={u.id === target} />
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

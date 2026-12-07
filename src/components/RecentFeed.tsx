"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { loadJson } from "@/lib/client-data";
import { longDate, num } from "@/lib/format";
import { reportUrl } from "@/lib/smiley-core.mjs";
import { AREAS, areaLabel } from "@/lib/areas";
import { filterRecent } from "@/lib/recent-filter";
import { ReportLink, ResultBlock } from "./ResultBlock";
import { PostcodeLink } from "./PostcodeLink";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Row = [id: string, name: string, address: string, postcode: string, city: string, result: 2 | 3 | 4, date: string, url: string | null, type: string];
type Feed = { today: string; days: number; rows: Row[] };
const STEP = 60;

/** Chronological feed of recent remarks (newest first). Not a ranking: order is by date, then postcode and name. */
export function RecentFeed() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [area, setArea] = useState<string>("");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(STEP);
  const inputId = useId();
  const statusId = useId();
  const load = useCallback(() => {
    setError(null);
    loadJson<Feed>("/data/recent.json").then(setFeed).catch((err) => setError(failure(err)));
  }, []);
  useEffect(load, [load]);

  const rows = useMemo(() => (feed ? filterRecent(feed.rows, area, query) : []), [feed, area, query]);
  const q = query.trim();
  // Matches outside the chosen area, so an empty area result can point to them instead of a dead end.
  const elsewhere = useMemo(() => (feed && area && q ? filterRecent(feed.rows, "", query).length : 0), [feed, area, q, query]);
  const visible = rows.slice(0, shown);
  const groups: { day: string; rows: Row[] }[] = [];
  for (const r of visible) {
    const g = groups.at(-1);
    if (g && g.day === r[6]) g.rows.push(r);
    else groups.push({ day: r[6], rows: [r] });
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-1">
        <label htmlFor={inputId} className="text-body font-bold">
          Filtrer på by, postnummer eller navn
        </label>
        <input
          id={inputId}
          className="field min-h-[44px] text-body"
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder="fx Odense eller 8000"
          value={query}
          disabled={!feed}
          onChange={(e) => {
            setQuery(e.target.value);
            setShown(STEP);
          }}
          aria-describedby={statusId}
        />
      </div>
      <div role="group" aria-label="Filtrer på postnummerområde" className="flex flex-wrap gap-2">
        <button type="button" className="btn text-small" aria-pressed={area === ""} onClick={() => (setArea(""), setShown(STEP))}>
          Hele landet
        </button>
        {AREAS.map((a) => (
          <button key={a} type="button" className="btn text-small" aria-pressed={area === a} onClick={() => (setArea(a), setShown(STEP))}>
            {a}000-{a}999
          </button>
        ))}
      </div>
      <p id={statusId} className="text-small text-muted" role="status" aria-live="polite" data-testid="recent-status">
        {error
          ? ""
          : !feed
            ? "Henter seneste anmærkninger ..."
            : `${num(rows.length)} kontroller med anmærkninger${q ? " der matcher" : ""}${area ? ` i ${areaLabel(area).toLowerCase()}` : ""}.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {feed && rows.length === 0 && !q && <p className="text-body">Ingen kontroller med anmærkninger i dette område i perioden.</p>}
      {feed && rows.length === 0 && q && (
        <div className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="recent-empty">
          {elsewhere > 0 ? (
            <>
              <p>
                Ingen kontroller med anmærkninger matcher &ldquo;{q}&rdquo; i {areaLabel(area).toLowerCase()}, men {num(elsewhere)} i hele landet.
              </p>
              <button type="button" className="btn mt-2" onClick={() => (setArea(""), setShown(STEP))}>
                Vis hele landet
              </button>
            </>
          ) : (
            <p>
              Ingen kontroller med anmærkninger matcher &ldquo;{q}&rdquo;{area ? ` i ${areaLabel(area).toLowerCase()}` : ""} i perioden. Prøv byen eller
              postnummeret, fx &ldquo;Odense&rdquo; eller &ldquo;8000&rdquo;.
            </p>
          )}
        </div>
      )}
      {groups.map((g) => (
        <div key={g.day} role="group" aria-label={longDate(g.day)} className="grid gap-1">
          <h2 className="sticky top-0 border-b border-rule bg-paper py-2 text-title font-bold">{longDate(g.day)}</h2>
          <ul>
            {g.rows.map((r) => (
              <li key={r[0]} className="row" data-unit-id={r[0]} data-testid="recent-unit">
                <div>
                  <h3>{r[1]}</h3>
                  <p className="meta">
                    {r[2]}, <PostcodeLink postcode={r[3]} city={r[4]} />
                  </p>
                </div>
                <div className="grid content-start gap-1">
                  <ResultBlock inspection={{ result: r[5], date: r[6] }} type={r[8]} />
                  <ReportLink url={r[7] ?? reportUrl(r[0])} name={r[1]} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {rows.length > shown && (
        <button type="button" className="btn justify-self-start" onClick={() => setShown((s) => s + STEP)}>
          Vis {num(Math.min(STEP, rows.length - shown))} flere
        </button>
      )}
    </div>
  );
}

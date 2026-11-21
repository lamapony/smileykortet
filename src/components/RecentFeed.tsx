"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { loadJson } from "@/lib/client-data";
import { dayHeading, longDate, num } from "@/lib/format";
import { reportUrl } from "@/lib/smiley-core.mjs";
import { AREAS, areaLabel } from "@/lib/areas";
import { PAGE_SIZE } from "@/lib/constants";
import { ReportLink, ResultBlock } from "./ResultBlock";
import { failure, LoadError, type LoadFailure } from "./LoadError";

export type FeedRow = [id: string, name: string, address: string, postcode: string, city: string, result: 2 | 3 | 4, date: string, url: string | null, type: string];
type Row = FeedRow;
type Feed = { today: string; days: number; rows: Row[] };
const STEP = PAGE_SIZE; // same page size as every other list

/**
 * Chronological feed of recent remarks (newest first). Not a ranking: order is by date, then postcode and name.
 * v2 r2: the first page for the whole country comes from the static HTML (`initial`), so the page has rows without
 * JavaScript, and the chosen area is kept in the address (`?omraade=8`) so it can be linked and survives a reload.
 */
export function RecentFeed({ initial, total, dayTotals }: { initial: Row[]; total: number; dayTotals: Record<string, number> }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [area, setArea] = useState<string>("");
  const [shown, setShown] = useState(STEP);
  const [hydrated, setHydrated] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const focusFrom = useRef<number | null>(null);
  const load = useCallback(() => {
    setError(null);
    loadJson<Feed>("/data/recent.json").then(setFeed).catch((err) => setError(failure(err)));
  }, []);
  useEffect(() => {
    setHydrated(true);
    const a = new URLSearchParams(window.location.search).get("omraade");
    if (a && AREAS.includes(a)) setArea(a);
    load();
  }, [load]);
  useEffect(() => {
    const i = focusFrom.current;
    focusFrom.current = null;
    if (i != null) listRef.current?.querySelectorAll<HTMLElement>("[data-testid=recent-unit]")[i]?.querySelector<HTMLElement>("a")?.focus();
  }, [shown]);

  // Until the file has loaded, the static first page stands in for the national list (never for a chosen area).
  const rows = useMemo(() => (feed ? feed.rows.filter((r) => !area || r[3][0] === area) : area ? [] : initial), [feed, area, initial]);
  const visible = rows.slice(0, shown);
  const groups: { day: string; rows: Row[] }[] = [];
  for (const r of visible) {
    const g = groups.at(-1);
    if (g && g.day === r[6]) g.rows.push(r);
    else groups.push({ day: r[6], rows: [r] });
  }

  // Count for the whole day in the current area (not only the rows shown so far), like the postcode groups on chain pages.
  const dayCount = (day: string) => {
    // Before the file has loaded only the first page is in the HTML: the day totals come from the build.
    const n = feed ? rows.filter((r) => r[6] === day).length : (dayTotals[day] ?? 0);
    return n === 1 ? "1 enhed" : `${num(n)} enheder`;
  };
  // T6 (v2 round 1): with an area chosen, its split by code (the lead above keeps the national one).
  const split = ([2, 3, 4] as const)
    .map((c) => [c, rows.filter((r) => r[5] === c).length] as const)
    .filter(([, n]) => n)
    .map(([c, n]) => `kode\u00a0${c}: ${num(n)}`)
    .join(", ");
  const countIn = (a: string) => (feed ? feed.rows.filter((r) => r[3][0] === a).length : null);

  return (
    // No reserved screen of height any more (v2 r2): the static first page already fills the space the loaded feed takes,
    // so nothing jumps when it arrives (the reason for the old min-h-dvh, Lighthouse CLS 0.28 in round 1).
    <div className="grid content-start gap-4" ref={listRef} data-list-state={feed ? "loaded" : error ? "error" : "loading"}>
      {/* A native select instead of ten toggle chips: at 375px the chips filled the first screen. Counts per area in the options. */}
      <div className="grid gap-1">
        <label htmlFor="area" className="text-body font-bold">
          Postnummerområde
        </label>
        <select
          id="area"
          className="field min-h-[44px] text-body"
          value={area}
          onChange={(e) => {
            const a = e.target.value;
            setArea(a);
            setShown(STEP);
            // The choice goes into the address, so the area can be linked and survives a reload.
            window.history.replaceState(null, "", a ? `?omraade=${a}` : window.location.pathname);
          }}
        >
          <option value="">Hele landet ({num(feed ? feed.rows.length : total)})</option>
          {AREAS.map((a) => {
            const n = countIn(a);
            return (
              <option key={a} value={a}>
                {a}000&ndash;{a}999{n != null ? ` (${num(n)})` : ""}
              </option>
            );
          })}
        </select>
      </div>
      <p className="min-h-10 text-small text-muted sm:min-h-5" role="status" aria-live="polite" data-testid="feed-status">
        {error
          ? ""
          : !feed
            ? hydrated && area
              ? "Henter seneste anmærkninger ..."
              : `Viser ${num(Math.min(STEP, total))} af ${num(total)} enheder, nyeste først.`
            : rows.length
              ? `Viser ${num(visible.length)} af ${num(rows.length)} ${rows.length === 1 ? "enhed" : "enheder"}${area ? ` i ${areaLabel(area).toLowerCase()} (${split})` : ""}, nyeste først.`
              : `Ingen kontroller med anmærkninger i ${areaLabel(area).toLowerCase()} i perioden.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {feed && rows.length === 0 && (
        <p className="rounded-md border border-rule bg-surface p-4 text-body" data-testid="feed-empty">
          Ingen kontroller med anmærkninger i {areaLabel(area).toLowerCase()} i perioden. Vælg et andet område eller hele landet.
        </p>
      )}
      {groups.map((g) => (
        <div key={g.day} role="group" aria-label={longDate(g.day)} className="grid">
          {/* Same group heading as the postcode groups on chain pages (round 3); the long date stays the group's accessible name. */}
          <h2 className="grp">
            <span>{dayHeading(g.day)}</span>
            <span className="font-normal">{dayCount(g.day)}</span>
          </h2>
          <ul>
            {g.rows.map((r) => (
              // Same anatomy as a unit row: name and address left, result block right, report link under the address.
              <li key={r[0]} className="row" data-unit-id={r[0]} data-testid="recent-unit">
                <div className="info">
                  <h3>{r[1]}</h3>
                  <p className="meta">
                    {r[2]}, {r[3]} {r[4]}
                  </p>
                </div>
                <div className="block-area">
                  <ResultBlock inspection={{ result: r[5], date: r[6] }} type={r[8]} />
                </div>
                <div className="actions">
                  <ReportLink url={r[7] ?? reportUrl(r[0])} name={r[1]} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {feed && rows.length > shown && (
        <button
          type="button"
          className="btn justify-self-start"
          onClick={() => {
            focusFrom.current = shown;
            setShown((s) => s + STEP);
          }}
        >
          Vis {num(Math.min(STEP, rows.length - shown))} flere
          <span className="ml-1 font-normal">
            ({num(shown + 1)}&ndash;{num(Math.min(shown + STEP, rows.length))} af {num(rows.length)})
          </span>
        </button>
      )}
    </div>
  );
}

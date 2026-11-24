"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { loadJson } from "@/lib/client-data";
import { longDate, num } from "@/lib/format";
import { reportUrl } from "@/lib/smiley-core.mjs";
import { AREAS, areaLabel } from "@/lib/areas";
import type { ResultCode } from "@/lib/constants";
import { ReportLink, ResultBlock } from "./ResultBlock";
import { EarlierResults } from "./UnitRow";
import { PostcodeLink } from "./PostcodeLink";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Row = [
  id: string, name: string, address: string, postcode: string, city: string, result: 2 | 3 | 4, date: string, url: string | null, type: string,
  // Optional: /data/* is cached for an hour under the same snapshot path, so a new page can still get a file built
  // before this field existed. Such a row shows no "Tidligere" instead of breaking the feed.
  earlier?: [result: ResultCode | null, date: string | null][],
];
type Feed = { today: string; days: number; rows: Row[] };
const STEP = 60;

/** Chronological feed of recent remarks (newest first). Not a ranking: order is by date, then postcode and name. */
export function RecentFeed() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [area, setArea] = useState<string>("");
  const [shown, setShown] = useState(STEP);
  const load = useCallback(() => {
    setError(null);
    loadJson<Feed>("/data/recent.json").then(setFeed).catch((err) => setError(failure(err)));
  }, []);
  useEffect(load, [load]);

  const rows = useMemo(() => (feed ? feed.rows.filter((r) => !area || r[3][0] === area) : []), [feed, area]);
  const visible = rows.slice(0, shown);
  const groups: { day: string; rows: Row[] }[] = [];
  for (const r of visible) {
    const g = groups.at(-1);
    if (g && g.day === r[6]) g.rows.push(r);
    else groups.push({ day: r[6], rows: [r] });
  }

  return (
    <div className="grid gap-4">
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
      <p className="text-small text-muted" role="status" aria-live="polite">
        {error ? "" : !feed ? "Henter seneste anmærkninger ..." : `${num(rows.length)} kontroller med anmærkninger${area ? ` i ${areaLabel(area).toLowerCase()}` : ""}.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {feed && rows.length === 0 && <p className="text-body">Ingen kontroller med anmærkninger i dette område i perioden.</p>}
      {groups.map((g) => (
        <div key={g.day} role="group" aria-label={longDate(g.day)} className="grid gap-1">
          <h2 className="sticky top-0 border-b border-rule bg-paper py-2 text-title font-bold">{longDate(g.day)}</h2>
          <ul>
            {g.rows.map((r) => (
              <li key={r[0]} className="row" data-unit-id={r[0]} data-testid="recent-unit">
                {/* Same layout as a unit row: report link and "Tidligere (n)" on the line under the name, so a remark in the
                    feed reads as a first or a repeat, as it does on the postcode and chain pages. */}
                <div className="info">
                  <h3>{r[1]}</h3>
                  <p className="meta">
                    {r[2]}, <PostcodeLink postcode={r[3]} city={r[4]} />
                  </p>
                </div>
                <div className="block-area">
                  <ResultBlock inspection={{ result: r[5], date: r[6] }} type={r[8]} />
                </div>
                <div className="actions">
                  <ReportLink url={r[7] ?? reportUrl(r[0])} name={r[1]} />
                  <EarlierResults earlier={(r[9] ?? []).map(([result, date]) => ({ result, date }))} type={r[8]} />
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

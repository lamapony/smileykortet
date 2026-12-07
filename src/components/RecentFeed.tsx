"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { loadJson } from "@/lib/client-data";
import { longDate, num } from "@/lib/format";
import { reportUrl } from "@/lib/smiley-core.mjs";
import { AREAS, areaLabel } from "@/lib/areas";
import { countRecentByArea, filterRecent, REMARK_CODES, type RecentRow, type RemarkCode, type RemarkCounts } from "@/lib/recent-filter";
import { ReportLink, ResultBlock } from "./ResultBlock";
import { ResultGlyph } from "./ResultGlyph";
import { PostcodeLink } from "./PostcodeLink";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Feed = { today: string; days: number; rows: RecentRow[] };
const STEP = 60;

/** Chronological feed of recent remarks (newest first). Not a ranking: order is by date, then postcode and name. */
export function RecentFeed({ initialCounts }: { initialCounts?: RemarkCounts }) {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [area, setArea] = useState<string>("");
  const [code, setCode] = useState<RemarkCode | null>(null);
  const [shown, setShown] = useState(STEP);
  const load = useCallback(() => {
    setError(null);
    loadJson<Feed>("/data/recent.json").then(setFeed).catch((err) => setError(failure(err)));
  }, []);
  useEffect(load, [load]);

  const codeCounts = useMemo(
    () => (feed ? countRecentByArea(feed.rows, area) : !area && initialCounts ? initialCounts : null),
    [feed, area, initialCounts],
  );
  const rows = useMemo(() => (feed ? filterRecent(feed.rows, area, code) : []), [feed, area, code]);
  const visible = rows.slice(0, shown);
  const groups: { day: string; rows: RecentRow[] }[] = [];
  for (const r of visible) {
    const g = groups.at(-1);
    if (g && g.day === r[6]) g.rows.push(r);
    else groups.push({ day: r[6], rows: [r] });
  }

  const areaSuffix = area ? ` i ${areaLabel(area).toLowerCase()}` : "";
  const what = code ? `resultatkode ${code}` : "anmærkninger";
  const countWord = rows.length === 1 ? "kontrol" : "kontroller";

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
      <div
        role="group"
        aria-label="Filtrer på resultatkode"
        className="flex flex-wrap gap-2 border-t border-rule pt-3"
        data-testid="code-filter"
      >
        <button
          type="button"
          className="btn text-small"
          aria-pressed={code === null}
          data-testid="code-filter-all"
          onClick={() => (setCode(null), setShown(STEP))}
        >
          Alle{codeCounts ? ` (${num(codeCounts.total)})` : ""}
        </button>
        {REMARK_CODES.map((c) => {
          const active = code === c;
          return (
            <button
              key={c}
              type="button"
              className="btn gap-1.5 text-small"
              aria-pressed={active}
              data-testid={`code-filter-${c}`}
              onClick={() => (setCode(c), setShown(STEP))}
            >
              <span className={active ? "[--glyph-cut:var(--accent)]" : `t-r${c} bg-transparent`}>
                <ResultGlyph code={c} size={16} />
              </span>
              <span>
                Kode {c}
                {codeCounts ? ` (${num(codeCounts.counts[c])})` : ""}
              </span>
            </button>
          );
        })}
      </div>
      <p className="text-small text-muted" role="status" aria-live="polite" data-testid="recent-status">
        {error ? "" : !feed ? "Henter seneste anmærkninger ..." : `${num(rows.length)} ${countWord} med ${what}${areaSuffix}.`}
      </p>
      {error && <LoadError kind={error} what="Listen" onRetry={load} />}
      {feed && rows.length === 0 && (
        <div className="grid justify-items-start gap-3" data-testid="recent-empty">
          <p className="text-body">
            {code
              ? `Ingen kontroller med resultatkode ${code}${areaSuffix} i perioden.`
              : "Ingen kontroller med anmærkninger i dette område i perioden."}
          </p>
          {code && codeCounts && codeCounts.total > 0 && (
            <button type="button" className="btn text-small" onClick={() => (setCode(null), setShown(STEP))}>
              Vis alle {num(codeCounts.total)} med anmærkning{areaSuffix}
            </button>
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

import type { Counts } from "@/lib/types";
import { num, pct } from "@/lib/format";
import { share } from "@/lib/smiley-core.mjs";
import { DistBar } from "./Distribution";

export type ShareRow = { key: string; label: string; total: number; rated: number; none: number; counts: Counts };

/**
 * A breakdown as rows (round 3): canteen areas and a chain's industries use the chain-row anatomy of /kaeder. Name left,
 * share right ("98,9 % af 696", tabular), a 4px bar over the units with a result (the same base as the share), then the
 * count, the units with a remark and the units without a result. Replaces the industry table, whose labels hyphenated at
 * 375px. Every figure the table had is still here: units, share with n, remarks.
 */
export function ShareRows({
  rows,
  what,
  caption,
  legend,
  testId,
}: {
  rows: ShareRow[];
  /** Singular and plural noun for the count, e.g. ["kantine", "kantiner"]. */
  what: [string, string];
  caption: string;
  /** Left column heading of the legend line, e.g. "Branche". */
  legend: string;
  testId?: string;
}) {
  return (
    <div className="grid gap-3">
      <p className="text-small text-muted">{caption}</p>
      {/* Column legend, as on /kaeder: the figure on the right of every row is this share, of the units with a result (n). */}
      <p className="flex max-w-none justify-between gap-4 border-b border-rule pb-2 text-small text-muted" aria-hidden="true">
        <span>{legend}</span>
        <span className="text-right">Ingen anmærkninger, af n med resultat</span>
      </p>
      <ul>
        {rows.map((r) => {
          const anm = r.counts[2] + r.counts[3] + r.counts[4];
          const p = pct(share(r.counts[1], r.rated));
          return (
            <li key={r.key} className="crow" data-testid={testId}>
              {/* 44px name line, the same geometry as the linked chain names on /kaeder (bar 12px under the label). */}
              <h3 className="crow-name tap text-body font-bold">{r.label}</h3>
              <p className="crow-share num text-small">
                {p ? (
                  <>
                    <span className="sr-only">Ingen anmærkninger: </span>
                    <span className="font-bold" data-figure="share1">{p}</span> <span className="text-muted">af {num(r.rated)}</span>
                  </>
                ) : (
                  <span className="text-muted" data-figure="share1">Ikke beregnet</span>
                )}
              </p>
              <div className="crow-bar">{r.rated ? <DistBar dist={{ total: r.rated, none: 0, counts: r.counts }} height={4} /> : null}</div>
              <p className="crow-meta meta">
                <span data-figure="units">{num(r.total)}</span> {r.total === 1 ? what[0] : what[1]}.{" "}
                {anm ? (
                  <>
                    Med anmærkning: <span data-figure="remarks">{num(anm)}</span>.
                  </>
                ) : (
                  "Ingen med anmærkning."
                )}
                {r.none ? ` Uden resultat: ${num(r.none)}.` : ""}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

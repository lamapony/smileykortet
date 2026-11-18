import type { Counts } from "@/lib/types";
import { num, pct } from "@/lib/format";
import { share } from "@/lib/smiley-core.mjs";

type Row = { industry: string; units: number; rated: number; none: number; counts: Counts };

/** Per-industry breakdown for one chain. Share is of units with a published result (n under it). */
export function IndustryTable({ rows, caption }: { rows: Row[]; caption: string }) {
  return (
    <table className="w-full table-fixed text-small">
      <caption className="mb-2 text-left text-small text-muted">{caption}</caption>
      <thead>
        <tr className="border-b border-rule text-left align-bottom text-muted">
          <th scope="col" className="w-[40%] py-2 pr-2 font-normal">Branche</th>
          <th scope="col" className="py-2 px-1.5 text-right font-normal">Enheder</th>
          <th scope="col" className="py-2 px-1.5 text-right font-normal">Ingen anmærk&shy;ninger</th>
          <th scope="col" className="py-2 pl-1.5 text-right font-normal">Med anmærk&shy;ning</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const p = pct(share(r.counts[1], r.rated));
          return (
            <tr key={r.industry} className="border-b border-rule align-top">
              <th scope="row" className="py-2 pr-2 text-left font-normal [overflow-wrap:anywhere]">
                {r.industry}
              </th>
              <td className="num py-2 px-1.5 text-right" data-figure="units">
                {num(r.units)}
              </td>
              <td className="num py-2 px-1.5 text-right">
                {p ? (
                  <>
                    <span className="font-bold" data-figure="share1">{p}</span>
                    <span className="block text-muted">n = {num(r.rated)}</span>
                  </>
                ) : (
                  <span className="text-muted">Ingen resultater</span>
                )}
              </td>
              <td className="num py-2 pl-1.5 text-right" data-figure="remarks">
                {num(r.counts[2] + r.counts[3] + r.counts[4])}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

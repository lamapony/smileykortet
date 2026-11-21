import type { Counts } from "@/lib/types";
import { num, pct } from "@/lib/format";
import { share } from "@/lib/smiley-core.mjs";

type Row = { industry: string; units: number; rated: number; none: number; counts: Counts };

/** Per-industry breakdown for one chain. Share is of units with a published result (n under it). */
export function IndustryTable({ rows, caption }: { rows: Row[]; caption: string }) {
  return (
    <table className="w-full text-small">
      <caption className="mb-2 text-left text-small text-muted">{caption}. Andel uden anmærkninger er af enheder med et offentliggjort resultat (n).</caption>
      <thead>
        <tr className="border-b border-rule text-left align-bottom text-muted">
          <th scope="col" className="py-2 pr-2 font-normal">Branche</th>
          <th scope="col" className="hidden py-2 px-1.5 text-right font-normal min-[480px]:table-cell lg:hidden">Enheder</th>
          <th scope="col" className="py-2 px-1.5 text-right font-normal">
            <abbr title="Ingen anmærkninger" className="no-underline">Uden anm.</abbr>
          </th>
          <th scope="col" className="w-[5rem] py-2 pl-1.5 text-right font-normal">
            <abbr title="Med anmærkning (resultat 2, 3 eller 4)" className="no-underline">Med anm.</abbr>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const p = pct(share(r.counts[1], r.rated));
          return (
            <tr key={r.industry} className="border-b border-rule align-top">
              <th scope="row" className="py-2 pr-2 text-left font-normal hyphens-auto lg:hyphens-manual">
                {r.industry}
              </th>
              <td className="num hidden py-2 px-1.5 text-right whitespace-nowrap min-[480px]:table-cell lg:hidden" data-figure="units">
                {num(r.units)}
              </td>
              <td className="num py-2 px-1.5 text-right whitespace-nowrap">
                {p ? (
                  <>
                    {/* One line, "98,9 % af 696", like every other share on the site. */}
                    <span className="font-bold" data-figure="share1">{p}</span> <span className="text-muted">af {num(r.rated)}</span>
                  </>
                ) : (
                  <span className="text-muted">Intet kontrolresultat</span>
                )}
              </td>
              <td className="num py-2 pl-1.5 text-right whitespace-nowrap" data-figure="remarks">
                {num(r.counts[2] + r.counts[3] + r.counts[4])}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

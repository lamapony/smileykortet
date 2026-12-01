import type { Dist } from "@/lib/types";
import { num, pct } from "@/lib/format";
import { share } from "@/lib/smiley-core.mjs";
import { distributionText, RETAIL_MIDDLE_TEXT } from "@/lib/labels";
import { CODES_HELP } from "./ResultBlock";
import { ResultGlyph } from "./ResultGlyph";
import { RESULT_TEXT, type ResultCode } from "@/lib/constants";

type DistRow = {
  key: string;
  glyph: ResultCode;
  tone: `r${ResultCode}`;
  label: string;
  count: number;
};

/**
 * Latest-result distribution: one stacked bar plus a table with counts and shares. Shares are of the units with a
 * published result (n shown); units without a result are counted separately, never as 0 or as result 1.
 * Wholesale-only populations show the four numbered wholesale results; mixed or retail populations use the three
 * official plain-language smiley categories (combining dataset codes 2 and 3, with the code split in the footnote).
 */
export function Distribution({ dist, caption, wholesaleOnly = false }: { dist: Dist; caption: string; wholesaleOnly?: boolean }) {
  const mid = dist.counts[2] + dist.counts[3];
  const rows: DistRow[] = wholesaleOnly
    ? ([1, 2, 3, 4] as ResultCode[]).map((c) => ({
        key: String(c),
        glyph: c,
        tone: `r${c}` as const,
        label: distributionText(c, true),
        count: dist.counts[c],
      }))
    : [
        { key: "1", glyph: 1, tone: "r1", label: RESULT_TEXT[1], count: dist.counts[1] },
        { key: "23", glyph: 2, tone: "r2", label: RETAIL_MIDDLE_TEXT, count: mid },
        { key: "4", glyph: 4, tone: "r4", label: RESULT_TEXT[4], count: dist.counts[4] },
      ];
  const segments = [...rows.map((r) => ({ key: r.tone, n: r.count })), { key: "none", n: dist.none }];
  return (
    <figure className="grid gap-3">
      <div className="flex h-3 w-full gap-px overflow-hidden rounded-sm bg-paper" aria-hidden="true">
        {segments.map((s) => (s.n ? <span key={s.key} className={`bar-${s.key} h-full`} style={{ width: `${(s.n / dist.total) * 100}%`, minWidth: 4 }} /> : null))}
      </div>
      <table className="w-full text-small">
        <caption className="mb-1 text-left text-small text-muted">{caption}</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Seneste resultat</th>
            <th scope="col">Antal enheder</th>
            <th scope="col">Andel af enheder med resultat</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t border-rule">
              <th scope="row" className="py-2 pr-2 text-left font-normal">
                <span className="flex items-start gap-2">
                  <span className={`t-${r.tone} bg-transparent`}>
                    <ResultGlyph code={r.glyph} size={18} />
                  </span>
                  <span data-figure={`label-${r.key}`}>{r.label}</span>
                </span>
              </th>
              <td className="py-2 pl-2 text-right font-bold whitespace-nowrap tabular-nums" data-figure={`count-${r.key}`}>
                {num(r.count)}
              </td>
              <td className="py-2 pl-2 text-right whitespace-nowrap tabular-nums text-muted" data-figure={`share-${r.key}`}>
                {pct(share(r.count, dist.rated)) ?? "Ikke beregnet"}
              </td>
            </tr>
          ))}
          <tr className="border-t border-rule">
            <th scope="row" className="py-2 pr-2 text-left font-normal">
              <span className="flex items-start gap-2">
                <span className="t-none bg-transparent">
                  <ResultGlyph code={null} size={18} />
                </span>
                Intet kontrolresultat offentliggjort
              </span>
            </th>
            <td className="py-2 pl-2 text-right font-bold tabular-nums" data-figure="count-none">
              {num(dist.none)}
            </td>
            <td className="py-2 pl-2 text-right text-muted">
              <span aria-hidden="true">&ndash;</span>
              <span className="sr-only">Ikke med i andelen</span>
            </td>
          </tr>
        </tbody>
      </table>
      <p className="text-small text-pretty text-muted">
        Andele er af de <span data-figure="rated">{num(dist.rated)}</span> enheder med et offentliggjort resultat (n). I&nbsp;alt{" "}
        <span data-figure="total">{num(dist.total)}</span> enheder.
        {wholesaleOnly ? null : (
          <>
            {" "}
            <span data-testid="codes-footnote">
              Mellemtrinnet samler datasættets kode 2{mid ? ` (${num(dist.counts[2])})` : ""} og 3{mid ? ` (${num(dist.counts[3])})` : ""}.
            </span>{" "}
            <a href={CODES_HELP} data-testid="codes-link">
              Hvad betyder resultaterne?
            </a>
          </>
        )}
      </p>
    </figure>
  );
}

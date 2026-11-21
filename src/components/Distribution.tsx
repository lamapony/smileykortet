import Link from "next/link";
import type { Dist } from "@/lib/types";
import { num, pct } from "@/lib/format";
import { share } from "@/lib/smiley-core.mjs";
import { distributionText } from "@/lib/labels";
import { ResultGlyph } from "./ResultGlyph";
import type { ResultCode } from "@/lib/constants";

/**
 * Latest-result distribution: one stacked bar plus a table with counts and shares. Shares are of the units with a
 * published result (n shown); units without a result are counted separately, never as 0 or as result 1.
 * Codes 2 and 3 get the numbered (wholesale) wording only when `wholesaleOnly` is set; mixed or retail populations show
 * "Resultatkode 2" and "Resultatkode 3" (see distributionText).
 */
/** The stacked bar alone (decorative: the same counts are always printed next to it). */
export function DistBar({ dist, height = 12 }: { dist: Pick<Dist, "total" | "none" | "counts">; height?: number }) {
  const segments = [...([1, 2, 3, 4] as const).map((c) => ({ key: `r${c}`, n: dist.counts[c] })), { key: "none", n: dist.none }];
  return (
    <div className="flex w-full gap-px overflow-hidden rounded-sm bg-paper" style={{ height }} aria-hidden="true" data-testid="dist-bar">
      {segments.map((s) => (s.n ? <span key={s.key} className={`bar-${s.key} h-full`} style={{ width: `${(s.n / dist.total) * 100}%`, minWidth: s.key === "none" ? 8 : height >= 12 ? 6 : 4 }} /> : null))}
    </div>
  );
}

/**
 * The answer in words, above the bar (round 2): the share without remarks with its base, the units with a remark and the
 * units without a result.
 * Same counts and base as the table under it, so no new figure.
 */
export function DistSummary({ dist, size = "lead" }: { dist: Dist; size?: "lead" | "body" }) {
  const cls = size === "lead" ? "text-lead" : "text-body";
  const anm = dist.counts[2] + dist.counts[3] + dist.counts[4];
  if (!dist.rated) {
    return (
      <p className={cls} data-testid="dist-summary">
        {dist.total === 1 ? (
          <>
            Enheden (<span data-figure="sum-total">1</span>) har intet offentliggjort kontrolresultat.
          </>
        ) : (
          <>
            Ingen af de <span data-figure="sum-total">{num(dist.total)}</span> enheder har et offentliggjort kontrolresultat.
          </>
        )}
      </p>
    );
  }
  // Units without a result are named too: below 1024px the table is behind a toggle, and a missing value is shown as missing.
  return (
    <p className={cls} data-testid="dist-summary">
      <b data-figure="sum-share1">{pct(share(dist.counts[1], dist.rated))}</b> af de <span data-figure="sum-rated">{num(dist.rated)}</span> enheder
      med et resultat havde ingen anmærkninger ved seneste kontrol.{" "}
      <span data-figure="sum-remarks">{anm === 0 ? "Ingen" : num(anm)}</span> havde en anmærkning
      {anm ? (
        // Split by code (round 3), as on the chain rows: a fine or police report (code 4) is not folded into "en anmærkning".
        <span data-testid="sum-split">
          {" "}
          ({([2, 3, 4] as const)
            .filter((c) => dist.counts[c])
            .map((c) => `${num(dist.counts[c])} med kode\u00a0${c}`)
            .join(", ")}
          )
        </span>
      ) : null}
      .
      {dist.none ? (
        <>
          {" "}
          <span data-figure="sum-none">{num(dist.none)}</span> har intet offentliggjort resultat.
        </>
      ) : null}
    </p>
  );
}

/** The audit part of a distribution: table with counts and shares per code, the code 2/3 note and the n note. */
export function DistDetails({ dist, caption, wholesaleOnly = false }: { dist: Dist; caption: string; wholesaleOnly?: boolean }) {
  const codes: ResultCode[] = [1, 2, 3, 4];
  return (
    <>
      {/* Scrolls sideways only if it cannot fit (200 % text on a phone); at normal sizes it always fits. */}
      <div className="relative overflow-x-auto">
      <table className="w-full text-small">
        <caption className="mb-1 text-left text-small text-muted">{caption}</caption>
        {/* Header cells for screen readers only. The text is hidden inside each cell (v2 r2): an sr-only <thead> still laid
            out its cells and widened the table past the screen at 200 % text. */}
        <thead>
          <tr>
            <th scope="col" className="p-0"><span className="sr-only">Seneste resultat</span></th>
            <th scope="col" className="p-0"><span className="sr-only">Antal enheder</span></th>
            <th scope="col" className="p-0"><span className="sr-only">Andel af enheder med resultat</span></th>
          </tr>
        </thead>
        <tbody>
          {codes.map((c) => (
            <tr key={c} className="border-t border-rule">
              <th scope="row" className="py-2 pr-2 text-left font-normal">
                <span className="flex items-start gap-2">
                  <span className={`t-${"r" + c} bg-transparent`}>
                    <ResultGlyph code={c} size={18} />
                  </span>
                  <span data-figure={`label-${c}`}>{distributionText(c, wholesaleOnly)}</span>
                </span>
              </th>
              <td className="py-2 pl-2 text-right font-bold whitespace-nowrap tabular-nums" data-figure={`count-${c}`}>
                {num(dist.counts[c])}
              </td>
              <td className="py-2 pl-2 text-right whitespace-nowrap tabular-nums text-muted" data-figure={`share-${c}`}>
                {pct(share(dist.counts[c], dist.rated)) ?? "Ikke beregnet"}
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
      </div>
      {wholesaleOnly ? null : (
        // Round 2: "Resultatkode 2" next to code 4's full wording read as an unexplained gap. Same facts as /metode.
        <p className="text-small text-muted" data-testid="code-note">
          Resultatkode 2 og 3: for detailvirksomheder oplyser Fødevarestyrelsen ikke, hvilken af de tre smileys på findsmiley.dk koden
          svarer til. Ordlyden står i kontrolrapporten (<Link href="/metode#betyder">hvad resultaterne betyder</Link>).
        </p>
      )}
      <p className="text-small text-pretty text-muted">
        Andele er af de <span data-figure="rated">{num(dist.rated)}</span> enheder med et offentliggjort resultat (n). I&nbsp;alt{" "}
        <span data-figure="total">{num(dist.total)}</span> enheder.
      </p>
    </>
  );
}

export function Distribution({
  dist,
  caption,
  wholesaleOnly = false,
  summary,
  collapse = false,
}: {
  dist: Dist;
  caption: string;
  wholesaleOnly?: boolean;
  /** Lead the figure with the one-sentence answer (DistSummary) at this size. */
  summary?: "lead" | "body";
  /**
   * Below 1024px put the table and its notes behind a native toggle (all figures stay in the HTML), so the sentence, bar
   * and source line come first and the unit list follows sooner on phones. From 1024px the table is always open.
   */
  collapse?: boolean;
}) {
  const details = <DistDetails dist={dist} caption={caption} wholesaleOnly={wholesaleOnly} />;
  return (
    // Capped at 40rem (the form measure): in a wide column the counts would sit far from their labels.
    <figure className="grid max-w-[40rem] gap-3">
      {summary ? <DistSummary dist={dist} size={summary} /> : null}
      <DistBar dist={dist} />
      {collapse ? (
        <details className="more dist-more" data-testid="dist-more">
          <summary>
            <span>Antal og andele pr. resultat</span>
          </summary>
          <div className="grid gap-3">{details}</div>
        </details>
      ) : (
        details
      )}
    </figure>
  );
}

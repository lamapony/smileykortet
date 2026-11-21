import Link from "next/link";
import type { Dist } from "@/lib/types";
import { num, pct } from "@/lib/format";
import { share } from "@/lib/smiley-core.mjs";
import { manifest } from "@/lib/data";
import { ShareRows } from "./ShareRows";
import { DistBar, DistSummary } from "./Distribution";

/**
 * T8 (v2 round 1): the place and the whole country on one basis and one scale, so "better or worse than the country" is
 * seen, not reconstructed from two pages. Same share rule as everywhere (no remarks, of the units with a result, n shown);
 * the national figures are the home page's, from the same manifest.
 */
export function CompareNational({ label, dist }: { label: string; dist: Dist }) {
  const m = manifest();
  return (
    <ShareRows
      rows={[
        { key: "here", label, ...dist },
        { key: "dk", label: "Hele landet", total: m.rows.units, rated: m.rows.withResult, none: m.rows.withoutResult, counts: m.rows.latestCounts },
      ]}
      what={["enhed", "enheder"]}
      caption="Samme mål for begge: andel uden anmærkninger af enhederne med et offentliggjort resultat (n). Hele landet tæller også disse enheder med."
      legend="Område"
      testId="compare-row"
    />
  );
}

/** The country on the same basis, as one line under a result page's answer sentence (T8 in the first viewport). */
export function CountryLine() {
  const m = manifest();
  return (
    <p className="text-body" data-testid="country-line">
      Hele landet til sammenligning: <b data-figure="dk-share1">{pct(share(m.rows.latestCounts[1], m.rows.withResult))}</b> af{" "}
      <span data-figure="dk-rated">{num(m.rows.withResult)}</span>. <Link href="/metode#betyder">Hvad resultaterne betyder</Link>.
    </p>
  );
}

/**
 * The answer block of a result page header (v2 round 1): the sentence, the 12px bar over all units, and the country on the
 * same basis. The table with every count is the "Antal og andele pr. resultat" block in the evidence column.
 */
export function Answer({ dist }: { dist: Dist }) {
  return (
    <figure className="grid max-w-[40rem] gap-3" data-testid="answer">
      <DistSummary dist={dist} size="lead" />
      <DistBar dist={dist} />
      <CountryLine />
    </figure>
  );
}

import type { Dist } from "@/lib/types";
import { manifest } from "@/lib/data";
import { ShareRows } from "./ShareRows";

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
      caption="Sammenlignet med hele landet, på samme mål: andel uden anmærkninger af enhederne med et resultat."
      legend="Område"
      testId="compare-row"
    />
  );
}

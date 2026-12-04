import { areaLabel, type AreaSummary } from "@/lib/areas";
import { num, pct } from "@/lib/format";

type Props = {
  areas: AreaSummary[];
  nationalRemarkShare: number | null;
  nationalRemarks: number;
  nationalRated: number;
  unknownTotal: number;
  unknownRated: number;
};

/**
 * Static HTML comparison of remark share (codes 2, 3 and 4) across the nine Danish postcode areas.
 * Axis starts at 0 % and fits the group ceiling; bar widths use exact published counts and colour keeps the
 * site's fixed result-tone meaning (r2, r3, r4). Zero client JS required.
 */
export function AreaRemarksChart({
  areas,
  nationalRemarkShare,
  nationalRemarks,
  nationalRated,
  unknownTotal,
  unknownRated,
}: Props) {
  const exactShare = (remarks: number, rated: number) => (rated ? (remarks / rated) * 100 : 0);
  const nationalExact = exactShare(nationalRemarks, nationalRated);
  const maxPct = Math.max(nationalExact, ...areas.map((a) => exactShare(a.remarks, a.rated)));
  const scaleMax = Math.max(1, Math.ceil(maxPct));
  const nationalPos = nationalRated ? Math.min(100, (nationalExact / scaleMax) * 100) : null;
  const nationalLabel = pct(nationalRemarkShare) ?? "ikke beregnet";

  return (
    <figure className="grid gap-3" data-testid="area-remarks-chart">
      <figcaption className="text-small text-pretty text-muted">
        Andel med anmærkning (resultatkode 2, 3 eller 4) pr. postnummerområde. Skala 0&nbsp;% til {num(scaleMax)}&nbsp;%.
        {nationalPos != null && (
          <>
            {" "}
            Stiplet linje: hele landet ({nationalLabel}, {num(nationalRemarks)} af {num(nationalRated)}).
          </>
        )}
      </figcaption>

      <div className="grid gap-1">
        <div
          className="flex justify-between text-tiny tabular-nums text-muted sm:grid sm:grid-cols-[8.75rem_minmax(0,1fr)_10.75rem] sm:items-end sm:gap-3"
          aria-hidden="true"
        >
          <span className="hidden sm:inline">Område</span>
          <span className="flex w-full justify-between">
            <span>0&nbsp;%</span>
            <span>Hele landet: {nationalLabel}</span>
            <span>{num(scaleMax)}&nbsp;%</span>
          </span>
          <span className="hidden text-right sm:inline">Andel (n)</span>
        </div>

        <ol className="border-t border-rule">
          {areas.map((a) => {
            const label = areaLabel(a.area);
            const shareText = pct(a.remarkShare) ?? "Ikke beregnet";
            const w = (count: number) => (a.rated ? Math.min(100, (((count / a.rated) * 100) / scaleMax) * 100) : 0);
            const w2 = w(a.counts[2]);
            const w3 = w(a.counts[3]);
            const w4 = w(a.counts[4]);

            return (
              <li
                key={a.area}
                data-area={a.area}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-2 gap-y-1.5 border-b border-rule py-2 sm:grid-cols-[8.75rem_minmax(0,1fr)_10.75rem] sm:items-center sm:gap-3"
              >
                <span className="whitespace-nowrap text-small font-bold">{label}</span>

                <span className="whitespace-nowrap text-right text-small tabular-nums sm:order-3">
                  <span className="font-bold" data-figure="area-remark-share">
                    {shareText}
                  </span>
                  <span className="sr-only"> med anmærkning</span>{" "}
                  <span className="text-muted">
                    ({num(a.remarks)} af {num(a.rated)})
                  </span>
                </span>

                <div
                  className="relative col-span-2 h-3 w-full overflow-hidden rounded-sm border border-rule bg-surface sm:order-2 sm:col-span-1"
                  aria-hidden="true"
                >
                  <div className="flex h-full w-full">
                    {w2 > 0 && <span className="bar-r2 h-full" style={{ width: `${w2}%` }} />}
                    {w3 > 0 && <span className="bar-r3 h-full" style={{ width: `${w3}%` }} />}
                    {w4 > 0 && <span className="bar-r4 h-full" style={{ width: `${w4}%` }} />}
                  </div>
                  {nationalPos != null && (
                    <span
                      className="pointer-events-none absolute inset-y-0 border-l border-dashed border-ink/70"
                      style={{ left: `${nationalPos}%` }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-tiny text-muted" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5">
          <span className="bar-r2 inline-block h-2.5 w-2.5 rounded-xs" />
          Kode 2
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="bar-r3 inline-block h-2.5 w-2.5 rounded-xs" />
          Kode 3
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="bar-r4 inline-block h-2.5 w-2.5 rounded-xs" />
          Kode 4
        </span>
      </div>

      {unknownTotal > 0 && (
        <p className="text-small text-pretty text-muted">
          {num(unknownTotal)} {unknownTotal === 1 ? "enhed har" : "enheder har"} ukendt postnummer
          {unknownRated ? ` (heraf ${num(unknownRated)} med resultat)` : ""} og indgår ikke i områderne.
        </p>
      )}
    </figure>
  );
}

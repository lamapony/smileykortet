import Link from "next/link";
import type { Unit } from "@/lib/types";
import { date, num } from "@/lib/format";
import { tone, unitResultText } from "@/lib/labels";
import { ResultGlyph } from "./ResultGlyph";
import { ReportLink, ResultBlock } from "./ResultBlock";

type Props = {
  unit: Unit;
  showPostcode?: boolean;
  compact?: boolean;
  /** CVR -> units for chains (CVR with >= 10 units); a unit whose CVR is listed links to its chain page. */
  chains?: Record<string, number>;
};

/**
 * One unit: name, address, industry (with a link to the chain page when its CVR has one), current result with date,
 * then one line with the official report link and earlier results.
 */
export function UnitRow({ unit, showPostcode = true, compact = false, chains }: Props) {
  const earlier = compact ? [] : unit.inspections.slice(1).filter((i) => i.result != null || i.date != null);
  const chainUnits = !compact && unit.cvr ? chains?.[unit.cvr] : undefined;
  return (
    <li className="row" data-unit-id={unit.id} data-testid="unit">
      <div className="info">
        <h3>{unit.name}</h3>
        <p className="meta">
          {unit.address}
          {showPostcode ? `, ${unit.postcode} ${unit.city}` : ""}
        </p>
        {compact ? null : (
          <p className="meta">
            {unit.industry}
            {chainUnits ? (
              <>
                {" · "}
                {/* On the industry line so the action line stays one line. py-1 gives a >= 24px target without
                    changing the line height. No prefetch: a list can hold many chain links. */}
                <Link href={`/kaede/${unit.cvr}`} prefetch={false} className="py-1" data-testid="chain-link">
                  Samme CVR: {num(chainUnits)} enheder
                  <span className="sr-only"> (CVR {unit.cvr}, se alle enhedernes resultater)</span>
                </Link>
              </>
            ) : null}
          </p>
        )}
      </div>
      <div className="block-area">
        <ResultBlock inspection={unit.inspections[0]} type={unit.type} />
      </div>
      <div className="actions">
        <ReportLink url={unit.url} name={unit.name} />
        {earlier.length > 0 && (
          <>
            {/* The list is a sibling, shown by `.more[open] ~ .earlier`, so opening it never moves the toggle. */}
            <details className="more">
              <summary>
                <span>
                  Tidligere<span className="sr-only"> kontroller</span> ({earlier.length})
                </span>
              </summary>
            </details>
            <ul className="earlier meta" aria-label="Tidligere kontroller">
              {earlier.map((i, k) => (
                <li key={k}>
                  <span className={`t-${tone(i.result)} bg-transparent`}>
                    <ResultGlyph code={i.result} size={16} />
                  </span>
                  <span>
                    {date(i.date) ?? "Ingen dato"}: {unitResultText(i.result, unit.type)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </li>
  );
}

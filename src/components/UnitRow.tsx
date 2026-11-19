import type { Unit } from "@/lib/types";
import { date } from "@/lib/format";
import { unitResultText } from "@/lib/labels";
import { ReportLink, ResultBlock } from "./ResultBlock";

/** One unit: name, address, current result with date, then one line with the official report link and earlier results. */
export function UnitRow({ unit, showPostcode = true, compact = false }: { unit: Unit; showPostcode?: boolean; compact?: boolean }) {
  const earlier = compact ? [] : unit.inspections.slice(1).filter((i) => i.result != null || i.date != null);
  return (
    <li className="row" data-unit-id={unit.id} data-testid="unit">
      <div className="info">
        <h3>{unit.name}</h3>
        <p className="meta">
          {unit.address}
          {showPostcode ? `, ${unit.postcode} ${unit.city}` : ""}
        </p>
        {compact ? null : <p className="meta">{unit.industry}</p>}
      </div>
      <div className="block-area">
        <ResultBlock inspection={unit.inspections[0]} type={unit.type} />
      </div>
      <div className="actions">
        <ReportLink url={unit.url} name={unit.name} />
        {earlier.length > 0 && (
          <details className="more">
            <summary>
              <span>
                Tidligere<span className="sr-only"> kontroller</span> ({earlier.length})
              </span>
            </summary>
            <ul className="meta">
              {earlier.map((i, k) => (
                <li key={k}>
                  {date(i.date) ?? "Ingen dato"}: {unitResultText(i.result, unit.type)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </li>
  );
}

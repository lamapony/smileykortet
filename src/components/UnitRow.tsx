import type { Unit } from "@/lib/types";
import { date } from "@/lib/format";
import { resultText } from "@/lib/labels";
import { ReportLink, ResultBlock } from "./ResultBlock";

/** One unit: name, address, current result with date, earlier results, official report link. */
export function UnitRow({ unit, showPostcode = true, compact = false }: { unit: Unit; showPostcode?: boolean; compact?: boolean }) {
  const earlier = compact ? [] : unit.inspections.slice(1).filter((i) => i.result != null || i.date != null);
  return (
    <li className="row" data-unit-id={unit.id} data-testid="unit">
      <div>
        <h3>{unit.name}</h3>
        <p className="meta">
          {unit.address}
          {showPostcode ? `, ${unit.postcode} ${unit.city}` : ""}
          {compact ? "" : <><br />{unit.industry}</>}
        </p>
        {earlier.length > 0 && (
          <details className="meta">
            <summary className="tap cursor-pointer">Tidligere kontroller ({earlier.length})</summary>
            <ul>
              {earlier.map((i, k) => (
                <li key={k}>
                  {date(i.date) ?? "Ingen dato"}: {resultText(i.result)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className="grid content-start gap-1">
        <ResultBlock inspection={unit.inspections[0]} />
        <ReportLink url={unit.url} name={unit.name} />
      </div>
    </li>
  );
}

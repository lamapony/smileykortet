import type { Inspection, Unit } from "@/lib/types";
import { date } from "@/lib/format";
import { tone, unitResultText } from "@/lib/labels";
import { ResultGlyph } from "./ResultGlyph";
import { ReportLink, ResultBlock } from "./ResultBlock";
import { PostcodeLink } from "./PostcodeLink";

/**
 * One unit: name, address, current result with date, then one line with the official report link and earlier results.
 * `compact` (the 30-day remarks on a postcode page) drops the industry line but keeps "Tidligere (n)": next to a fresh
 * remark, the earlier results are what tell a first remark from a repeat.
 */
export function UnitRow({ unit, showPostcode = true, compact = false }: { unit: Unit; showPostcode?: boolean; compact?: boolean }) {
  const earlier = unit.inspections.slice(1).filter((i) => i.result != null || i.date != null);
  return (
    <li className="row" data-unit-id={unit.id} data-testid="unit">
      <div className="info">
        <h3>{unit.name}</h3>
        <p className="meta">
          {unit.address}
          {showPostcode ? (
            <>
              , <PostcodeLink postcode={unit.postcode} city={unit.city} />
            </>
          ) : null}
        </p>
        {compact ? null : <p className="meta">{unit.industry}</p>}
      </div>
      <div className="block-area">
        <ResultBlock inspection={unit.inspections[0]} type={unit.type} />
      </div>
      <div className="actions">
        <ReportLink url={unit.url} name={unit.name} />
        <EarlierResults earlier={earlier} type={unit.type} />
      </div>
    </li>
  );
}

/**
 * "Tidligere (n)" and the earlier results, for the `.actions` line of a `.row`. Shared by the unit lists and the /seneste
 * feed, so a remark reads as a first or a repeat in both. Renders nothing when there is no earlier inspection.
 */
export function EarlierResults({ earlier, type }: { earlier: Inspection[]; type: string }) {
  if (earlier.length === 0) return null;
  return (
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
              {date(i.date) ?? "Ingen dato"}: {unitResultText(i.result, type)}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

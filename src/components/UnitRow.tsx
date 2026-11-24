import type { Unit } from "@/lib/types";
import { date } from "@/lib/format";
import { tone, unitResultText } from "@/lib/labels";
import { ResultGlyph } from "./ResultGlyph";
import { ReportLink, ResultBlock } from "./ResultBlock";

export const unitAnchor = (id: string) => `enhed-${id}`;
/**
 * The unit's own address: its row in the full list on its postcode page (UnitList pages there and highlights it). Null
 * for the few rows whose postcode is not 4 digits: they have no postcode page.
 */
export const unitHref = (postcode: string, id: string) => (/^\d{4}$/.test(postcode) ? `/postnummer/${postcode}#${unitAnchor(id)}` : null);

/** The unit name, as a link to its row when it has one. Plain <a>: on the postcode page itself this is an in-page jump. */
export function UnitName({ name, postcode, id }: { name: string; postcode: string; id: string }) {
  const href = unitHref(postcode, id);
  return (
    <h3>
      {href ? (
        <a href={href} data-testid="unit-link">
          {name}
        </a>
      ) : (
        name
      )}
    </h3>
  );
}

type Props = {
  unit: Unit;
  showPostcode?: boolean;
  compact?: boolean;
  /** Set only in the full list (UnitList), so a page with a second, compact copy of a unit has one element per id. */
  anchor?: boolean;
  /** This row is the one the URL hash points to. */
  target?: boolean;
};

/** One unit: name, address, current result with date, then one line with the official report link and earlier results. */
export function UnitRow({ unit, showPostcode = true, compact = false, anchor = false, target = false }: Props) {
  const earlier = compact ? [] : unit.inspections.slice(1).filter((i) => i.result != null || i.date != null);
  return (
    <li
      className={target ? "row is-target" : "row"}
      id={anchor ? unitAnchor(unit.id) : undefined}
      tabIndex={target ? -1 : undefined}
      aria-current={target ? "true" : undefined}
      data-unit-id={unit.id}
      data-testid="unit"
    >
      <div className="info">
        <UnitName name={unit.name} postcode={unit.postcode} id={unit.id} />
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

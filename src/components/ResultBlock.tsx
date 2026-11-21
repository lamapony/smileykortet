import type { ResultCode } from "@/lib/constants";
import type { Inspection } from "@/lib/types";
import { tone, unitResultText, wordingVerified } from "@/lib/labels";
import { date } from "@/lib/format";
import { ResultGlyph } from "./ResultGlyph";

/**
 * The current result as published: glyph + official wording + inspection date. `type` is the unit's Virksomhedstype;
 * retail codes 2 and 3 show the number only (see unitResultText) with a pointer to the report.
 */
export function ResultBlock({ inspection, type }: { inspection: Inspection | undefined; type: string }) {
  const code = (inspection?.result ?? null) as ResultCode | null;
  const d = date(inspection?.date);
  return (
    // Text and date are wrapping items (round 2): "Ingen anmærkninger  Kontrol 09.09.2026" fits one line in a full-width
    // block on a phone; long wording pushes the date to its own line. The retail note always takes a line of its own.
    <p className={`rb t-${tone(code)}`} data-testid="result">
      <ResultGlyph code={code} />
      <span className="rb-text">
        <b data-figure="result" data-code={code ?? ""}>
          {unitResultText(code, type)}
        </b>
        {/* Spaces between the flex items: not rendered in a flex box, but keep the words apart for screen readers and copy. */}{" "}
        {code && !wordingVerified(code, type) ? <span data-testid="wording-note" className="rb-note">Ordlyden står i kontrolrapporten</span> : null}{" "}
        {d ? (
          <span className="rb-date">
            Kontrol <span data-figure="date">{d}</span>
          </span>
        ) : null}
      </span>
    </p>
  );
}

export function ReportLink({ url, name }: { url: string; name: string }) {
  return (
    <a href={url} className="rl" rel="noopener noreferrer" target="_blank" data-testid="report-link">
      Kontrolrapport på findsmiley.dk<span className="sr-only"> for {name} (åbner i nyt vindue)</span>
    </a>
  );
}

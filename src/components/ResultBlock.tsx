import { OLD_RESULT_YEARS, type ResultCode } from "@/lib/constants";
import type { Inspection } from "@/lib/types";
import { tone, unitResultText, wordingVerified } from "@/lib/labels";
import { ageNote, date } from "@/lib/format";
import { FETCH_DATE } from "@/lib/client-data";
import { ResultGlyph } from "./ResultGlyph";

/**
 * The current result as published: glyph + official wording + inspection date. `type` is the unit's Virksomhedstype;
 * retail codes 2 and 3 show the number only (see unitResultText) with a pointer to the report. A date at least
 * OLD_RESULT_YEARS before the fetch date (`asOf`) also says how old it is, so an old result does not read as current.
 */
export function ResultBlock({ inspection, type, asOf = FETCH_DATE }: { inspection: Inspection | undefined; type: string; asOf?: string }) {
  const code = (inspection?.result ?? null) as ResultCode | null;
  const d = date(inspection?.date);
  const age = d ? ageNote(inspection?.date, asOf, OLD_RESULT_YEARS) : null;
  return (
    <p className={`rb t-${tone(code)}`} data-testid="result">
      <ResultGlyph code={code} />
      <span>
        <b data-figure="result" data-code={code ?? ""}>
          {unitResultText(code, type)}
        </b>
        {code && !wordingVerified(code, type) ? (
          <>
            <br />
            <span data-testid="wording-note">Ordlyden står i kontrolrapporten</span>
          </>
        ) : null}
        {d ? (
          <>
            <br />
            Kontrol <span data-figure="date">{d}</span>
            {age ? (
              <>
                , <span data-figure="age" className="whitespace-nowrap">{age}</span>
              </>
            ) : null}
          </>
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

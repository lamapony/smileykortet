import type { ResultCode } from "@/lib/constants";
import type { Inspection } from "@/lib/types";
import { noResultReason, tone, unitResultText, wordingVerified } from "@/lib/labels";
import { date } from "@/lib/format";
import { ResultGlyph } from "./ResultGlyph";

/** Where the codes are explained, incl. why retail codes 2 and 3 have no wording here (metode, section "betyder"). */
export const CODES_HELP = "/metode#betyder";

/**
 * The current result as published: glyph + official wording + inspection date. `type` is the unit's Virksomhedstype;
 * retail codes 2 and 3 show the number only (see unitResultText) with a pointer to the report.
 */
export function ResultBlock({ inspection, type }: { inspection: Inspection | undefined; type: string }) {
  const code = (inspection?.result ?? null) as ResultCode | null;
  const d = date(inspection?.date);
  const reason = !code && !d ? noResultReason(type) : null;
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
            <span data-testid="wording-note">
              Ordlyden står i kontrolrapporten.{" "}
              <a href={CODES_HELP} data-testid="codes-link">
                Hvad betyder kode {code}?
              </a>
            </span>
          </>
        ) : null}
        {d ? (
          <>
            <br />
            Kontrol <span data-figure="date">{d}</span>
          </>
        ) : null}
        {/* No result and no inspection date: say why, in findsmiley.dk's words for this unit type, instead of leaving a
            bare "nothing". With a date the sentence ("not yet inspected") could contradict the row, so it is left out. */}
        {reason ? (
          <>
            <br />
            <span className="text-muted" data-testid="no-result-reason">
              {reason} (findsmiley.dk).
            </span>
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

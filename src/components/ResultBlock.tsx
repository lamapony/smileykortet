import type { ResultCode } from "@/lib/constants";
import type { Inspection } from "@/lib/types";
import { resultText, tone } from "@/lib/labels";
import { date } from "@/lib/format";
import { ResultGlyph } from "./ResultGlyph";

/** The current result as published: glyph + official wording + inspection date. */
export function ResultBlock({ inspection }: { inspection: Inspection | undefined }) {
  const code = (inspection?.result ?? null) as ResultCode | null;
  const d = date(inspection?.date);
  return (
    <p className={`rb t-${tone(code)}`} data-testid="result">
      <ResultGlyph code={code} />
      <span>
        <b data-figure="result" data-code={code ?? ""}>
          {resultText(code)}
        </b>
        <br />
        {d ? (
          <>
            Kontrol <span data-figure="date">{d}</span>
          </>
        ) : (
          <span data-figure="date">Ingen kontroldato offentliggjort</span>
        )}
      </span>
    </p>
  );
}

export function ReportLink({ url, name }: { url: string; name: string }) {
  return (
    <a href={url} className="rl" rel="noopener noreferrer" target="_blank" data-testid="report-link">
      Se kontrolrapporten på findsmiley.dk<span className="sr-only"> for {name} (åbner i nyt vindue)</span>
    </a>
  );
}

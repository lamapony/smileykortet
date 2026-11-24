import { manifest } from "@/lib/data";
import { dateTime } from "@/lib/format";
import { SOURCE } from "@/lib/constants";
import { DataAge } from "./DataAge";

/**
 * Source line for every block that shows a figure or a result (server component; reads data/manifest.json).
 * The full variant (once per page) adds the file's Last-Modified and the "may have changed" note; the short variant
 * keeps publisher, dataset link and fetch date. The full variant also says how many days old the data are once a weekly
 * refresh has been missed (DataAge).
 */
export function SourceLine({ extra, short = false }: { extra?: string; short?: boolean }) {
  const m = manifest();
  return (
    <div className="mt-4 border-t border-rule pt-3">
      <p className="max-w-[68ch] text-small text-pretty text-muted" data-testid="source">
        Kilde: Fødevarestyrelsen,{" "}
        <a href={SOURCE.page} target="_blank" rel="noopener noreferrer">
          Smileydata
        </a>
        {extra ? `, ${extra}` : ""}. Data hentet <span data-testid="fetched">{dateTime(m.fetchedAt)}</span>
        {short ? (
          "."
        ) : (
          <>
            , filen sidst ændret {dateTime(m.source.lastModified)}.
            <DataAge fetchDate={m.fetchDate} /> Resultater kan være ændret siden; den officielle kilde er{" "}
            <a href={SOURCE.official} target="_blank" rel="noopener noreferrer">
              findsmiley.dk
            </a>
            .
          </>
        )}
      </p>
    </div>
  );
}

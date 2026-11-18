import { manifest } from "@/lib/data";
import { dateTime } from "@/lib/format";
import { SOURCE } from "@/lib/constants";

/** Source line for every block that shows a figure or a result (server component; reads data/manifest.json). */
export function SourceLine({ extra }: { extra?: string }) {
  const m = manifest();
  return (
    <p className="mt-4 border-t border-rule pt-3 text-small text-muted" data-testid="source">
      Kilde: Fødevarestyrelsen,{" "}
      <a href={SOURCE.page} target="_blank" rel="noopener noreferrer">
        Smileydata
      </a>
      {extra ? `, ${extra}` : ""}. Data hentet <span data-testid="fetched">{dateTime(m.fetchedAt)}</span>, filen sidst ændret{" "}
      {dateTime(m.source.lastModified)}. Resultater kan være ændret siden; den officielle kilde er{" "}
      <a href={SOURCE.official} target="_blank" rel="noopener noreferrer">
        findsmiley.dk
      </a>
      .
    </p>
  );
}

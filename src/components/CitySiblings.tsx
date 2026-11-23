import Link from "next/link";
import type { PostcodeEntry } from "@/lib/types";
import type { CitySiblings as Town } from "@/lib/siblings";
import { num } from "@/lib/format";
import { SourceLine } from "./SourceLine";

function Item({ p }: { p: PostcodeEntry }) {
  return (
    <li>
      <Link href={`/postnummer/${p.postcode}`} className="tap w-full flex-wrap gap-x-2 text-body" data-testid="sibling">
        <span className="font-bold">{p.postcode}</span>
        <span className="text-small text-muted">{p.units === 1 ? "1 enhed" : `${num(p.units)} enheder`}</span>
      </Link>
    </li>
  );
}

const grid = "grid grid-cols-2 gap-x-4 sm:grid-cols-3";

/**
 * Other postcodes with the same town name. København K is split over 189 postcodes, many with only a few units, so a
 * reader who lands on one of them needs a way to the rest of the town. Postcode order, no ranking.
 */
export function CitySiblings({ town }: { town: Town }) {
  const rest = town.others.length > town.nearest.length;
  return (
    <section aria-labelledby="by-titel" id="by" className="grid scroll-mt-4 gap-3" data-testid="town">
      <h2 id="by-titel" className="text-title font-bold">
        Andre postnumre i {town.city}
      </h2>
      <p className="text-small text-muted">
        {rest ? "De nærmeste postnumre" : town.others.length === 1 ? "Det andet postnummer" : "De andre postnumre"} med bynavnet{" "}
        {town.city}. Hvert postnummer har sin egen side med alle enheder.
      </p>
      <ul className={grid} aria-label={`Nærmeste postnumre i ${town.city}`}>
        {town.nearest.map((p) => (
          <Item key={p.postcode} p={p} />
        ))}
      </ul>
      {rest && (
        <details className="more">
          <summary>
            Alle {num(town.others.length)} andre postnumre i {town.city}
          </summary>
          <ul className={grid} aria-label={`Alle andre postnumre i ${town.city}`}>
            {town.others.map((p) => (
              <Item key={p.postcode} p={p} />
            ))}
          </ul>
        </details>
      )}
      <SourceLine extra={`postnumre med bynavnet ${town.city}`} short />
    </section>
  );
}

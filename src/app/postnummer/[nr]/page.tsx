import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { DistBar, DistDetails, DistSummary } from "@/components/Distribution";
import { CompareNational } from "@/components/CompareNational";
import { SourceLine } from "@/components/SourceLine";
import { UnitList } from "@/components/UnitList";
import { UnitRow } from "@/components/UnitRow";
import { manifest, postcode, postcodeDist, postcodes, unitsIn } from "@/lib/data";
import { recentRemarks } from "@/lib/smiley-core.mjs";
import { date, num } from "@/lib/format";
import { isWholesaleOnly } from "@/lib/labels";
import { PAGE_SIZE, RECENT_DAYS } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const dynamicParams = false;
export const generateStaticParams = () => postcodes().map((p) => ({ nr: p.postcode }));

type Params = { params: Promise<{ nr: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { nr } = await params;
  const p = postcode(nr);
  if (!p) return {};
  return pageMeta({
    title: `Smiley og fødevarekontrol i ${p.postcode} ${p.city}`,
    description: `Seneste kontrolresultat for ${num(p.units)} fødevarevirksomheder i ${p.postcode} ${p.city}: fordeling, seneste anmærkninger og link til hver officielle kontrolrapport.`,
    path: `/postnummer/${p.postcode}`,
  });
}

/** Remarks shown before "Vis alle": enough for most postcodes (median is under 5), short enough on a phone. */
const RECENT_SHOWN = 5;

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

export default async function PostcodePage({ params }: Params) {
  const { nr } = await params;
  const p = postcode(nr);
  if (!p) notFound();
  const units = unitsIn(nr) as Unit[];
  const m = manifest();
  const recent = recentRemarks(units, m.fetchDate, RECENT_DAYS) as Unit[];
  const first = [...units].sort(byName).slice(0, PAGE_SIZE);
  const dist = postcodeDist(p);
  const remarks = dist.counts[2] + dist.counts[3] + dist.counts[4];
  return (
    <Page>
      {/* v2 round 1, variant A ("finder first"): the answer sits in the header, the finder comes right after it, and the
          evidence (table, comparison, recent remarks) is the side column from 1024px and follows the list on phones. */}
      <header className="grid max-w-[44rem] gap-3">
        <p className="flex flex-wrap gap-x-6 text-small text-muted">
          <span>
            <Link href="/" className="tap">Forside</Link> / Postnummer
          </span>
          <Link href="/#soeg" className="tap">
            Søg et andet postnummer
          </Link>
        </p>
        <h1 className="text-display font-bold lg:text-[2.5rem] lg:leading-[2.875rem]">
          {p.postcode} {p.city}
        </h1>
        <p className="-mt-2 text-body text-muted">
          <span data-figure="units">{num(p.units)}</span> fødevarevirksomheder i Fødevarestyrelsens smileydata.
        </p>
        <DistSummary dist={dist} size="lead" />
        <div className="max-w-[40rem]">
          <DistBar dist={dist} />
        </div>
        <p className="text-body">
          {remarks ? (
            <a href="#seneste" className="tap">
              {recent.length ? `${num(recent.length)} af dem fik anmærkningen de seneste ${RECENT_DAYS} dage` : `Ingen af dem fik anmærkningen de seneste ${RECENT_DAYS} dage`}
            </a>
          ) : (
            <a href="#seneste" className="tap">Anmærkninger de seneste {RECENT_DAYS} dage</a>
          )}
        </p>
      </header>

      <div className="pa-grid mt-6">
        <section aria-labelledby="alle-titel" id="alle" className="grid min-w-0 scroll-mt-4 content-start gap-3 [grid-area:units]">
          <h2 id="alle-titel" className="text-title font-bold">
            Find et sted i {p.postcode}
          </h2>
          <UnitList src={`/data/pc/${p.postcode}.json`} kind="shard" initial={first} total={p.units} showPostcode={false} industryFilter />
          <SourceLine extra={`postnummer ${p.postcode}`} short />
        </section>

        <div className="grid content-start gap-10 [grid-area:side] lg:border-l lg:border-rule lg:pl-8">
          <section aria-labelledby="seneste-titel" id="seneste" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="seneste-titel" className="text-title font-bold">
              Anmærkninger de seneste {RECENT_DAYS} dage
            </h2>
            {recent.length ? (
              <>
                <p className="text-small text-muted">
                  Kontroller fra {RECENT_DAYS} dage op til {date(m.fetchDate)} med resultat 2, 3 eller 4. Nyeste først.
                </p>
                <ul className="border-t border-rule" data-testid="recent-list">
                  {recent.slice(0, RECENT_SHOWN).map((u) => (
                    <UnitRow key={u.id} unit={u} showPostcode={false} compact />
                  ))}
                </ul>
                {recent.length > RECENT_SHOWN && (
                  <details className="more-list">
                    <summary className="btn justify-self-start">Vis alle {num(recent.length)} med anmærkning</summary>
                    <ul data-testid="recent-rest">
                      {recent.slice(RECENT_SHOWN).map((u) => (
                        <UnitRow key={u.id} unit={u} showPostcode={false} compact />
                      ))}
                    </ul>
                  </details>
                )}
              </>
            ) : (
              <p className="text-body text-muted" data-testid="no-recent">
                Ingen kontroller med anmærkninger i {p.postcode} de seneste {RECENT_DAYS} dage (til og med {date(m.fetchDate)}).
              </p>
            )}
            <SourceLine extra={`postnummer ${p.postcode}`} short />
          </section>

          <section aria-labelledby="fordeling" id="fordeling" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="fordeling" className="text-title font-bold">
              Antal og andele pr. resultat
            </h2>
            <CompareNational label={`${p.postcode} ${p.city}`} dist={dist} />
            <div className="grid gap-3">
              <DistDetails dist={dist} caption={`Alle enheder i ${p.postcode}, efter seneste offentliggjorte resultat`} wholesaleOnly={isWholesaleOnly(units)} />
            </div>
            <SourceLine extra={`postnummer ${p.postcode}`} />
          </section>
        </div>
      </div>
    </Page>
  );
}

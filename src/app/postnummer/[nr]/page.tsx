import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { DistDetails } from "@/components/Distribution";
import { Answer, CompareNational } from "@/components/CompareNational";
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
  // v2 r2: when there is nothing recent the line says so in place (it used to jump to a section that only said "Ingen").
  // Below 1024px a link that says it leads to the names; from 1024px the names are on screen, so plain text.
  const recentPlain =
    remarks === 0
      ? `Ingen anmærkninger de seneste ${RECENT_DAYS} dage`
      : remarks === 1
        ? recent.length
          ? `Anmærkningen er fra de seneste ${RECENT_DAYS} dage`
          : `Anmærkningen er ældre end ${RECENT_DAYS} dage`
        : `${recent.length ? num(recent.length) : "Ingen"} af de ${num(remarks)} med anmærkning fik den de seneste ${RECENT_DAYS} dage`;
  const recentLink =
    remarks === 1 ? `Se anmærkningen fra de seneste ${RECENT_DAYS} dage` : `Se de ${num(recent.length)} af de ${num(remarks)} med anmærkning de seneste ${RECENT_DAYS} dage`;
  return (
    <Page>
      {/* v2 round 1, variant A ("finder first"): the answer sits in the header, the finder comes right after it, and the
          evidence (table, comparison, recent remarks) is the side column from 1024px and follows the list on phones. */}
      <div className="result-grid">
      <header className="grid max-w-[44rem] content-start gap-3 [grid-area:head]">
        {/* Short crumb (v2 r2): at 320px "Søg et andet postnummer" no longer takes a row of its own. */}
        <p className="flex flex-wrap gap-x-4 text-small text-muted">
          <span>
            <Link href="/" className="tap">Forside</Link> / {p.postcode}
          </span>
          <Link href="/#soeg" className="tap">
            Søg et andet postnummer
          </Link>
        </p>
        <h1 className="h1">
          {p.postcode} {p.city}
        </h1>
        <p className="-mt-2 text-body text-muted">
          <span data-figure="units">{num(p.units)}</span> {p.units === 1 ? "enhed" : "enheder"} i smileydata.
        </p>
        <Answer dist={dist} />
        {/* A jump link below 1024px; from 1024px the recent remarks already start at the top of the right column, so the
            same sentence is plain text there (v2 r2: a link that scrolled nowhere). */}
        <p className="-mt-2 text-body">
          {recent.length ? (
            <>
              <a href="#seneste" className="tap lg:hidden" data-testid="recent-jump">
                {recentLink}
              </a>
              <span className="hidden lg:inline">{recentPlain}.</span>
            </>
          ) : (
            <span data-testid="recent-jump">{recentPlain}.</span>
          )}
        </p>
        <SourceLine extra={`postnummer ${p.postcode}`} short bare />
      </header>

        <section aria-labelledby="alle-titel" id="alle" className="grid min-w-0 max-w-[40rem] scroll-mt-4 content-start gap-3 [grid-area:units]">
          <UnitList src={`/data/pc/${p.postcode}.json`} kind="shard" initial={first} total={p.units} showPostcode={false} industryFilter heading={{ id: "alle-titel", text: `Find et sted i ${p.postcode}` }} />
          <SourceLine extra={`postnummer ${p.postcode}`} short />
        </section>

        <div className="rg-side grid content-start gap-10 [grid-area:side]">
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
                    {/* Stays in place when open, label flips (v2 r2: a hidden summary dropped keyboard focus to the page top). */}
                    <summary className="btn justify-self-start">
                      <span className="if-closed">Vis alle {num(recent.length)} med anmærkning</span>
                      <span className="if-open">Skjul de {num(recent.length - RECENT_SHOWN)} ældre</span>
                    </summary>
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

          <section aria-labelledby="vs-landet" id="vs-landet-sek" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="vs-landet" className="text-title font-bold">
              Sammenlignet med hele landet
            </h2>
            <CompareNational label={`${p.postcode} ${p.city}`} dist={dist} />
            <SourceLine extra={`postnummer ${p.postcode}`} short />
          </section>
          <section aria-labelledby="fordeling" id="tal" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="fordeling" className="text-title font-bold">
              Antal og andele pr. resultat
            </h2>
            <div className="grid gap-3">
              <figure className="grid gap-3" data-testid="dist-table">
                <DistDetails dist={dist} caption={`Alle enheder i ${p.postcode}, efter seneste offentliggjorte resultat`} wholesaleOnly={isWholesaleOnly(units)} />
              </figure>
            </div>
            <SourceLine extra={`postnummer ${p.postcode}`} />
          </section>
        </div>
      </div>
    </Page>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { Distribution } from "@/components/Distribution";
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
  return (
    <Page>
      <header className="grid max-w-[40rem] gap-2">
        <p className="text-small text-muted">
          <Link href="/" className="tap">Forside</Link> / Postnummer
        </p>
        <h1 className="text-display font-bold lg:text-[2.5rem] lg:leading-[2.875rem]">
          {p.postcode} {p.city}
        </h1>
        <p className="text-lead text-muted">
          <span data-figure="units">{num(p.units)}</span> fødevarevirksomheder i Fødevarestyrelsens smileydata.
        </p>
        <p>
          <a href="#alle" className="tap font-bold">
            Find en enhed blandt de {num(p.units)}
          </a>
        </p>
      </header>

      <div className="mt-8 grid max-w-[40rem] gap-10 lg:max-w-none lg:grid-cols-[420px_minmax(0,1fr)] lg:gap-12">
        <section aria-labelledby="fordeling" className="grid content-start gap-3 lg:sticky lg:top-6 lg:self-start">
          <h2 id="fordeling" className="text-title font-bold">
            Seneste kontrolresultat
          </h2>
          <Distribution dist={postcodeDist(p)} caption={`Alle enheder i ${p.postcode}, efter seneste offentliggjorte resultat`} wholesaleOnly={isWholesaleOnly(units)} />
          <SourceLine extra={`postnummer ${p.postcode}`} />
        </section>

        <div className="grid content-start gap-10">
          <section aria-labelledby="seneste" className="grid gap-3">
            <h2 id="seneste" className="text-title font-bold">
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
                {/* The newest few first; the rest behind a native toggle (no JS), so the full list of units is not pushed
                    two screens down on phones. Nothing is dropped: all rows are in the HTML. */}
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

          <section aria-labelledby="alle-titel" id="alle" className="grid scroll-mt-4 gap-3">
            <h2 id="alle-titel" className="text-title font-bold">
              Alle enheder i {p.postcode}
            </h2>
            <UnitList src={`/data/pc/${p.postcode}.json`} kind="shard" initial={first} total={p.units} showPostcode={false} />
            <SourceLine extra={`postnummer ${p.postcode}`} short />
          </section>
        </div>
      </div>
    </Page>
  );
}

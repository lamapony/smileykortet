import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { openGraph } from "@/lib/seo";
import { Distribution } from "@/components/Distribution";
import { SourceLine } from "@/components/SourceLine";
import { UnitList } from "@/components/UnitList";
import { UnitRow } from "@/components/UnitRow";
import { manifest, postcode, postcodeDist, postcodes, unitsIn } from "@/lib/data";
import { recentRemarks } from "@/lib/smiley-core.mjs";
import { longDate, num, plural } from "@/lib/format";
import { isWholesaleOnly } from "@/lib/labels";
import { PAGE_SIZE, RECENT_DAYS, SMALL_POSTCODE_UNITS } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const dynamicParams = false;
export const generateStaticParams = () => postcodes().map((p) => ({ nr: p.postcode }));

type Params = { params: Promise<{ nr: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { nr } = await params;
  const p = postcode(nr);
  if (!p) return {};
  const title = `Smiley og fødevarekontrol i ${p.postcode} ${p.city}`;
  return {
    title,
    description: `Seneste kontrolresultat for ${plural(p.units, "fødevarevirksomhed", "fødevarevirksomheder")} i ${p.postcode} ${p.city}: fordeling, seneste anmærkninger og link til hver officielle kontrolrapport.`,
    alternates: { canonical: `/postnummer/${p.postcode}` },
    openGraph: openGraph(title, `/postnummer/${p.postcode}`),
  };
}

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

export default async function PostcodePage({ params }: Params) {
  const { nr } = await params;
  const p = postcode(nr);
  if (!p) notFound();
  const units = unitsIn(nr) as Unit[];
  const m = manifest();
  const recent = recentRemarks(units, m.fetchDate, RECENT_DAYS) as Unit[];
  const sorted = [...units].sort(byName);
  // Small postcodes (236 of 958 pages in the 18.11.2026 data) list their units first and skip the filter.
  const small = p.units <= SMALL_POSTCODE_UNITS;
  return (
    <Page>
      <header className="grid max-w-[44rem] gap-2">
        <p className="text-small text-muted">
          <Link href="/" className="tap">Forside</Link> / Postnummer
        </p>
        <h1 className="text-display font-bold lg:text-[2.5rem] lg:leading-[2.875rem]">
          {p.postcode} {p.city}
        </h1>
        <p className="text-lead text-muted">
          <span data-figure="units">{num(p.units)}</span> {p.units === 1 ? "fødevarevirksomhed" : "fødevarevirksomheder"} i Fødevarestyrelsens
          smileydata.
        </p>
        {small ? null : (
          <p>
            <a href="#alle" className="tap font-bold">
              Find en enhed blandt de {num(p.units)}
            </a>
          </p>
        )}
      </header>

      {small && (
        <section aria-labelledby="alle-titel" id="alle" className="mt-8 grid max-w-[44rem] scroll-mt-4 gap-3" data-testid="small-list">
          <h2 id="alle-titel" className="text-title font-bold">
            {p.units === 1 ? `Enheden i ${p.postcode}` : `Alle ${plural(p.units, "enhed", "enheder")} i ${p.postcode}`}
          </h2>
          <ul className="border-t border-rule" data-testid="unit-list">
            {sorted.map((u) => (
              <UnitRow key={u.id} unit={u} showPostcode={false} />
            ))}
          </ul>
          <SourceLine extra={`postnummer ${p.postcode}`} short />
        </section>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[420px_minmax(0,1fr)] lg:gap-12">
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
                  Kontroller fra {RECENT_DAYS} dage op til {longDate(m.fetchDate)} med resultat 2, 3 eller 4. Nyeste først.
                </p>
                <ul className="border-t border-rule">
                  {recent.map((u) => (
                    <UnitRow key={u.id} unit={u} showPostcode={false} compact />
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-body text-muted" data-testid="no-recent">
                Ingen kontroller med anmærkninger i {p.postcode} de seneste {RECENT_DAYS} dage (til og med {longDate(m.fetchDate)}).
              </p>
            )}
            <SourceLine extra={`postnummer ${p.postcode}`} short />
          </section>

          {small ? null : (
            <section aria-labelledby="alle-titel" id="alle" className="grid scroll-mt-4 gap-3">
              <h2 id="alle-titel" className="text-title font-bold">
                Alle enheder i {p.postcode}
              </h2>
              <UnitList src={`/data/pc/${p.postcode}.json`} kind="shard" initial={sorted.slice(0, PAGE_SIZE)} total={p.units} showPostcode={false} />
              <SourceLine extra={`postnummer ${p.postcode}`} short />
            </section>
          )}
        </div>
      </div>
    </Page>
  );
}

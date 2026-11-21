import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { Distribution } from "@/components/Distribution";
import { ShareRows } from "@/components/ShareRows";
import { SourceLine } from "@/components/SourceLine";
import { UnitList } from "@/components/UnitList";
import { chain, chainLabel, chains, unitsOfChain } from "@/lib/data";
import { num } from "@/lib/format";
import { isWholesaleOnly } from "@/lib/labels";
import { PAGE_SIZE } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const dynamicParams = false;
export const generateStaticParams = () => chains().map((c) => ({ cvr: c.cvr }));

type Params = { params: Promise<{ cvr: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { cvr } = await params;
  const c = chain(cvr);
  if (!c) return {};
  return pageMeta({
    title: `${chainLabel(c)} (CVR ${c.cvr}): kontrolresultater for ${num(c.units)} enheder`,
    description: `Fødevarestyrelsens seneste kontrolresultater for alle ${num(c.units)} enheder under CVR ${c.cvr} (${chainLabel(c)}), samlet og fordelt på branche og postnummer.`,
    path: `/kaede/${c.cvr}`,
  });
}

export default async function ChainPage({ params }: Params) {
  const { cvr } = await params;
  const c = chain(cvr);
  if (!c) notFound();
  const units = (unitsOfChain(cvr) as Unit[]).sort(
    (a, b) => a.postcode.localeCompare(b.postcode) || a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id),
  );
  return (
    <Page>
      <header className="grid max-w-[40rem] gap-2">
        <p className="text-small text-muted">
          <Link href="/kaeder" className="tap">Kæder</Link> / CVR {c.cvr}
        </p>
        <h1 className="text-display font-bold break-words lg:text-[2.5rem] lg:leading-[2.875rem]">{chainLabel(c)}</h1>
        <p className="text-lead text-muted">
          CVR {c.cvr}: <span data-figure="units">{num(c.units)}</span> enheder i <span data-figure="postcodes">{num(c.postcodes)}</span> postnumre.
        </p>
        <p className="text-body text-muted">
          Overskriften er de hyppigste første ord i enhedernes navne ({c.names.map((n) => `${n.name}: ${num(n.count)}`).join(", ")}).
          Datasættet har ikke et kædenavn, kun CVR-nummeret.
        </p>
        <p className="flex flex-wrap gap-x-6 lg:hidden">
          <a href="#enheder" className="tap font-bold">
            Find en enhed blandt de {num(c.units)}
          </a>
          {c.industries.length > 1 && (
            <a href="#brancher" className="tap">
              Efter branche
            </a>
          )}
        </p>
      </header>

      <div className="chain-grid mt-8">
          <section aria-labelledby="fordeling" className="grid content-start gap-3 [grid-area:dist]">
            <h2 id="fordeling" className="text-title font-bold">
              Seneste kontrolresultat
            </h2>
            <Distribution dist={{ total: c.units, rated: c.rated, none: c.none, counts: c.counts }} caption={`Alle ${num(c.units)} enheder under CVR ${c.cvr}`} wholesaleOnly={isWholesaleOnly(units)} summary="lead" collapse />
            {/* Short here; the full line closes the unit list (round 3, as on postcode pages). */}
            <SourceLine extra={`CVR ${c.cvr}`} short />
          </section>

          {c.industries.length > 1 && (
            <section aria-labelledby="brancher" className="grid scroll-mt-4 content-start gap-3 [grid-area:ind]">
              <h2 id="brancher" className="text-title font-bold">
                Efter branche
              </h2>
              <ShareRows
                rows={c.industries.map((r) => ({ key: r.industry, label: r.industry, total: r.units, rated: r.rated, none: r.none, counts: r.counts }))}
                what={["enhed", "enheder"]}
                caption={`${num(c.industries.length)} brancher under CVR ${c.cvr}. Andelen er af enhederne med et offentliggjort resultat (n).`}
                legend="Branche"
                testId="industry"
              />
              <SourceLine extra={`CVR ${c.cvr}`} short />
            </section>
          )}

        <section aria-labelledby="enheder-titel" id="enheder" className="grid scroll-mt-4 content-start gap-3 [grid-area:units]">
          <h2 id="enheder-titel" className="text-title font-bold">
            Alle enheder, efter postnummer
          </h2>
          <UnitList src={`/data/chain/${c.cvr}.json`} kind="list" initial={units.slice(0, PAGE_SIZE)} total={c.units} groupByPostcode />
          <SourceLine extra={`CVR ${c.cvr}`} />
        </section>
      </div>
    </Page>
  );
}

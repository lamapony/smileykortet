import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { DistDetails } from "@/components/Distribution";
import { Answer, CompareNational } from "@/components/CompareNational";
import { ShareRows } from "@/components/ShareRows";
import { SourceLine } from "@/components/SourceLine";
import { UnitList } from "@/components/UnitList";
import { chain, chainLabel, chainLabelNames, chains, unitsOfChain } from "@/lib/data";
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
  const dist = { total: c.units, rated: c.rated, none: c.none, counts: c.counts };
  const named = chainLabelNames(c).length > 0;
  return (
    <Page>
      {/* v2 round 1: the result-page pattern (answer in the header, finder next, evidence column on the right from 1024px). */}
      <div className="result-grid">
        <header className="grid max-w-[44rem] content-start gap-3 [grid-area:head]">
          <p className="text-small text-muted">
            <Link href="/" className="tap">Forside</Link> / <Link href="/kaeder" className="tap">Kæder</Link> / CVR {c.cvr}
          </p>
          <h1 className="h1">{chainLabel(c)}</h1>
          <p className="-mt-2 text-body text-muted">
            {named ? `CVR ${c.cvr}: ` : null}
            <span data-figure="units">{num(c.units)}</span> enheder i <span data-figure="postcodes">{num(c.postcodes)}</span> postnumre.{" "}
            <a href="#navn">Om overskriften</a>.
          </p>
          <Answer dist={dist} />
          {c.industries.length > 1 && (
            <p className="lg:hidden">
              <a href="#brancher" className="tap">
                Efter branche ({num(c.industries.length)})
              </a>
            </p>
          )}
          <SourceLine extra={`CVR ${c.cvr}`} short bare />
        </header>

        <section aria-labelledby="enheder-titel" id="enheder" className="grid min-w-0 max-w-[40rem] scroll-mt-4 content-start gap-3 [grid-area:units]">
          <UnitList src={`/data/chain/${c.cvr}.json`} kind="list" initial={units.slice(0, PAGE_SIZE)} total={c.units} groupByPostcode heading={{ id: "enheder-titel", text: "Find en enhed" }} filterHint="Vejnavn, by eller en del af navnet. Det du skriver, bliver i din browser." />
          <SourceLine extra={`CVR ${c.cvr}`} short />
        </section>

        <div className="rg-side grid content-start gap-10 [grid-area:side]">
          {c.industries.length > 1 && (
            <section aria-labelledby="brancher-titel" id="brancher" className="grid scroll-mt-4 content-start gap-3">
              <h2 className="text-title font-bold" id="brancher-titel">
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
          <section aria-labelledby="vs-landet" id="vs-landet-sek" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="vs-landet" className="text-title font-bold">
              Sammenlignet med hele landet
            </h2>
            <CompareNational label={chainLabel(c)} dist={dist} />
            <SourceLine extra={`CVR ${c.cvr}`} short />
          </section>
          <section aria-labelledby="fordeling" id="tal" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="fordeling" className="text-title font-bold">
              Antal og andele pr. resultat
            </h2>
            <figure className="grid gap-3" data-testid="dist-table">
              <DistDetails dist={dist} caption={`Alle ${num(c.units)} enheder under CVR ${c.cvr}`} wholesaleOnly={isWholesaleOnly(units)} />
            </figure>
            {/* Moved from the header in v2 round 1 (same words), so the finder fits the first phone screen. */}
            <div id="navn" className="grid scroll-mt-4 gap-2">
              <h3 className="text-body font-bold">Om overskriften</h3>
              <p className="text-small text-muted">
                {named
                  ? "Overskriften er de første ord, der går igen i enhedernes navne."
                  : "Intet første ord går igen i mindst 30 % af enhedernes navne, så overskriften er CVR-nummeret."}{" "}
                Hyppigste første ord: {c.names.map((n) => `${n.name} (${num(n.count)})`).join(", ")}. Datasættet har ikke et kædenavn, kun
                CVR-nummeret, og ord som &ldquo;Børnehuset&rdquo; eller &ldquo;Kantine&rdquo; bruges ikke som navn.
              </p>
            </div>
            <SourceLine extra={`CVR ${c.cvr}`} />
          </section>
        </div>
      </div>
    </Page>
  );
}

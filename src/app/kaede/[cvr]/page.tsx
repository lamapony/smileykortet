import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { openGraph } from "@/lib/seo";
import { Distribution } from "@/components/Distribution";
import { SourceLine } from "@/components/SourceLine";
import { UnitList } from "@/components/UnitList";
import { chain, chainLabel, chains, unitsOfChain } from "@/lib/data";
import { share } from "@/lib/smiley-core.mjs";
import { num, pct } from "@/lib/format";
import { PAGE_SIZE } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const dynamicParams = false;
export const generateStaticParams = () => chains().map((c) => ({ cvr: c.cvr }));

type Params = { params: Promise<{ cvr: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { cvr } = await params;
  const c = chain(cvr);
  if (!c) return {};
  const title = `${chainLabel(c)} (CVR ${c.cvr}): kontrolresultater for ${num(c.units)} enheder`;
  return {
    title,
    description: `Fødevarestyrelsens seneste kontrolresultater for alle ${num(c.units)} enheder under CVR ${c.cvr} (${chainLabel(c)}), samlet og fordelt på branche og postnummer.`,
    alternates: { canonical: `/kaede/${c.cvr}` },
    openGraph: openGraph(title, `/kaede/${c.cvr}`),
  };
}

export default async function ChainPage({ params }: Params) {
  const { cvr } = await params;
  const c = chain(cvr);
  if (!c) notFound();
  const units = (unitsOfChain(cvr) as Unit[]).sort((a, b) => a.postcode.localeCompare(b.postcode) || a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id));
  return (
    <Page>
      <div className="mx-auto grid max-w-[44rem] gap-10">
        <header className="grid gap-2">
          <p className="text-small text-muted">
            <Link href="/kaeder" className="tap">Kæder</Link> / CVR {c.cvr}
          </p>
          <h1 className="text-display font-bold break-words">{chainLabel(c)}</h1>
          <p className="text-lead text-muted">
            CVR {c.cvr}: <span data-figure="units">{num(c.units)}</span> enheder i <span data-figure="postcodes">{num(c.postcodes)}</span>{" "}
            postnumre.
          </p>
          <p className="text-small text-muted">
            Overskriften er de hyppigste første ord i enhedernes navne ({c.names.map((n) => `${n.name}: ${num(n.count)}`).join(", ")}).
            Datasættet har ikke et kædenavn, kun CVR-nummeret.
          </p>
        </header>

        <section aria-labelledby="fordeling" className="grid gap-3">
          <h2 id="fordeling" className="text-title font-bold">
            Seneste kontrolresultat for alle enheder
          </h2>
          <Distribution dist={{ total: c.units, rated: c.rated, none: c.none, counts: c.counts }} caption={`Alle ${num(c.units)} enheder under CVR ${c.cvr}`} />
          <SourceLine extra={`CVR ${c.cvr}`} />
        </section>

        {c.industries.length > 1 && (
          <section aria-labelledby="brancher" className="grid gap-3">
            <h2 id="brancher" className="text-title font-bold">
              Efter branche
            </h2>
            <ul className="border-t border-rule">
              {c.industries.map((i) => {
                const anm = i.counts[2] + i.counts[3] + i.counts[4];
                return (
                  <li key={i.industry} className="grid gap-1 border-b border-rule py-3">
                    <h3 className="text-body font-bold">{i.industry}</h3>
                    <p className="text-small text-muted">
                      <span data-figure="units">{num(i.units)}</span> enheder. Ingen anmærkninger:{" "}
                      <span className="font-bold text-ink" data-figure="share1">
                        {pct(share(i.counts[1], i.rated)) ?? "ikke beregnet"}
                      </span>{" "}
                      af {num(i.rated)} med resultat (n). Med anmærkning (2, 3 eller 4): {num(anm)}.
                      {i.none ? ` Uden offentliggjort resultat: ${num(i.none)}.` : ""}
                    </p>
                  </li>
                );
              })}
            </ul>
            <SourceLine extra={`CVR ${c.cvr}`} />
          </section>
        )}

        <section aria-labelledby="enheder" className="grid gap-3">
          <h2 id="enheder" className="text-title font-bold">
            Alle enheder, efter postnummer
          </h2>
          <UnitList src={`/data/chain/${c.cvr}.json`} kind="list" initial={units.slice(0, PAGE_SIZE)} total={c.units} groupByPostcode />
          <SourceLine extra={`CVR ${c.cvr}`} />
        </section>
      </div>
    </Page>
  );
}

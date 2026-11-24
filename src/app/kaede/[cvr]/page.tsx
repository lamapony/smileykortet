import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { Distribution } from "@/components/Distribution";
import { IndustryTable } from "@/components/IndustryTable";
import { SourceLine } from "@/components/SourceLine";
import { UnitList } from "@/components/UnitList";
import { UnitRow } from "@/components/UnitRow";
import { PostcodeLink } from "@/components/PostcodeLink";
import { chain, chainLabel, chains, manifest, postcode, unitsOfChain } from "@/lib/data";
import { recentRemarks } from "@/lib/smiley-core.mjs";
import { longDate, num } from "@/lib/format";
import { isWholesaleOnly } from "@/lib/labels";
import { PAGE_SIZE, RECENT_DAYS } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const dynamicParams = false;
export const generateStaticParams = () => chains().map((c) => ({ cvr: c.cvr }));

type Params = { params: Promise<{ cvr: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { cvr } = await params;
  const c = chain(cvr);
  if (!c) return {};
  const title = `${chainLabel(c)} (CVR ${c.cvr}): kontrolresultater for ${num(c.units)} enheder`;
  return pageMeta({
    title,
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
  const m = manifest();
  const recent = recentRemarks(units, m.fetchDate, RECENT_DAYS) as Unit[];
  // 33 of 297 chains (18.11.2026 data) have every unit in one postcode: name it and link it instead of "i 1 postnumre",
  // and list the units without a postcode header that would repeat the same line above every row.
  const only = c.postcodes === 1 ? units[0] : null;
  const onlyCity = only ? (postcode(only.postcode)?.city ?? only.city) : "";
  return (
    <Page>
      <header className="grid max-w-[44rem] gap-2">
        <p className="text-small text-muted">
          <Link href="/kaeder" prefetch={false} className="tap">Kæder</Link> / CVR {c.cvr}
        </p>
        <h1 className="text-display font-bold break-words lg:text-[2.5rem] lg:leading-[2.875rem]">{chainLabel(c)}</h1>
        <p className="text-lead text-muted">
          CVR {c.cvr}: <span data-figure="units">{num(c.units)}</span> enheder
          {only ? (
            <>
              , alle i <PostcodeLink postcode={only.postcode} city={onlyCity} />.
            </>
          ) : (
            <>
              {" "}i <span data-figure="postcodes">{num(c.postcodes)}</span> postnumre.
            </>
          )}
        </p>
        <p className="text-small text-muted">
          Overskriften er det, enhedernes navne oftest begynder med ({c.names.map((n) => `${n.name}: ${num(n.count)}`).join(", ")}).
          Datasættet har ikke et kædenavn, kun CVR-nummeret.
        </p>
        <p>
          <a href="#enheder" className="tap font-bold">
            Find en enhed blandt de {num(c.units)}
          </a>
        </p>
      </header>

      <div className="chain-grid mt-8">
          <section aria-labelledby="fordeling" className="grid content-start gap-3 [grid-area:dist]">
            <h2 id="fordeling" className="text-title font-bold">
              Seneste kontrolresultat
            </h2>
            <Distribution dist={{ total: c.units, rated: c.rated, none: c.none, counts: c.counts }} caption={`Alle ${num(c.units)} enheder under CVR ${c.cvr}`} wholesaleOnly={isWholesaleOnly(units)} />
            <SourceLine extra={`CVR ${c.cvr}`} />
          </section>

          {c.industries.length > 1 && (
            <section aria-labelledby="brancher" className="grid content-start gap-3 [grid-area:ind]">
              <h2 id="brancher" className="text-title font-bold">
                Efter branche
              </h2>
              <IndustryTable rows={c.industries} caption={`${num(c.industries.length)} brancher under CVR ${c.cvr}`} />
              <SourceLine extra={`CVR ${c.cvr}`} short />
            </section>
          )}

        <div className="grid content-start gap-10 [grid-area:units]">
          <section aria-labelledby="seneste" className="grid gap-3" data-testid="chain-recent">
            <h2 id="seneste" className="text-title font-bold">
              Anmærkninger de seneste {RECENT_DAYS} dage
            </h2>
            {recent.length ? (
              <>
                <p className="text-small text-muted">
                  <span data-figure="recent">{num(recent.length)}</span> {recent.length === 1 ? "enhed" : "enheder"} under CVR {c.cvr} har som seneste resultat 2, 3 eller 4
                  fra en kontrol i de {RECENT_DAYS} dage op til {longDate(m.fetchDate)}. Nyeste først.
                </p>
                <ul className="border-t border-rule">
                  {recent.map((u) => (
                    <UnitRow key={u.id} unit={u} compact />
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-body text-muted" data-testid="no-recent">
                Ingen af de {num(c.units)} enheder under CVR {c.cvr} har som seneste resultat en anmærkning fra de seneste {RECENT_DAYS} dage
                (til og med {longDate(m.fetchDate)}).
              </p>
            )}
            <SourceLine extra={`CVR ${c.cvr}`} short />
          </section>

          <section aria-labelledby="enheder-titel" id="enheder" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="enheder-titel" className="text-title font-bold">
              {only ? `Alle enheder i ${only.postcode}` : "Alle enheder, efter postnummer"}
            </h2>
            <UnitList
              src={`/data/chain/${c.cvr}.json`}
              kind="list"
              initial={units.slice(0, PAGE_SIZE)}
              total={c.units}
              groupByPostcode={!only}
              showPostcode={!only}
            />
            <SourceLine extra={`CVR ${c.cvr}`} short />
          </section>
        </div>
      </div>
    </Page>
  );
}

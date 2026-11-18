import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/Site";
import { openGraph } from "@/lib/seo";
import { Distribution } from "@/components/Distribution";
import { SourceLine } from "@/components/SourceLine";
import { UnitList } from "@/components/UnitList";
import { UnitRow } from "@/components/UnitRow";
import { manifest, postcode, postcodes, unitsIn } from "@/lib/data";
import { recentRemarks } from "@/lib/smiley-core.mjs";
import { longDate, num } from "@/lib/format";
import { PAGE_SIZE, RECENT_DAYS } from "@/lib/constants";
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
    description: `Seneste kontrolresultat for ${num(p.units)} fødevarevirksomheder i ${p.postcode} ${p.city}: fordeling, seneste anmærkninger og link til hver officielle kontrolrapport.`,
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
  const first = [...units].sort(byName).slice(0, PAGE_SIZE);
  return (
    <Page>
      <div className="mx-auto grid max-w-[44rem] gap-10">
        <header className="grid gap-2">
          <p className="text-small text-muted">
            <Link href="/" className="tap">Forside</Link> / Postnummer
          </p>
          <h1 className="text-display font-bold">
            {p.postcode} {p.city}
          </h1>
          <p className="text-lead text-muted">
            <span data-figure="units">{num(p.units)}</span> fødevarevirksomheder i Fødevarestyrelsens smileydata.
          </p>
        </header>

        <section aria-labelledby="fordeling" className="grid gap-3">
          <h2 id="fordeling" className="text-title font-bold">
            Seneste kontrolresultat
          </h2>
          <Distribution dist={p} caption={`Alle enheder i ${p.postcode}, efter seneste offentliggjorte resultat`} />
          <SourceLine extra={`postnummer ${p.postcode}`} />
        </section>

        <section aria-labelledby="seneste" className="grid gap-3">
          <h2 id="seneste" className="text-title font-bold">
            Anmærkninger de seneste {RECENT_DAYS} dage
          </h2>
          {recent.length ? (
            <>
              <p className="text-body text-muted">
                Kontroller fra {longDate(m.fetchDate)} og {RECENT_DAYS} dage tilbage, hvor resultatet var 2, 3 eller 4. Nyeste først.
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
          <SourceLine extra={`postnummer ${p.postcode}`} />
        </section>

        <section aria-labelledby="alle" className="grid gap-3">
          <h2 id="alle" className="text-title font-bold">
            Alle enheder i {p.postcode}
          </h2>
          <UnitList src={`/data/pc/${p.postcode}.json`} kind="shard" initial={first} total={p.units} showPostcode={false} />
          <SourceLine extra={`postnummer ${p.postcode}`} />
        </section>
      </div>
    </Page>
  );
}

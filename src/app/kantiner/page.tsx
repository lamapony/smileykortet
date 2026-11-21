import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { DistDetails } from "@/components/Distribution";
import { Answer, CompareNational } from "@/components/CompareNational";
import { ShareRows } from "@/components/ShareRows";
import { UnitList } from "@/components/UnitList";
import { allUnits, canteenSummary } from "@/lib/data";
import { num } from "@/lib/format";
import { areaLabel } from "@/lib/areas";
import { PAGE_SIZE } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = pageMeta({
  title: "Kantiner: kontrolresultater for enheder med “kantine” i navnet",
  description: "Fødevarestyrelsens seneste kontrolresultater for enheder med “kantine” i navnet, for hele landet og pr. postnummerområde, med søgning.",
  path: "/kantiner",
});

export default function CanteensPage() {
  const s = canteenSummary();
  const first = (allUnits() as Unit[])
    .filter((u) => u.canteen)
    .sort((a, b) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id))
    .slice(0, PAGE_SIZE);
  return (
    <Page>
      {/* v2 round 1: the result-page pattern (answer in the header, finder next, evidence column on the right from 1024px). */}
      <div className="result-grid">
        <header className="grid max-w-[44rem] content-start gap-3 [grid-area:head]">
          <p className="text-small text-muted">
            <Link href="/" className="tap">Forside</Link> / Kantiner
          </p>
          <h1 className="h1">Kantiner</h1>
          <p className="-mt-2 text-body text-muted">
            <span data-figure="canteens">{num(s.national.total)}</span> enheder i smileydata har &ldquo;kantine&rdquo; i navnet.{" "}
            <a href="#regel">Hvad tæller som kantine</a>.
          </p>
          <Answer dist={s.national} />
          <p className="lg:hidden">
            <a href="#omraader-sek" className="tap">
              Efter postnummerområde ({num(s.byArea.length)})
            </a>
          </p>
          <SourceLine extra="enheder med kantine i navnet" short bare />
        </header>

        <section aria-labelledby="soeg" id="soeg-kantine" className="grid min-w-0 max-w-[40rem] scroll-mt-4 content-start gap-3 [grid-area:units]">
          <UnitList src="/data/canteens.json" kind="list" initial={first} total={s.national.total} heading={{ id: "soeg", text: "Find en kantine" }} filterHint="Firmaets navn, vejnavn, postnummer eller by. Det du skriver, bliver i din browser." />
          <SourceLine extra="enheder med kantine i navnet" short />
        </section>

        <div className="rg-side grid content-start gap-10 [grid-area:side]">
          <section aria-labelledby="omraader" id="omraader-sek" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="omraader" className="text-title font-bold">
              Efter postnummerområde
            </h2>
            <ShareRows
              rows={s.byArea.map((a) => ({ key: a.area, label: areaLabel(a.area), total: a.total, rated: a.rated, none: a.none, counts: a.counts }))}
              what={["kantine", "kantiner"]}
              caption="Et postnummerområde er postnumrene med samme første ciffer. Andelen er af kantinerne med et offentliggjort resultat (n)."
              legend="Område"
              testId="area"
            />
            <SourceLine extra="enheder med kantine i navnet" short />
          </section>
          <section aria-labelledby="vs-landet" id="vs-landet-sek" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="vs-landet" className="text-title font-bold">
              Sammenlignet med hele landet
            </h2>
            <CompareNational label="Kantiner" dist={s.national} />
            <SourceLine extra="enheder med kantine i navnet" short />
          </section>
          <section aria-labelledby="landet" id="tal" className="grid scroll-mt-4 content-start gap-3">
            <h2 id="landet" className="text-title font-bold">
              Antal og andele pr. resultat
            </h2>
            <figure className="grid gap-3" data-testid="dist-table">
              <DistDetails dist={s.national} caption="Kantiner, efter seneste offentliggjorte resultat" />
            </figure>
            {/* The full name rule (v2 round 1: moved from the header so the finder fits the first phone screen; same words). */}
            <div id="regel" className="grid scroll-mt-4 gap-2">
              <h3 className="text-body font-bold">Hvad tæller som kantine</h3>
              <p className="text-small text-muted">
                Enheder med &ldquo;kantine&rdquo; i navnet: personalekantiner, skole- og hospitalskantiner og kantiner drevet af cateringfirmaer.
                Datasættet har ingen branchekode for kantiner, så vi bruger navnet. Kantiner med et andet navn (fx &ldquo;Compass Group hos
                ...&rdquo;) er ikke med, og hovedkontorer tælles ikke.
              </p>
            </div>
            <SourceLine extra="enheder med kantine i navnet" />
          </section>
        </div>
      </div>
    </Page>
  );
}

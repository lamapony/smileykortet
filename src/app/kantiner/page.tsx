import type { Metadata } from "next";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { Distribution } from "@/components/Distribution";
import { ShareRows } from "@/components/ShareRows";
import { UnitList } from "@/components/UnitList";
import { allUnits, canteenSummary } from "@/lib/data";
import { num } from "@/lib/format";
import { areaLabel } from "@/lib/areas";
import { PAGE_SIZE } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = pageMeta({
  title: "Kantiner: kontrolresultater for arbejdspladskantiner",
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
      <div className="grid gap-8">
        <header className="grid max-w-[40rem] gap-2">
          <h1 className="text-display font-bold">Kantiner</h1>
          <p className="text-lead text-muted">
            <span data-figure="canteens">{num(s.national.total)}</span> enheder i smileydata har &ldquo;kantine&rdquo; i navnet: personalekantiner,
            skole- og hospitalskantiner og kantiner drevet af cateringfirmaer.
          </p>
          {/* Body size since round 3 (the name rule decides how the figures are read), muted so it ranks below the lead. */}
          <p className="text-body text-muted">
            Datasættet har ingen branchekode for kantiner, så vi bruger navnet. Kantiner med et andet navn (fx &ldquo;Compass Group hos
            ...&rdquo;) er ikke med, og hovedkontorer tælles ikke.
          </p>
          {/* Below 1024px the list and the areas come after the distribution: jump links to both (round 3). */}
          <p className="flex flex-wrap gap-x-6 lg:hidden">
            <a href="#soeg-kantine" className="tap font-bold">
              Find en kantine blandt de {num(s.national.total)}
            </a>
            <a href="#omraader" className="tap">
              Efter postnummerområde
            </a>
          </p>
        </header>

        {/* Round 3: the same layout as a chain page (DOM order = phone order: distribution, list, areas; see .chain-grid). */}
        <div className="chain-grid">
          <section aria-labelledby="landet" className="grid content-start gap-3 [grid-area:dist]">
            <h2 id="landet" className="text-title font-bold">
              Seneste kontrolresultat
            </h2>
            <Distribution dist={s.national} caption="Kantiner, efter seneste offentliggjorte resultat" summary="lead" collapse />
            {/* Short under each block; the full line (file date, data age, "kan være ændret") closes the page (round 3, as on postcode pages). */}
            <SourceLine extra="enheder med kantine i navnet" short />
          </section>

          <section aria-labelledby="soeg" id="soeg-kantine" className="grid min-w-0 scroll-mt-4 content-start gap-3 [grid-area:units]">
            <h2 id="soeg" className="text-title font-bold">
              Alle kantiner
            </h2>
            <UnitList src="/data/canteens.json" kind="list" initial={first} total={s.national.total} filterLabel="Filtrer på navn, firma eller adresse" />
            <SourceLine extra="enheder med kantine i navnet" />
          </section>
          <section aria-labelledby="omraader" className="grid scroll-mt-4 content-start gap-3 [grid-area:ind]">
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
        </div>
      </div>
    </Page>
  );
}

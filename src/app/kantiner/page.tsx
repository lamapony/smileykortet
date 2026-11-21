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
      <div className="grid max-w-[40rem] gap-10">
        <header className="grid gap-2">
          <h1 className="text-display font-bold">Kantiner</h1>
          <p className="text-lead text-muted">
            <span data-figure="canteens">{num(s.national.total)}</span> enheder i smileydata har &ldquo;kantine&rdquo; i navnet: personalekantiner,
            skole- og hospitalskantiner og kantiner drevet af cateringfirmaer.
          </p>
          <p className="text-small text-muted">
            Datasættet har ingen branchekode for kantiner, så vi bruger navnet. Kantiner med et andet navn (fx &ldquo;Compass Group hos
            ...&rdquo;) er ikke med, og hovedkontorer tælles ikke.
          </p>
          <p>
            <a href="#soeg-kantine" className="tap font-bold">
              Find en kantine blandt de {num(s.national.total)}
            </a>
          </p>
        </header>

        <section aria-labelledby="landet" className="grid max-w-[40rem] gap-3">
          <h2 id="landet" className="text-title font-bold">
            Seneste kontrolresultat
          </h2>
          <Distribution dist={s.national} caption="Kantiner, efter seneste offentliggjorte resultat" summary="lead" collapse />
          <SourceLine extra="enheder med kantine i navnet" />
        </section>

        <section aria-labelledby="omraader" className="grid gap-3">
          <h2 id="omraader" className="text-title font-bold">
            Efter postnummerområde
          </h2>
          <ShareRows
            rows={s.byArea.map((a) => ({ key: a.area, label: areaLabel(a.area), total: a.total, rated: a.rated, none: a.none, counts: a.counts }))}
            what={["kantine", "kantiner"]}
            caption="Postnummerområde = første ciffer i postnummeret. Andelen er af kantinerne med et offentliggjort resultat (n)."
            legend="Område"
            testId="area"
          />
          <SourceLine extra="enheder med kantine i navnet" short />
        </section>

        <section aria-labelledby="soeg" id="soeg-kantine" className="grid scroll-mt-4 gap-3">
          <h2 id="soeg" className="text-title font-bold">
            Find en kantine
          </h2>
          <UnitList src="/data/canteens.json" kind="list" initial={first} total={s.national.total} filterLabel="Filtrer på navn, firma eller adresse" />
          <SourceLine extra="enheder med kantine i navnet" short />
        </section>
      </div>
    </Page>
  );
}

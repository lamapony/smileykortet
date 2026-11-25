import type { Metadata } from "next";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { Distribution } from "@/components/Distribution";
import { CanteenRecent } from "@/components/CanteenRecent";
import { UnitList } from "@/components/UnitList";
import { allUnits, canteenSummary, manifest } from "@/lib/data";
import { recentRemarks, share } from "@/lib/smiley-core.mjs";
import { num, pct } from "@/lib/format";
import { areaLabel } from "@/lib/areas";
import { PAGE_SIZE, RECENT_DAYS } from "@/lib/constants";
import type { Unit } from "@/lib/types";

export const metadata: Metadata = pageMeta({
  title: "Kantiner: kontrolresultater for arbejdspladskantiner",
  description: "Fødevarestyrelsens seneste kontrolresultater for enheder med “kantine” i navnet, for hele landet og pr. postnummerområde, med søgning.",
  path: "/kantiner",
});

export default function CanteensPage() {
  const s = canteenSummary();
  const m = manifest();
  const canteens = (allUnits() as Unit[]).filter((u) => u.canteen);
  const recent = recentRemarks(canteens, m.fetchDate, RECENT_DAYS) as Unit[];
  const first = [...canteens]
    .sort((a, b) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id))
    .slice(0, PAGE_SIZE);
  return (
    <Page>
      <div className="mx-auto grid max-w-[44rem] gap-10">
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
            <a href="#find" className="tap font-bold" data-testid="jump-find">
              Find en kantine blandt de {num(s.national.total)}
            </a>
          </p>
        </header>

        <section aria-labelledby="landet" className="grid gap-3">
          <h2 id="landet" className="text-title font-bold">
            Hele landet
          </h2>
          <Distribution dist={s.national} caption="Kantiner, efter seneste offentliggjorte resultat" />
          <SourceLine extra="enheder med kantine i navnet" />
        </section>

        <section aria-labelledby="omraader" className="grid gap-3">
          <h2 id="omraader" className="text-title font-bold">
            Efter postnummerområde
          </h2>
          <ul className="border-t border-rule">
            {s.byArea.map((a) => {
              const anm = a.counts[2] + a.counts[3] + a.counts[4];
              return (
                <li key={a.area} className="grid gap-1 border-b border-rule py-3" data-testid="area">
                  <h3 className="text-body font-bold">{areaLabel(a.area)}</h3>
                  <p className="text-small text-muted">
                    <span data-figure="units">{num(a.total)}</span> kantiner. Ingen anmærkninger:{" "}
                    <span className="font-bold text-ink" data-figure="share1">
                      {pct(share(a.counts[1], a.rated)) ?? "ikke beregnet"}
                    </span>{" "}
                    af n = {num(a.rated)} med resultat. Med anmærkning: {num(anm)}.{a.none ? ` Uden resultat: ${num(a.none)}.` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
          <SourceLine extra="enheder med kantine i navnet" />
        </section>

        <CanteenRecent recent={recent} total={s.national.total} fetchDate={m.fetchDate} />

        <section aria-labelledby="soeg" id="find" className="grid scroll-mt-4 gap-3">
          <h2 id="soeg" className="text-title font-bold">
            Find en kantine
          </h2>
          <UnitList src="/data/canteens.json" kind="list" initial={first} total={s.national.total} filterLabel="Søg på navn, firma eller adresse" />
          <SourceLine extra="enheder med kantine i navnet" />
        </section>
      </div>
    </Page>
  );
}

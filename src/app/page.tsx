import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";
import { PostcodeSearch } from "@/components/PostcodeSearch";
import { ChainPicker } from "@/components/ChainPicker";
import { SourceLine } from "@/components/SourceLine";
import { Distribution } from "@/components/Distribution";
import { AreaRemarksChart } from "@/components/AreaRemarksChart";
import { areasFromPostcodes, areaSpread, remarkCount } from "@/lib/areas";
import { canteenSummary, chainExtraNames, chainLabel, chains, manifest, postcodes, recent } from "@/lib/data";
import { share } from "@/lib/smiley-core.mjs";
import { date, dateTime, num, pct } from "@/lib/format";
import { CHAIN_MIN_UNITS, SOURCE } from "@/lib/constants";
import { HOME_TITLE, pageMeta, SITE_DESCRIPTION } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ title: HOME_TITLE, description: SITE_DESCRIPTION, path: "/", absolute: true });

export default function Home() {
  const m = manifest();
  const pcs = postcodes();
  const rec = recent();
  const cant = canteenSummary();
  const list = chains()
    .map((c) => {
      const extraNames = chainExtraNames(c.cvr);
      return {
        cvr: c.cvr,
        label: chainLabel(c),
        names: c.names.map((n) => n.name),
        ...(extraNames.length ? { extraNames } : {}),
        units: c.units,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "da"));
  const largest = [...pcs]
    .sort((a, b) => b.units - a.units)
    .slice(0, 6)
    .map((p) => [p.postcode, p.city, p.units] as [string, string, number]);

  const nationalDist = { total: m.rows.units, rated: m.rows.withResult, none: m.rows.withoutResult, counts: m.rows.latestCounts };
  const remarks = remarkCount(m.rows.latestCounts);
  const rawShare1 = share(m.rows.latestCounts[1], m.rows.withResult);
  const rawRemarkShare = share(remarks, m.rows.withResult);
  const share1 = pct(rawShare1) ?? "Ikke beregnet";
  const remarkShare = pct(rawRemarkShare) ?? "Ikke beregnet";
  const canteenShare1 = pct(share(cant.national.counts[1], cant.national.rated)) ?? "Ikke beregnet";

  const areas = areasFromPostcodes(pcs);
  const spread = areaSpread(areas);
  const knownTotal = areas.reduce((s, a) => s + a.total, 0);
  const knownRated = areas.reduce((s, a) => s + a.rated, 0);
  const unknownTotal = Math.max(0, m.rows.units - knownTotal);
  const unknownRated = Math.max(0, m.rows.withResult - knownRated);
  const areaHeading =
    spread && spread.min.remarkShare != null && spread.max.remarkShare != null
      ? `Fra ${pct(spread.min.remarkShare)} til ${pct(spread.max.remarkShare)} med anmærkning på tværs af landet`
      : "Anmærkninger efter postnummerområde";

  return (
    <Page>
      <div className="grid gap-12">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
          <section aria-labelledby="hero" className="grid content-start gap-6">
            <div className="grid gap-3">
              <h1 id="hero" className="text-display font-bold lg:text-[2.5rem] lg:leading-[2.875rem]">
                Hvad viser kontrollen i dit postnummer?
              </h1>
              <p className="max-w-[38rem] text-lead text-pretty text-muted">
                <strong className="font-bold text-ink">
                  <span data-figure="share1">{share1}</span> af <span data-figure="rated">{num(m.rows.withResult)}</span> kontrollerede virksomheder har
                  ingen anmærkninger.
                </strong>{" "}
                Slå et postnummer op blandt alle <span data-figure="units">{num(m.rows.units)}</span> enheder i Fødevarestyrelsens smileydata. Det du
                skriver, bliver i din browser.
              </p>
            </div>
            <PostcodeSearch largest={largest} />
            <SourceLine />
          </section>

          <aside className="grid content-start gap-6 lg:border-l lg:border-rule lg:pl-8" aria-label="Kæder og flere overblik">
            <section aria-labelledby="kaede-soeg" className="grid content-start gap-6">
              <div className="grid gap-2">
                <h2 id="kaede-soeg" className="text-title font-bold">
                  Find en kæde
                </h2>
                <ChainPicker chains={list} />
                <p className="text-small text-muted">
                  Eller se <Link href="/kaeder" prefetch={false}>alle <span data-figure="chains">{num(list.length)}</span> kæder</Link> med mindst{" "}
                  {CHAIN_MIN_UNITS} enheder, sorteret som du vil.
                </p>
              </div>

              <div className="grid gap-2">
                <h2 id="overblik" className="text-title font-bold">
                  Flere overblik
                </h2>
                <ul className="border-t border-rule" data-testid="home-views">
                  <li className="border-b border-rule pb-3">
                    <Link href="/seneste" prefetch={false} className="tap font-bold">
                      Seneste {rec.days} dages anmærkninger
                    </Link>
                    <p className="text-small text-muted">
                      <span data-figure="recent">{num(rec.units.length)}</span> enheder fik en anmærkning ved seneste kontrol til og med{" "}
                      {date(rec.today)}.
                    </p>
                  </li>
                  <li className="border-b border-rule pb-3">
                    <Link href="/kantiner" prefetch={false} className="tap font-bold">
                      Arbejdspladskantiner
                    </Link>
                    <p className="text-small text-muted">
                      <span data-figure="canteens">{num(cant.national.total)}</span> enheder med &ldquo;kantine&rdquo; i navnet.{" "}
                      <span data-figure="canteen-share1">{canteenShare1}</span> af {num(cant.national.rated)} med resultat har ingen anmærkninger.
                    </p>
                  </li>
                  <li>
                    <Link href="/kaeder" prefetch={false} className="tap font-bold">
                      Kæder med mindst {CHAIN_MIN_UNITS} enheder
                    </Link>
                    <p className="text-small text-muted">
                      <span data-figure="chains-overview">{num(list.length)}</span> CVR-numre samlet med fordeling, brancher og andel uden anmærkninger.
                    </p>
                  </li>
                </ul>
              </div>
              <SourceLine short />
            </section>
          </aside>
        </div>

        <section aria-labelledby="landet" className="grid gap-8 border-t border-rule pt-10" data-testid="national-story">
          <div className="grid gap-2">
            <h2 id="landet" className="text-title font-bold">
              {share1} har ingen anmærkninger
            </h2>
            <p className="max-w-[68ch] text-body text-pretty text-muted">
              Af de <span data-figure="story-rated">{num(m.rows.withResult)}</span> fødevarevirksomheder med et offentliggjort kontrolresultat har{" "}
              <span data-figure="story-r1">{num(m.rows.latestCounts[1])}</span> ingen anmærkninger, mens{" "}
              <span data-figure="story-remarks">{num(remarks)}</span> (<span data-figure="story-remarks-share">{remarkShare}</span>) har en anmærkning.
              Derudover har <span data-figure="story-none">{num(m.rows.withoutResult)}</span> registrerede enheder intet offentliggjort kontrolresultat.
            </p>
          </div>

          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <div className="grid content-start gap-3">
              <h3 className="text-lead font-bold">Hele landet efter seneste resultat</h3>
              <Distribution dist={nationalDist} caption="Alle enheder, efter seneste offentliggjorte resultat" />
            </div>

            <div className="grid content-start gap-3">
              <h3 id="omraader" className="text-lead font-bold">
                {areaHeading}
              </h3>
              <AreaRemarksChart
                areas={areas}
                nationalRemarkShare={rawRemarkShare}
                nationalRemarks={remarks}
                nationalRated={m.rows.withResult}
                unknownTotal={unknownTotal}
                unknownRated={unknownRated}
              />
            </div>
          </div>
          <SourceLine short />
        </section>

        <div className="grid gap-8 border-t border-rule pt-10 lg:grid-cols-3 lg:gap-10" data-testid="home-trust">
          <section aria-labelledby="metode" className="grid content-start gap-3">
            <h2 id="metode" className="text-title font-bold">
              Sådan har vi gjort
            </h2>
            <p className="max-w-[68ch] text-body text-pretty text-muted">
              Alle tal kommer uændret fra Fødevarestyrelsens åbne fil Smileydata.xml, hentet {dateTime(m.fetchedAt)}. Andele regnes kun af enheder med
              et offentliggjort resultat, og n står altid ved siden af. Enheder uden resultat tælles for sig og aldrig som nul.
            </p>
            <p className="max-w-[68ch] text-body text-pretty text-muted">
              Smileykortet rangerer ikke enkelte virksomheder og viser ingen kontaktoplysninger eller officielle smileysymboler. Kontrolresultater kan
              påklages og ændres. <Link href="/metode" prefetch={false}>Læs hele metoden og koderne</Link>.
            </p>
          </section>

          <section aria-labelledby="privatliv" className="grid content-start gap-3">
            <h2 id="privatliv" className="text-title font-bold">
              Dine søgninger bliver hos dig
            </h2>
            <p className="max-w-[68ch] text-body text-pretty text-muted">
              Smileykortet sætter ingen cookies, kræver intet login og henter ingen scripts fra andre sider. Det du skriver i postnummer-, navne- eller
              kædesøgningen bliver i din browser og sendes aldrig til en server.
            </p>
          </section>

          <section aria-labelledby="om" className="grid content-start gap-3">
            <h2 id="om" className="text-title font-bold">
              Om Smileykortet
            </h2>
            <p className="max-w-[68ch] text-body text-pretty text-muted">
              Smileykortet er et uafhængigt opslagsværk bygget på Fødevarestyrelsens åbne data, så du kan se et helt postnummer, en kæde eller en kantine
              ad gangen. Vi er ikke tilknyttet Fødevarestyrelsen; den officielle og aktuelle kilde er altid{" "}
              <a href={SOURCE.official} target="_blank" rel="noopener noreferrer">
                findsmiley.dk
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </Page>
  );
}

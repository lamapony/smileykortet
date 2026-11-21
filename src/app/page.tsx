import Link from "next/link";
import { Page } from "@/components/Site";
import { PostcodeSearch } from "@/components/PostcodeSearch";
import { ChainPicker } from "@/components/ChainPicker";
import { SourceLine } from "@/components/SourceLine";
import { canteenSummary, chainLabel, chainLabelNames, chains, manifest, postcodes, recent } from "@/lib/data";
import { Distribution } from "@/components/Distribution";
import { num } from "@/lib/format";
import { RECENT_DAYS } from "@/lib/constants";

export default function Home() {
  const m = manifest();
  // Named chains alphabetically, then the ones labelled by their CVR number (v2 r2 label rule), so "CVR ..." rows do not
  // sit among the C's. `keys` are the names a typed word may match on home ("hedder sådan").
  const list = chains()
    .map((c) => ({ cvr: c.cvr, label: chainLabel(c), keys: chainLabelNames(c), units: c.units }))
    .sort((a, b) => Number(!a.keys.length) - Number(!b.keys.length) || a.label.localeCompare(b.label, "da"));
  const largest = [...postcodes()]
    .sort((a, b) => b.units - a.units)
    .slice(0, 6)
    .map((p) => [p.postcode, p.city, p.units] as [string, string, number]);
  const r = recent();
  const canteens = canteenSummary().national.total;
  return (
    <Page>
      {/* v2 round 1, variant A ("tool first"): the search is the job, so it leads; the three views findsmiley.dk does not have
          follow as ways in with one live figure each; the national picture sits beside them as context. */}
      <div className="grid max-w-[44rem] gap-3">
        <h1 className="h1">Fødevarekontrol i dit postnummer</h1>
        <p className="text-lead text-muted">
          Seneste kontrolresultat, dato og link til den officielle rapport for alle <span data-figure="units">{num(m.rows.units)}</span>{" "}
          fødevarevirksomheder i Fødevarestyrelsens smileydata.
        </p>
      </div>
      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
        <div className="grid content-start gap-10">
          <PostcodeSearch largest={largest} chains={list} />
          <section aria-labelledby="andre" className="grid max-w-[40rem] gap-3">
            <h2 id="andre" className="text-title font-bold">
              Andre indgange
            </h2>
            <ul className="border-t border-rule" data-testid="ways-in">
              <li className="grid gap-2 border-b border-rule py-4">
                <ChainPicker chains={list} />
                <p className="text-small text-muted">
                  Eller se <Link href="/kaeder">alle {num(list.length)} kæder</Link> med mindst 10 enheder, sorteret som du vil.
                </p>
              </li>
              <li className="grid gap-1 border-b border-rule py-3">
                <Link href="/seneste" className="tap text-body font-bold">
                  Seneste anmærkninger
                </Link>
                <p className="text-small text-muted">
                  <span data-figure="recent">{num(r.units.length)}</span> enheder fik en anmærkning ved en kontrol de seneste {RECENT_DAYS} dage.
                  Efter dato, pr. postnummerområde.
                </p>
              </li>
              <li className="grid gap-1 border-b border-rule py-3">
                <Link href="/kantiner" className="tap text-body font-bold">
                  Kantiner
                </Link>
                <p className="text-small text-muted">
                  <span data-figure="canteens">{num(canteens)}</span> enheder med &ldquo;kantine&rdquo; i navnet, fordelt på postnummerområder.
                </p>
              </li>
            </ul>
            <SourceLine short />
          </section>
        </div>

        <aside className="grid max-w-[40rem] content-start gap-10 lg:max-w-none lg:border-l lg:border-rule lg:pl-8" aria-label="Hele landet">
          <section aria-labelledby="landet" className="grid gap-3">
            <h2 id="landet" className="text-title font-bold">
              Hele landet
            </h2>
            <Distribution
              dist={{ total: m.rows.units, rated: m.rows.withResult, none: m.rows.withoutResult, counts: m.rows.latestCounts }}
              caption="Alle enheder, efter seneste offentliggjorte resultat"
              summary="body"
              collapse
            />
            <SourceLine />
          </section>
        </aside>
      </div>
    </Page>
  );
}

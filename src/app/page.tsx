import Link from "next/link";
import { Page } from "@/components/Site";
import { PostcodeSearch } from "@/components/PostcodeSearch";
import { ChainPicker } from "@/components/ChainPicker";
import { SourceLine } from "@/components/SourceLine";
import { chainLabel, chains, manifest, postcodes, recent } from "@/lib/data";
import { num } from "@/lib/format";
import { RECENT_DAYS } from "@/lib/constants";

export default function Home() {
  const m = manifest();
  const list = chains()
    .map((c) => ({ cvr: c.cvr, label: chainLabel(c), units: c.units }))
    .sort((a, b) => a.label.localeCompare(b.label, "da"));
  const largest = [...postcodes()]
    .sort((a, b) => b.units - a.units)
    .slice(0, 6)
    .map((p) => [p.postcode, p.city, p.units] as [string, string, number]);
  return (
    <Page>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,44rem)_1fr] lg:gap-16">
        <div className="grid content-start gap-6">
          <div className="grid gap-3">
            <h1 className="text-display font-bold lg:text-[2.5rem] lg:leading-[2.875rem]">Fødevarekontrol i dit postnummer</h1>
            <p className="max-w-[38rem] text-lead text-muted">
              Alle <span data-figure="units">{num(m.rows.units)}</span> fødevarevirksomheder fra Fødevarestyrelsens smileydata, med
              seneste kontrolresultat, dato og link til den officielle rapport.
            </p>
          </div>
          <PostcodeSearch largest={largest} />
          <SourceLine />
        </div>

        <aside className="grid content-start gap-8 lg:border-l lg:border-rule lg:pl-8" aria-label="Andre visninger">
          <ChainPicker chains={list} />
          <nav aria-label="Visninger" className="grid gap-4">
            <div>
              <Link href="/kaeder" className="tap text-body font-bold">
                Kæder og CVR-numre
              </Link>
              <p className="text-small text-muted">
                {num(list.length)} CVR-numre med mindst 10 enheder: resultater samlet pr. kæde.
              </p>
            </div>
            <div>
              <Link href="/seneste" className="tap text-body font-bold">
                Seneste anmærkninger
              </Link>
              <p className="text-small text-muted">
                {num(recent().units.length)} kontroller med anmærkninger de seneste {RECENT_DAYS} dage, efter dato.
              </p>
            </div>
            <div>
              <Link href="/kantiner" className="tap text-body font-bold">
                Kantiner
              </Link>
              <p className="text-small text-muted">{num(m.rows.canteens)} enheder med &ldquo;kantine&rdquo; i navnet.</p>
            </div>
            <div>
              <Link href="/metode" className="tap text-body font-bold">
                Data og metode
              </Link>
              <p className="text-small text-muted">Hvad resultaterne betyder, og hvad siden ikke viser.</p>
            </div>
          </nav>
        </aside>
      </div>
    </Page>
  );
}

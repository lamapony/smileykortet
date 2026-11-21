import Link from "next/link";
import { Page } from "@/components/Site";
import { PostcodeSearch } from "@/components/PostcodeSearch";
import { ChainPicker } from "@/components/ChainPicker";
import { SourceLine } from "@/components/SourceLine";
import { chainLabel, chains, manifest, postcodes } from "@/lib/data";
import { Distribution } from "@/components/Distribution";
import { num } from "@/lib/format";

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
      {/* Title across the page; below it the search and the national figures start on one line (GOV.UK two-thirds + one-third). */}
      <div className="grid max-w-[44rem] gap-3">
        <h1 className="text-display font-bold lg:text-[2.5rem] lg:leading-[2.875rem]">Fødevarekontrol i dit postnummer</h1>
        <p className="text-lead text-muted">
          Alle <span data-figure="units">{num(m.rows.units)}</span> fødevarevirksomheder fra Fødevarestyrelsens smileydata, med
          seneste kontrolresultat, dato og link til den officielle rapport.
        </p>
      </div>
      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
        <div className="grid content-start gap-6">
          <PostcodeSearch largest={largest} />
          {/* The second way in: a chain (CVR). Left column = ways in, right column = the national picture. */}
          <div className="grid max-w-[40rem] gap-2 pt-4">
            <ChainPicker chains={list} />
            <p className="text-small text-muted">
              Eller se <Link href="/kaeder">alle {num(list.length)} kæder</Link> med mindst 10 enheder, sorteret som du vil.
            </p>
          </div>
          {/* Short under the ways in; the full line closes the page under the national figures (round 3). */}
          <SourceLine short />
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

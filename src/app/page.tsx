import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";
import { PostcodeSearch } from "@/components/PostcodeSearch";
import { ChainPicker } from "@/components/ChainPicker";
import { SourceLine } from "@/components/SourceLine";
import { chainExtraNames, chainLabel, chains, manifest, postcodes } from "@/lib/data";
import { Distribution } from "@/components/Distribution";
import { num } from "@/lib/format";
import { HOME_TITLE, pageMeta, SITE_DESCRIPTION } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ title: HOME_TITLE, description: SITE_DESCRIPTION, path: "/", absolute: true });

export default function Home() {
  const m = manifest();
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
  const largest = [...postcodes()]
    .sort((a, b) => b.units - a.units)
    .slice(0, 6)
    .map((p) => [p.postcode, p.city, p.units] as [string, string, number]);
  return (
    <Page>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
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

        <aside className="grid content-start gap-10 lg:border-l lg:border-rule lg:pl-8" aria-label="Kæder og hele landet">
          <div className="grid gap-2">
            <ChainPicker chains={list} />
            <p className="text-small text-muted">
              Eller se <Link href="/kaeder" prefetch={false}>alle {num(list.length)} kæder</Link> med mindst 10 enheder, sorteret som du vil.
            </p>
          </div>
          <section aria-labelledby="landet" className="grid gap-3">
            <h2 id="landet" className="text-title font-bold">
              Hele landet
            </h2>
            <Distribution
              dist={{ total: m.rows.units, rated: m.rows.withResult, none: m.rows.withoutResult, counts: m.rows.latestCounts }}
              caption="Alle enheder, efter seneste offentliggjorte resultat"
            />
            <SourceLine short />
          </section>
        </aside>
      </div>
    </Page>
  );
}

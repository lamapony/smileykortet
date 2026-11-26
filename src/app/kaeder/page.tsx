import type { Metadata } from "next";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { ChainTable } from "@/components/ChainTable";
import { chainExtraNames, chainLabel, chains } from "@/lib/data";
import { num } from "@/lib/format";
import { CHAIN_MIN_UNITS } from "@/lib/constants";

export const metadata: Metadata = pageMeta({
  title: "Kæder og CVR-numre: kontrolresultater samlet",
  description: `Fødevarestyrelsens seneste kontrolresultater samlet for hver kæde og hvert CVR-nummer med mindst ${CHAIN_MIN_UNITS} enheder.`,
  path: "/kaeder",
});

export default function ChainsPage() {
  const rows = chains().map((c) => {
    const extraNames = chainExtraNames(c.cvr);
    return {
      cvr: c.cvr,
      label: chainLabel(c),
      ...(extraNames.length ? { extraNames } : {}),
      units: c.units,
      rated: c.rated,
      none: c.none,
      counts: c.counts,
      share1: c.share1,
      postcodes: c.postcodes,
    };
  });
  return (
    <Page>
      <div className="mx-auto grid max-w-[44rem] gap-6">
        <header className="grid gap-2">
          <h1 className="text-display font-bold">Kæder og CVR-numre</h1>
          <p className="text-lead text-muted">
            <span data-figure="chains">{num(rows.length)}</span> CVR-numre har mindst {CHAIN_MIN_UNITS} enheder i smileydata. Her er deres
            seneste kontrolresultater lagt sammen.
          </p>
          <p className="text-small text-muted">
            En kæde er her et CVR-nummer. Det kan være en butikskæde, en cateringvirksomhed eller en kommune med mange køkkener.
            Navnet er det, enhedernes navne oftest begynder med (fx &ldquo;Burger King&rdquo;). Andelen er af enhederne med et offentliggjort resultat (n). Enkelte
            virksomheder rangeres ikke.
          </p>
        </header>
        <ChainTable rows={rows} minUnits={CHAIN_MIN_UNITS} />
        <SourceLine extra={`CVR-numre med mindst ${CHAIN_MIN_UNITS} enheder`} />
      </div>
    </Page>
  );
}

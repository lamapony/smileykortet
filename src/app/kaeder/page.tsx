import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { ChainTable } from "@/components/ChainTable";
import { chainLabel, chainLabelNames, chains, manifest } from "@/lib/data";
import { num } from "@/lib/format";
import { share } from "@/lib/smiley-core.mjs";
import { CHAIN_MIN_UNITS } from "@/lib/constants";

export const metadata: Metadata = pageMeta({
  title: "Kæder og CVR-numre: kontrolresultater samlet",
  description: `Fødevarestyrelsens seneste kontrolresultater samlet for hver kæde og hvert CVR-nummer med mindst ${CHAIN_MIN_UNITS} enheder, med n ved hver andel.`,
  path: "/kaeder",
});

export default function ChainsPage() {
  const rows = chains().map((c) => ({
    cvr: c.cvr, label: chainLabel(c), named: chainLabelNames(c).length > 0, names: c.names, units: c.units, rated: c.rated, none: c.none,
    counts: c.counts, share1: c.share1, postcodes: c.postcodes,
  }));
  const m = manifest();
  const national = { rated: m.rows.withResult, counts: m.rows.latestCounts, share1: share(m.rows.latestCounts[1], m.rows.withResult) };
  return (
    <Page>
      <div className="grid max-w-[40rem] gap-6">
        <header className="grid gap-2">
          <h1 className="h1">Kæder og CVR-numre</h1>
          <p className="text-lead text-muted">
            <span data-figure="chains">{num(rows.length)}</span> CVR-numre har mindst {CHAIN_MIN_UNITS} enheder i smileydata. Her er deres
            seneste kontrolresultater lagt sammen.
          </p>
          {/* Body size since round 3 (this decides how every row is read), muted so it ranks below the lead. */}
          <p className="text-body text-muted">
            En kæde er et CVR-nummer: en butikskæde, et cateringfirma eller en kommune med mange køkkener. Navnet er de hyppigste første ord i
            enhedernes navne, eller CVR-nummeret, når intet navn går igen. Enkelte virksomheder rangeres ikke (<Link href="/metode#valg">metode</Link>).
          </p>
          <SourceLine extra={`CVR-numre med mindst ${CHAIN_MIN_UNITS} enheder`} short bare />
        </header>
        <ChainTable rows={rows} national={national} />
        <SourceLine extra={`CVR-numre med mindst ${CHAIN_MIN_UNITS} enheder`} />
      </div>
    </Page>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { ChainTable } from "@/components/ChainTable";
import { chainLabel, chains } from "@/lib/data";
import { num } from "@/lib/format";
import { CHAIN_MIN_UNITS } from "@/lib/constants";

export const metadata: Metadata = pageMeta({
  title: "Kæder og CVR-numre: kontrolresultater samlet",
  description: `Fødevarestyrelsens seneste kontrolresultater samlet for hver kæde og hvert CVR-nummer med mindst ${CHAIN_MIN_UNITS} enheder, med n ved hver andel.`,
  path: "/kaeder",
});

export default function ChainsPage() {
  const rows = chains().map((c) => ({ cvr: c.cvr, label: chainLabel(c), units: c.units, rated: c.rated, none: c.none, counts: c.counts, share1: c.share1, postcodes: c.postcodes }));
  return (
    <Page>
      <div className="grid max-w-[40rem] gap-6">
        <header className="grid gap-2">
          <h1 className="text-display font-bold">Kæder og CVR-numre</h1>
          <p className="text-lead text-muted">
            <span data-figure="chains">{num(rows.length)}</span> CVR-numre har mindst {CHAIN_MIN_UNITS} enheder i smileydata. Her er deres
            seneste kontrolresultater lagt sammen.
          </p>
          {/* Body size since round 3 (this decides how every row is read), muted so it ranks below the lead. */}
          <p className="text-body text-muted">
            En kæde er et CVR-nummer: en butikskæde, et cateringfirma eller en kommune med mange køkkener. Navnet er de hyppigste første ord i
            enhedernes navne. Enkelte virksomheder rangeres ikke (<Link href="/metode#valg">metode</Link>).
          </p>
          <SourceLine extra={`CVR-numre med mindst ${CHAIN_MIN_UNITS} enheder`} short bare />
        </header>
        <ChainTable rows={rows} />
        <SourceLine extra={`CVR-numre med mindst ${CHAIN_MIN_UNITS} enheder`} />
      </div>
    </Page>
  );
}

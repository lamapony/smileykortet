import type { Metadata } from "next";
import { Page } from "@/components/Site";
import { openGraph } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { RecentFeed } from "@/components/RecentFeed";
import { allUnits, recent } from "@/lib/data";
import { recentRow } from "@/lib/smiley-core.mjs";
import { RECENT_STEP } from "@/lib/constants";
import { longDate, num } from "@/lib/format";

export const metadata: Metadata = {
  title: "Seneste anmærkninger fra fødevarekontrollen",
  description: "Kontroller fra de seneste 30 dage, hvor Fødevarestyrelsen gav en anmærkning, efter dato og postnummerområde.",
  alternates: { canonical: "/seneste" },
  openGraph: openGraph("Seneste anmærkninger fra fødevarekontrollen", "/seneste"),
};

export default function RecentPage() {
  const r = recent();
  const from = new Date(`${r.today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - (r.days - 1));
  // Same rows as the first step of recent.json (built by recentRow too), so the static page already shows them.
  const typeById = new Map(allUnits().map((u) => [u.id, u.type]));
  const initial = r.units.slice(0, RECENT_STEP).map((u) => recentRow(u, typeById.get(u.id) ?? ""));
  return (
    <Page>
      <div className="mx-auto grid max-w-[44rem] gap-6">
        <header className="grid gap-2">
          <h1 className="text-display font-bold">Seneste anmærkninger</h1>
          <p className="text-lead text-muted">
            <span data-figure="recent">{num(r.units.length)}</span> enheder, hvis seneste kontrol mellem {longDate(from.toISOString())} og{" "}
            {longDate(r.today)} gav resultat 2, 3 eller 4. Nyeste først.
          </p>
          <p className="text-small text-muted">
            Listen er efter dato, ikke en rangering. Afgørelser kan påklages, og resultatet kan ændre sig. Se altid kontrolrapporten på
            findsmiley.dk.
          </p>
        </header>
        <RecentFeed initial={initial} total={r.units.length} />
        <SourceLine extra={`kontroller ${longDate(from.toISOString())} til ${longDate(r.today)}`} />
      </div>
    </Page>
  );
}

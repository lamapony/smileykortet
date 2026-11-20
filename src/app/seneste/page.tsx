import type { Metadata } from "next";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { RecentFeed } from "@/components/RecentFeed";
import { recent } from "@/lib/data";
import { date, num } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Seneste anmærkninger fra fødevarekontrollen",
  description: "Kontroller fra de seneste 30 dage, hvor Fødevarestyrelsen gav en anmærkning, efter dato og postnummerområde. Med link til hver kontrolrapport.",
  path: "/seneste",
});

export default function RecentPage() {
  const r = recent();
  const from = new Date(`${r.today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - (r.days - 1));
  return (
    <Page>
      <div className="grid max-w-[44rem] gap-6">
        <header className="grid gap-2">
          <h1 className="text-display font-bold">Seneste anmærkninger</h1>
          <p className="text-lead text-muted">
            <span data-figure="recent">{num(r.units.length)}</span> enheder, hvis seneste kontrol mellem {date(from.toISOString())} og{" "}
            {date(r.today)} gav resultat 2, 3 eller 4. Nyeste først.
          </p>
          <p className="text-small text-muted">
            Listen er efter dato, ikke en rangering. Afgørelser kan påklages, og resultatet kan ændre sig. Se altid kontrolrapporten på
            findsmiley.dk.
          </p>
          <SourceLine extra={`kontroller ${date(from.toISOString())} til ${date(r.today)}`} short bare />
        </header>
        <RecentFeed />
        <noscript>
          <p className="rounded-md border border-rule bg-surface p-4 text-body">
            Listen hentes i browseren og kræver JavaScript. Seneste anmærkninger for et postnummer står også på postnummerets side,
            som virker uden JavaScript.
          </p>
        </noscript>
        <SourceLine extra={`kontroller ${date(from.toISOString())} til ${date(r.today)}`} />
      </div>
    </Page>
  );
}

import type { Metadata } from "next";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { RecentFeed } from "@/components/RecentFeed";
import { CODES_HELP } from "@/components/ResultBlock";
import { recent } from "@/lib/data";
import { longDate, num } from "@/lib/format";
import { countRemarkCodes } from "@/lib/recent-filter";

export const metadata: Metadata = pageMeta({
  title: "Seneste anmærkninger fra fødevarekontrollen",
  description: "Kontroller fra de seneste 30 dage, hvor Fødevarestyrelsen gav en anmærkning, efter dato og postnummerområde.",
  path: "/seneste",
});

export default function RecentPage() {
  const r = recent();
  const initialCounts = countRemarkCodes(r.units.map((u) => u.result));
  const from = new Date(`${r.today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - (r.days - 1));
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
            findsmiley.dk.{" "}
            <a href={CODES_HELP} data-testid="codes-link">
              Hvad betyder resultatkoderne?
            </a>
          </p>
        </header>
        <RecentFeed initialCounts={initialCounts} />
        <SourceLine extra={`kontroller ${longDate(from.toISOString())} til ${longDate(r.today)}`} />
      </div>
    </Page>
  );
}

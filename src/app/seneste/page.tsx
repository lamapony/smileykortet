import type { Metadata } from "next";
import Link from "next/link";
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
  const byCode = ([2, 3, 4] as const).map((c) => [c, r.units.filter((u) => u.result === c).length] as const);
  const from = new Date(`${r.today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - (r.days - 1));
  return (
    <Page>
      <div className="grid max-w-[40rem] gap-6">
        <header className="grid gap-2">
          <h1 className="text-display font-bold">Seneste anmærkninger</h1>
          <p className="text-lead text-muted">
            <span data-figure="recent">{num(r.units.length)}</span> enheder, hvis seneste kontrol mellem {date(from.toISOString())} og{" "}
            {date(r.today)} gav resultat 2, 3 eller 4. Nyeste først.
          </p>
          {/* Counts per code (round 3): an aggregate, the same kind of figure as a distribution, never a ranking. */}
          <p className="text-body" data-testid="recent-codes">
            {byCode.map(([c, n], i) => (
              <span key={c}>
                {i === 0 ? "Hele landet: kode 2: " : i === 1 ? ", kode 3: " : " og kode 4: "}
                <b data-figure={`recent-${c}`}>{num(n)}</b>
              </span>
            ))}
            .
          </p>
          {/* One note instead of two (round 3): order, appeals and the retail wording. */}
          <p className="text-small text-muted">
            Listen er efter dato, ikke en rangering. For detailvirksomheder står kode 2 og 3 som &ldquo;Resultatkode&rdquo;; ordlyden er i
            kontrolrapporten (<Link href="/metode#betyder">om resultaterne</Link>). Afgørelser kan påklages, og resultatet kan ændre sig.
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

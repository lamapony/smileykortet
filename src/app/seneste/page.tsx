import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";
import { pageMeta } from "@/lib/seo";
import { SourceLine } from "@/components/SourceLine";
import { RecentFeed, type FeedRow } from "@/components/RecentFeed";
import { allUnits, recent } from "@/lib/data";
import { date, num } from "@/lib/format";
import { AREAS, areaLabel } from "@/lib/areas";
import { PAGE_SIZE } from "@/lib/constants";

export const metadata: Metadata = pageMeta({
  title: "Seneste anmærkninger fra fødevarekontrollen",
  description: "Kontroller fra de seneste 30 dage, hvor Fødevarestyrelsen gav en anmærkning, efter dato og postnummerområde. Med link til hver kontrolrapport.",
  path: "/seneste",
});

/** "436 med kode 2, 12 med kode 3 og 54 med kode 4": the same wording as distributions and chain rows. */
function splitText(counts: [2 | 3 | 4, number][]) {
  const parts = counts.filter(([, n]) => n).map(([c, n]) => `${num(n)} med kode ${c}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} og ${parts.at(-1)}` : (parts[0] ?? "");
}

export default function RecentPage() {
  const r = recent();
  const byCode = ([2, 3, 4] as const).map((c) => [c, r.units.filter((u) => u.result === c).length] as [2 | 3 | 4, number]);
  const from = new Date(`${r.today}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - (r.days - 1));
  const period = `kontroller ${date(from.toISOString())} til ${date(r.today)}`;
  // The first page of the feed is in the static HTML (v2 r2: without JavaScript the page had no rows at all).
  const typeById = new Map(allUnits().map((u) => [u.id, u.type]));
  const initial: FeedRow[] = r.units
    .slice(0, PAGE_SIZE)
    .map((u) => [u.id, u.name, u.address, u.postcode, u.city, u.result, u.date, u.url, typeById.get(u.id) ?? ""]);
  const dayTotals: Record<string, number> = {};
  for (const u of r.units) dayTotals[u.date] = (dayTotals[u.date] ?? 0) + 1;
  // Per postcode area, in fixed area order (an aggregate, like the select's counts; never an order by result).
  const areas = AREAS.map((a) => {
    const list = r.units.filter((u) => u.postcode[0] === a);
    return { area: a, n: list.length, split: splitText(([2, 3, 4] as const).map((c) => [c, list.filter((u) => u.result === c).length])) };
  });
  return (
    <Page>
      {/* v2 r2: the result-page pattern. Answer in the header, the finder (area select and feed) next, the area overview, the
          notes and the full source line in the evidence column from 1024px (after the feed on phones). */}
      <div className="result-grid">
        <header className="grid max-w-[44rem] content-start gap-3 [grid-area:head]">
          <h1 className="h1">Seneste anmærkninger</h1>
          <p className="-mt-2 text-body text-muted">
            Kontroller mellem {date(from.toISOString())} og {date(r.today)}, hvor enhedens seneste kontrol gav resultat 2, 3 eller 4.
          </p>
          <p className="text-lead" data-testid="recent-codes">
            <b data-figure="recent">{num(r.units.length)}</b> enheder i hele landet:{" "}
            {byCode.map(([c, n], i) => (
              <span key={c}>
                <b data-figure={`recent-${c}`}>{num(n)}</b> med kode&nbsp;{c}
                {i === 0 ? ", " : i === 1 ? " og " : ""}
              </span>
            ))}
            . <Link href="/metode#betyder">Hvad resultaterne betyder</Link>.
          </p>
          <SourceLine extra={period} short bare />
        </header>

        <section aria-labelledby="feed-titel" className="grid min-w-0 max-w-[40rem] content-start gap-3 [grid-area:units]">
          <h2 id="feed-titel" className="sr-only">
            Anmærkninger efter dato
          </h2>
          <noscript>
            <p className="rounded-md border border-rule bg-surface p-4 text-body">
              Valget af område kræver JavaScript; herunder står de {num(initial.length)} nyeste for hele landet. Et postnummers seneste
              anmærkninger står også på postnummerets side, som virker uden JavaScript: <Link href="/">søg på forsiden</Link>.
            </p>
          </noscript>
          <RecentFeed initial={initial} total={r.units.length} dayTotals={dayTotals} />
          <SourceLine extra={period} short />
        </section>

        <div className="rg-side grid content-start gap-10 [grid-area:side]">
          <section aria-labelledby="omraader" className="grid content-start gap-3">
            <h2 id="omraader" className="text-title font-bold">
              Efter postnummerområde
            </h2>
            <p className="text-small text-muted">Antal enheder med anmærkning i perioden. Et område er postnumrene med samme første ciffer.</p>
            <ul className="border-t border-rule" data-testid="recent-areas">
              {areas.map((a) => (
                <li key={a.area} className="grid gap-x-4 border-b border-rule py-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <span className="text-body">{areaLabel(a.area)}</span>
                  <span className="num text-small sm:text-right">
                    <b data-figure="area-n">{num(a.n)}</b>
                    {a.split ? <span className="text-muted">: {a.split}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
            <SourceLine extra={period} short />
          </section>
          <section aria-labelledby="om-listen" className="grid content-start gap-3">
            <h2 id="om-listen" className="text-title font-bold">
              Om listen
            </h2>
            {/* One note instead of two (round 3): order, appeals and the retail wording. */}
            <p className="text-small text-muted">
              Listen er efter dato, ikke en rangering. For detailvirksomheder står kode 2 og 3 som &ldquo;Resultatkode&rdquo;; ordlyden er i
              kontrolrapporten (<Link href="/metode#betyder">hvad resultaterne betyder</Link>). Afgørelser kan påklages, og resultatet kan
              ændre sig.
            </p>
            <SourceLine extra={period} />
          </section>
        </div>
      </div>
    </Page>
  );
}

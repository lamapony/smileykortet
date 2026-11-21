import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";

// Own title and no canonical: the layout's canonical ("/") would otherwise tell search engines the 404 is the home page.
export const metadata: Metadata = {
  title: "Siden findes ikke",
  description: "Adressen passer ikke til en side på Smileykortet.",
  alternates: { canonical: null },
  robots: { index: false, follow: true },
  openGraph: { title: "Siden findes ikke", description: "Adressen passer ikke til en side på Smileykortet." },
  twitter: { title: "Siden findes ikke", description: "Adressen passer ikke til en side på Smileykortet." },
};

export default function NotFound() {
  return (
    <Page>
      <div className="grid max-w-[40rem] gap-4">
        <h1 className="h1">Siden findes ikke</h1>
        <p className="text-lead text-muted">
          Der er ingen side på denne adresse. Var det et postnummer eller en kæde, så findes det ikke i datasættet: postnumre uden
          fødevarevirksomheder har ingen side, og kæder er CVR-numre med mindst 10 enheder.
        </p>
        <ul className="border-t border-rule [&>li]:border-b [&>li]:border-rule">
          <li>
            <Link href="/" className="tap">Søg på postnummer eller by</Link>
          </li>
          <li>
            <Link href="/kaeder" className="tap">Alle kæder med mindst 10 enheder</Link>
          </li>
          <li>
            <Link href="/seneste" className="tap">Seneste anmærkninger</Link>
          </li>
          <li>
            <Link href="/kantiner" className="tap">Kantiner</Link>
          </li>
          <li>
            <Link href="/metode" className="tap">Data og metode</Link>
          </li>
        </ul>
      </div>
    </Page>
  );
}

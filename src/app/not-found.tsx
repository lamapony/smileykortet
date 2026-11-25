import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/components/Site";
import { defaultSocial } from "@/lib/seo";

const TITLE = "Siden findes ikke";
const DESCRIPTION = "Adressen passer ikke til et postnummer eller en kæde i Smileykortet. Søg på postnummer eller by, eller se alle kæder.";

// Without its own metadata the 404 inherited the home title and description, so a mistyped or outdated link read as the
// home page in the browser tab, the history list, a screen reader's page announcement and a shared preview. Still no
// canonical and no og:url (see defaultSocial).
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { ...defaultSocial.openGraph, title: TITLE, description: DESCRIPTION },
  twitter: { ...defaultSocial.twitter, title: TITLE, description: DESCRIPTION },
};

export default function NotFound() {
  return (
    <Page>
      <div className="mx-auto grid max-w-[44rem] gap-4">
        <h1 className="text-display font-bold">Siden findes ikke</h1>
        <p className="text-lead text-muted">
          Adressen passer ikke til et postnummer eller en kæde i datasættet. Postnumre uden fødevarevirksomheder har ingen side.
        </p>
        <p>
          <Link href="/" prefetch={false} className="tap font-bold">Søg på postnummer</Link> eller se <Link href="/kaeder" prefetch={false}>alle kæder</Link>.
        </p>
      </div>
    </Page>
  );
}

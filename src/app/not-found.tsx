import Link from "next/link";
import { Page } from "@/components/Site";
import { MissingPage } from "@/components/MissingPage";
import { PostcodeSearch } from "@/components/PostcodeSearch";
import { SourceLine } from "@/components/SourceLine";
import { postcodes } from "@/lib/data";

/**
 * Old links land here when a data refresh removes a page (a chain under 10 units, a postcode without units). The page
 * says why and puts the postcode search right here, so the reader is one step from a list instead of at a dead end.
 */
export default function NotFound() {
  const largest = [...postcodes()]
    .sort((a, b) => b.units - a.units)
    .slice(0, 6)
    .map((p) => [p.postcode, p.city, p.units] as [string, string, number]);
  return (
    <Page>
      <div className="mx-auto grid max-w-[44rem] gap-6">
        <div className="grid gap-3">
          <h1 className="text-display font-bold">Siden findes ikke</h1>
          <MissingPage />
        </div>
        <PostcodeSearch largest={largest} />
        <p className="text-small text-muted">
          Eller gå til <Link href="/">forsiden</Link> eller se <Link href="/kaeder">alle kæder</Link>.
        </p>
        <SourceLine short />
      </div>
    </Page>
  );
}

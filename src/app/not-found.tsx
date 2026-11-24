import Link from "next/link";
import { Page } from "@/components/Site";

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

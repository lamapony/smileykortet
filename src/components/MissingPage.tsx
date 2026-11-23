"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { loadJson } from "@/lib/client-data";
import { classifyMissing, nearestPostcodes, type Missing } from "@/lib/missing-page";
import { num } from "@/lib/format";
import { CHAIN_MIN_UNITS } from "@/lib/constants";

type Pc = [postcode: string, city: string, units: number];

/**
 * The 404 explains what the address most likely meant (a postcode with no units, a chain under 10 units) and, for a
 * postcode, links the nearest postcodes that have a page. Rendered generic first; the path is read after hydration.
 */
export function MissingPage() {
  const [missing, setMissing] = useState<Missing>({ kind: "other" });
  const [near, setNear] = useState<Pc[] | null>(null);

  useEffect(() => {
    const m = classifyMissing(window.location.pathname);
    setMissing(m);
    if (m.kind !== "postcode") return;
    loadJson<Pc[]>("/data/postcodes.json")
      .then((d) => setNear(nearestPostcodes(d, m.postcode)))
      .catch(() => setNear([]));
  }, []);

  return (
    <div className="grid gap-3" data-testid="missing" data-kind={missing.kind}>
      <p className="text-lead text-muted">
        {missing.kind === "postcode" ? (
          <>Der er ingen fødevarevirksomheder med postnummer {missing.postcode} i datasættet, så postnummeret har ingen side.</>
        ) : missing.kind === "postcode-format" ? (
          <>Et postnummer har fire cifre, fx 2200.</>
        ) : missing.kind === "chain" ? (
          <>
            Ingen kæde med CVR {missing.cvr} har mindst {CHAIN_MIN_UNITS} enheder i datasættet. En kæde har kun en side, så længe den har mindst{" "}
            {CHAIN_MIN_UNITS} enheder.
          </>
        ) : (
          <>Adressen passer ikke til et postnummer eller en kæde i datasættet. Postnumre uden fødevarevirksomheder har ingen side.</>
        )}
      </p>
      {missing.kind === "chain" && (
        <p>
          <Link href="/kaeder" className="tap font-bold">
            Se alle kæder med mindst {CHAIN_MIN_UNITS} enheder
          </Link>
        </p>
      )}
      {missing.kind === "postcode" && near && near.length > 0 && (
        <div className="grid gap-2">
          <p className="text-small text-muted" id="near-label">
            Nærmeste postnumre i nummerrækken med enheder:
          </p>
          <ul className="grid gap-1 sm:max-w-[40rem] sm:grid-cols-2" aria-labelledby="near-label" data-testid="near">
            {near.map((p) => (
              <li key={p[0]}>
                <Link href={`/postnummer/${p[0]}`} className="tap gap-1">
                  <span className="font-bold">{p[0]}</span> {p[1]}
                </Link>{" "}
                <span className="text-small text-muted">({p[2] === 1 ? "1 enhed" : `${num(p[2])} enheder`})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

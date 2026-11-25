import { RECENT_DAYS } from "@/lib/constants";
import { longDate, num } from "@/lib/format";
import type { Unit } from "@/lib/types";
import { SourceLine } from "./SourceLine";
import { UnitRow } from "./UnitRow";

/**
 * Canteens whose latest published inspection in the 30 days up to `fetchDate` had a remark (result 2, 3 or 4),
 * newest first. Mirrors the 30-day remark section on postcode and chain pages, with an explicit quiet state when
 * none of the `total` canteens had a remark in the window.
 */
export function CanteenRecent({ recent, total, fetchDate }: { recent: Unit[]; total: number; fetchDate: string }) {
  return (
    <section aria-labelledby="seneste" className="grid gap-3" data-testid="canteen-recent">
      <h2 id="seneste" className="text-title font-bold">
        Anmærkninger de seneste {RECENT_DAYS} dage
      </h2>
      {recent.length ? (
        <>
          <p className="text-small text-muted">
            <span data-figure="recent">{num(recent.length)}</span> {recent.length === 1 ? "kantine" : "kantiner"} har som seneste resultat 2, 3 eller 4
            fra en kontrol i de {RECENT_DAYS} dage op til {longDate(fetchDate)}. Nyeste først.
          </p>
          <ul className="border-t border-rule">
            {recent.map((u) => (
              <UnitRow key={u.id} unit={u} compact />
            ))}
          </ul>
        </>
      ) : (
        <p className="text-body text-muted" data-testid="no-recent">
          Ingen af de {num(total)} kantiner har som seneste resultat en anmærkning fra de seneste {RECENT_DAYS} dage
          (til og med {longDate(fetchDate)}).
        </p>
      )}
      <SourceLine extra="enheder med kantine i navnet" short />
    </section>
  );
}

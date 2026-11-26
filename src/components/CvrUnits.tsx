"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import type { ClientShard, Unit } from "@/lib/types";
import { decodeShard, loadJson } from "@/lib/client-data";
import { cvrShard } from "@/lib/smiley-core.mjs";
import { num } from "@/lib/format";
import { UnitRow } from "./UnitRow";
import { failure, LoadError, type LoadFailure } from "./LoadError";

/** public/data/cvr/<NN>.json: CVR number -> [postcode, unit id] for every CVR with 1-9 units. */
type CvrIndex = Record<string, [postcode: string, id: string][]>;
type State = { kind: "loading" } | { kind: "none" } | { kind: "units"; units: Unit[]; hidden: number } | { kind: "error"; error: LoadFailure };

/** "CVR-nummer 33368127 har 4 enheder i smileydata, sorteret efter navn. ..." */
function found(cvr: string, shown: number, hidden: number): string {
  const n = shown + hidden;
  const notShown = !hidden ? "" : ` ${hidden === n ? (n === 1 ? "Den" : "De") : `${num(hidden)} af dem`} har intet gyldigt postnummer i datasættet og vises ikke her.`;
  return `CVR-nummer ${cvr} har ${n === 1 ? "1 enhed" : `${num(n)} enheder`} i smileydata${shown > 1 ? ", sorteret efter navn" : ""}.${notShown} Kædesider findes kun for CVR-numre med mindst 10 enheder.`;
}

const byName = (a: Unit, b: Unit) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

/**
 * The units of a CVR number that is not a chain (fewer than 10 units), found through the CVR index and read from their
 * postcode files: name, address, postcode, latest result and report link, as on a postcode page. Alphabetical, never
 * by result. `source` is the source line, rendered under the list. The number itself is never sent: only the index file
 * for its first two digits and the units' postcode files are fetched, from this site.
 */
export function CvrUnits({ cvr, source }: { cvr: string; source?: ReactNode }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const headingId = useId();

  useEffect(() => {
    let live = true;
    // CVR numbers start at 10000000; a leading 0 has no index file (a 404 would read as "snapshot gone").
    if (!/^[1-9]\d{7}$/.test(cvr)) {
      setState({ kind: "none" });
      return;
    }
    setState({ kind: "loading" });
    loadJson<CvrIndex>(`/data/cvr/${cvrShard(cvr)}.json`)
      .then(async (index) => {
        const refs = index[cvr];
        if (!refs) return live && setState({ kind: "none" });
        // A unit without a valid postcode is in no postcode file, so it can be counted but not shown.
        const shown = refs.filter((r) => /^\d{4}$/.test(r[0]));
        const ids = new Set(shown.map((r) => r[1]));
        const shards = await Promise.all([...new Set(shown.map((r) => r[0]))].map((pc) => loadJson<ClientShard>(`/data/pc/${pc}.json`)));
        const units = shards.flatMap(decodeShard).filter((u) => ids.has(u.id)).sort(byName);
        if (live) setState({ kind: "units", units, hidden: refs.length - shown.length });
      })
      .catch((err) => live && setState({ kind: "error", error: failure(err) }));
    return () => {
      live = false;
    };
  }, [cvr, attempt]);

  return (
    <div className="grid gap-2" data-testid="cvr-units">
      <p className="text-small" role="status" data-testid="cvr-msg">
        {state.kind === "loading"
          ? `Henter enheder med CVR-nummer ${cvr} ...`
          : state.kind === "none"
            ? `CVR-nummer ${cvr} har ingen enheder i Fødevarestyrelsens smileydata. Find enheden under postnummer eller by.`
            : state.kind === "units"
              ? found(cvr, state.units.length, state.hidden)
              : ""}
      </p>
      {state.kind === "error" && <LoadError kind={state.error} what="Enhederne" onRetry={() => setAttempt((a) => a + 1)} />}
      {state.kind === "units" && state.units.length > 0 && (
        <>
          {/* The rows' names are h3: this keeps the heading order under the page's h1 (the sidebar has no h2 above). */}
          <h2 id={headingId} className="sr-only">
            Enheder med CVR-nummer {cvr}
          </h2>
          <ul className="stack border-t border-rule" aria-labelledby={headingId}>
            {state.units.map((u) => (
              <UnitRow key={u.id} unit={u} />
            ))}
          </ul>
          {source}
        </>
      )}
    </div>
  );
}

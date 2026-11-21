"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { num } from "@/lib/format";

/** Native select of all chains (CVR with >= 10 units), alphabetical by label. */
export function ChainPicker({ chains }: { chains: { cvr: string; label: string; units: number }[] }) {
  const router = useRouter();
  const [cvr, setCvr] = useState("");
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (cvr) router.push(`/kaede/${cvr}`);
      }}
    >
      <label htmlFor="chain" className="text-body font-bold">
        Vælg en kæde
      </label>
      <div className="flex gap-2">
        <select id="chain" className="field min-h-[44px] min-w-0 flex-1 text-body" value={cvr} onChange={(e) => setCvr(e.target.value)}>
          <option value="">Vælg kæde</option>
          {chains.map((c) => (
            <option key={c.cvr} value={c.cvr}>
              {c.label} (CVR {c.cvr}, {num(c.units)} enheder)
            </option>
          ))}
        </select>
        {/* A submit looks like every other submit ("Vis"): filled petrol, pale while nothing is chosen (round 3). */}
        <button type="submit" className="btn bg-accent text-surface disabled:border-rule disabled:bg-transparent disabled:text-muted" disabled={!cvr}>
          Åbn
        </button>
      </div>
    </form>
  );
}

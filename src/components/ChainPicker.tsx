"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { num } from "@/lib/format";

/** Native select of all chains (CVR with >= 10 units), alphabetical by label. */
export function ChainPicker({ chains }: { chains: { cvr: string; label: string; keys: string[]; units: number }[] }) {
  const router = useRouter();
  const [cvr, setCvr] = useState("");
  const [missing, setMissing] = useState(false);
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (cvr) router.push(`/kaede/${cvr}`);
        else {
          setMissing(true);
          document.getElementById("chain")?.focus();
        }
      }}
    >
      <label htmlFor="chain" className="text-body font-bold">
        Vælg en kæde
      </label>
      <div className="flex gap-2">
        <select
          id="chain"
          className="field min-h-[44px] min-w-0 flex-1 text-body"
          value={cvr}
          aria-invalid={missing || undefined}
          aria-describedby={missing ? "chain-error" : undefined}
          onChange={(e) => {
            setCvr(e.target.value);
            setMissing(false);
          }}
        >
          <option value="">Vælg kæde</option>
          {chains.map((c) => (
            <option key={c.cvr} value={c.cvr}>
              {c.keys.length ? `${c.label} (CVR ${c.cvr}, ${num(c.units)} enheder)` : `${c.label} (${num(c.units)} enheder)`}
            </option>
          ))}
        </select>
        {/* A submit looks like every other submit ("Vis"): filled petrol, never disabled (GOV.UK); an empty choice says why (round 3). */}
        <button type="submit" className="btn bg-accent text-surface">
          Åbn
        </button>
      </div>
      <noscript>
        <p className="text-small text-muted">
          Uden JavaScript: se <a href="/kaeder">alle kæder</a>.
        </p>
      </noscript>
      {missing && (
        <p id="chain-error" role="alert" className="text-body font-bold text-[var(--r4)]" data-testid="chain-error">
          Vælg en kæde på listen først.
        </p>
      )}
    </form>
  );
}

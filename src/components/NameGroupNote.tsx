import type { ReactNode } from "react";
import type { NameGroup } from "@/lib/name-groups";
import { num } from "@/lib/format";

/**
 * Under a chain finder: the typed name is carried by units outside the chains (franchises such as REMA 1000, where every
 * shop has its own CVR number). Says how many and why they are not a chain, then where to find one (`children`).
 */
export function NameGroupNote({ group, typed, min, className = "text-body", children }: { group: NameGroup; typed: string; min: number; className?: string; children: ReactNode }) {
  const [units, cvrs, noCvr] = group;
  const under = cvrs > 0 ? `De hører under ${num(cvrs)} ${cvrs === 1 ? "CVR-nummer" : `CVR-numre med under ${min} enheder hver`}` : "";
  const without = noCvr > 0 ? (cvrs > 0 ? `, og ${num(noCvr)} har intet CVR-nummer i data` : "De har intet CVR-nummer i data") : "";
  return (
    <p className={className} data-testid="name-group">
      Uden for kæderne har <span data-figure="name-group-units">{num(units)}</span> enheder et navn, der begynder med &ldquo;{typed}&rdquo;.{" "}
      {under}
      {without}, så de er ikke en kæde her. {children}
    </p>
  );
}

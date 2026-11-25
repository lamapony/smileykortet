"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { cvrQuery, findChains, type ChainOption } from "@/lib/chain-search";
import { num } from "@/lib/format";
import { findNameGroup, type NameGroups } from "@/lib/name-groups";
import { CHAIN_MIN_UNITS } from "@/lib/constants";
import { NameGroupNote } from "./NameGroupNote";

/**
 * Type-ahead over all chains (CVR with >= 10 units): matches any of a chain's names (føtex finds "Netto, føtex, Bilka")
 * or the start of its CVR number. Enter opens the first match. The typed text stays in the browser.
 */
export function ChainPicker({ chains, nameGroups }: { chains: ChainOption[]; nameGroups: NameGroups }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [empty, setEmpty] = useState(false);
  const listId = useId();
  const msgId = useId();
  const hits = useMemo(() => findChains(chains, q), [chains, q]);
  const typed = q.trim();
  const digits = cvrQuery(typed);
  // Units outside the chains with the typed name (REMA 1000 is 443 CVR numbers), so "no chain" is not read as "not here".
  const group = useMemo(() => findNameGroup(nameGroups, typed), [nameGroups, typed]);

  return (
    <div className="grid gap-2">
      <form
        className="grid gap-2"
        role="search"
        aria-label="Find en kæde"
        onSubmit={(e) => {
          e.preventDefault();
          if (!typed) return setEmpty(true);
          if (hits[0]) router.push(`/kaede/${hits[0].cvr}`);
        }}
      >
        <label htmlFor="chain" className="text-body font-bold">
          Kæde eller CVR-nummer
        </label>
        <div className="flex gap-2">
          <input
            id="chain"
            className="field min-w-0 flex-1 text-body"
            type="search"
            enterKeyHint="go"
            autoComplete="off"
            spellCheck={false}
            placeholder="fx føtex eller 35954716"
            value={q}
            aria-describedby={msgId}
            aria-controls={hits.length ? listId : undefined}
            onChange={(e) => {
              setQ(e.target.value);
              setEmpty(false);
            }}
          />
          <button type="submit" className="btn min-h-[52px]">
            Åbn
          </button>
        </div>
      </form>
      <p id={msgId} className="text-small" role="status" data-testid="chain-msg">
        {empty
          ? "Skriv navnet på en kæde eller et CVR-nummer."
          : typed && hits.length === 0
            ? digits && digits.length >= 8
              ? `CVR-nummer ${digits} er ikke en kæde i datasættet. Kæder er CVR-numre med mindst 10 enheder; find enheden under postnummer eller by.`
              : `Ingen kæde med mindst 10 enheder ${digits ? "har et CVR-nummer, der begynder med" : "har et navn, der begynder med"} “${typed}”.`
            : ""}
      </p>
      {hits.length > 0 && (
        <ul id={listId} className="grid gap-1" aria-label="Kæder der matcher" data-testid="chain-hits">
          {hits.map((c) => (
            <li key={c.cvr}>
              <Link
                href={`/kaede/${c.cvr}`}
                prefetch={false}
                className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-x-3 rounded-md border border-rule bg-surface px-3 py-2 text-body text-ink no-underline"
              >
                <span className="font-bold">{c.label}</span>
                <span className="text-small text-muted">
                  CVR {c.cvr}, {num(c.units)} enheder
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {group && (
        <NameGroupNote group={group} typed={typed} min={CHAIN_MIN_UNITS} className="text-small">
          <a
            href="#pc"
            onClick={(e) => {
              // The postcode field is on this page: focus it (a phone opens its keyboard) instead of only scrolling.
              const field = document.getElementById("pc");
              if (!field) return;
              e.preventDefault();
              field.scrollIntoView({ block: "center" });
              field.focus({ preventScroll: true });
            }}
          >
            Find en af dem via postnummer eller by
          </a>
          .
        </NameGroupNote>
      )}
    </div>
  );
}

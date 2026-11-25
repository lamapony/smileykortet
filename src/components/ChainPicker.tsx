"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { cvrQuery, findChains, matchedName, type ChainOption } from "@/lib/chain-search";
import { handFilter } from "@/lib/handoff";
import { num } from "@/lib/format";

/**
 * Type-ahead over all chains (CVR with >= 10 units): matches any of a chain's names (føtex finds "Netto, føtex, Bilka")
 * or the start of its CVR number. Enter opens the first match. The typed text stays in the browser.
 * When the words point at one of several names (Bilka), the chain page opens its unit list filtered on that name.
 */
export function ChainPicker({ chains }: { chains: ChainOption[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [empty, setEmpty] = useState(false);
  const listId = useId();
  const msgId = useId();
  const hits = useMemo(() => findChains(chains, q), [chains, q]);
  const typed = q.trim();
  const digits = cvrQuery(typed);
  // Hand the matched brand to the chain page's unit filter, in memory only (never the URL).
  const open = (c: ChainOption) => handFilter(`/kaede/${c.cvr}`, matchedName(c, typed));

  return (
    <div className="grid gap-2">
      <form
        className="grid gap-2"
        role="search"
        aria-label="Find en kæde"
        onSubmit={(e) => {
          e.preventDefault();
          if (!typed) return setEmpty(true);
          if (!hits[0]) return;
          open(hits[0]);
          router.push(`/kaede/${hits[0].cvr}`);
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
                onClick={(e) => {
                  // A new tab or window would not see the hand-over, so it must not linger for a later visit here.
                  if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) open(c);
                }}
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
    </div>
  );
}

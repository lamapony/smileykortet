"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { loadJson } from "@/lib/client-data";
import { matchTowns } from "@/lib/search";
import { findChains, type ChainOption } from "@/lib/chain-search";
import { num } from "@/lib/format";
import { UnitList } from "./UnitList";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Pc = [postcode: string, city: string, units: number];

/**
 * Home search: pick a postcode (or type a town), then filter its units by name. The choice lives in the URL hash.
 * `chains` (the home chain list) lets a brand typed here ("Netto") point to its chain instead of a silent dead end.
 */
export function PostcodeSearch({ largest, chains = [] }: { largest: Pc[]; chains?: ChainOption[] }) {
  const [index, setIndex] = useState<Pc[] | null>(null);
  const [indexError, setIndexError] = useState<LoadFailure | null>(null);
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<Pc | null>(null);
  // What to do once the chosen postcode's section has rendered (set by `choose`, consumed by the effect below).
  const after = useRef({ scroll: false, focus: false });
  // Bumped on every choice, so choosing the postcode that is already shown still scrolls and focuses.
  const [turn, setTurn] = useState(0);

  const loadIndex = () => {
    if (index) return Promise.resolve(index);
    setIndexError(null);
    return loadJson<Pc[]>("/data/postcodes.json")
      .then((d) => {
        setIndex(d);
        return d;
      })
      .catch((err) => {
        setIndexError(failure(err));
        return null;
      });
  };

  // Restore a postcode from the hash (#postnummer=2200) on load.
  useEffect(() => {
    const m = /postnummer=(\d{4})/.exec(window.location.hash);
    if (!m) return;
    loadIndex().then((d) => {
      const hit = d?.find((p) => p[0] === m[1]);
      if (hit) choose(hit);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const suggestions = useMemo(() => {
    const s = q.trim();
    if (!index || !s || (chosen && s === chosen[0])) return [];
    if (/^\d+$/.test(s)) return index.filter((p) => p[0].startsWith(s)).slice(0, 8);
    return matchTowns(index, (p) => p[1], s);
  }, [index, q, chosen]);

  /**
   * `focus` is for a reader's own choice: the pressed quick pick or suggestion disappears once a postcode is chosen, so
   * without it keyboard focus fell back to <body> and a screen reader announced nothing. Not used when the hash is
   * restored on load, which must not steal focus.
   */
  const choose = (p: Pc, { scroll = true, focus = false } = {}) => {
    after.current = { scroll, focus };
    setTurn((t) => t + 1);
    setChosen(p);
    setQ(p[0]);
    history.replaceState(null, "", `#postnummer=${p[0]}`);
  };

  // Runs after the section exists in the DOM, also when `choose` was called from a promise (form submit, hash restore).
  useEffect(() => {
    if (!turn) return;
    const { scroll, focus } = after.current;
    after.current = { scroll: false, focus: false };
    const title = document.getElementById("pc-title");
    if (!title) return;
    // Bring the list to the top of the screen on phones; instant, so reduced-motion users are not affected.
    if (scroll) title.scrollIntoView({ block: "start" });
    // Moving focus off the field also closes a phone keyboard that would cover the list.
    if (focus) title.focus({ preventScroll: true });
  }, [turn]);

  const notFound = index && /^\d{4}$/.test(q.trim()) && !index.some((p) => p[0] === q.trim());
  // Text that starts no town: usually a unit's name, a brand or a street. Queries with digits are postcodes (above).
  const typed = q.trim();
  const noTown = Boolean(index && typed && !/\d/.test(typed) && suggestions.length === 0 && !chosen);
  const chainHits = noTown ? findChains(chains, typed, 3) : [];

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          loadIndex().then((d) => {
            const hit = d?.find((p) => p[0] === q.trim()) ?? suggestions[0];
            if (hit) choose(hit, { focus: true });
          });
        }}
      >
        <label htmlFor="pc" className="text-lead font-bold">
          Postnummer eller by
        </label>
        <div className="flex gap-2">
          <input
            id="pc"
            className="field min-w-0 flex-1"
            inputMode="search"
            autoComplete="postal-code"
            placeholder="fx 2200 eller Aarhus"
            value={q}
            aria-describedby="pc-nomatch"
            onFocus={() => loadIndex()}
            onChange={(e) => {
              setQ(e.target.value);
              if (chosen && e.target.value !== chosen[0]) setChosen(null);
            }}
          />
          <button type="submit" className="btn min-h-[52px] bg-accent text-surface">
            Vis
          </button>
        </div>
      </form>

      {indexError && <LoadError kind={indexError} what="Postnumrene" />}
      {notFound && !chosen && (
        <p className="text-body" data-testid="pc-notfound">
          Der er ingen fødevarevirksomheder med postnummer {q.trim()} i datasættet.
        </p>
      )}
      {/* Always in the DOM so the text is announced when it appears; sr-only while empty, so it takes no grid gap. */}
      <p id="pc-nomatch" className={noTown ? "text-body" : "sr-only"} role="status" data-testid="pc-nomatch">
        {noTown
          ? `Ingen by i datasættet begynder med “${typed}”. Søg på postnummer eller by, og filtrer derefter listen på navn eller adresse.`
          : ""}
      </p>
      {chainHits.length > 0 && (
        <div className="grid gap-1">
          <p className="text-small text-muted" id="pc-chains-label">
            Kæder med mindst 10 enheder, der matcher:
          </p>
          <ul className="grid gap-1" aria-labelledby="pc-chains-label" data-testid="pc-chain-hits">
            {chainHits.map((c) => (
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
        </div>
      )}
      {suggestions.length > 0 && (
        <ul className="grid gap-1" aria-label="Forslag">
          {suggestions.map((p) => (
            <li key={p[0]}>
              <button
                type="button"
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border border-rule bg-surface px-3 text-left text-body"
                onClick={() => choose(p, { focus: true })}
              >
                <span>
                  <span className="font-bold">{p[0]}</span> {p[1]}
                </span>
                <span className="text-small text-muted">{num(p[2])} enheder</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!chosen && suggestions.length === 0 && (
        <div className="grid gap-2">
          <p className="text-small text-muted" id="largest-label">
            Postnumre med flest enheder:
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:max-w-[40rem] sm:grid-cols-3" aria-labelledby="largest-label">
            {largest.map((p) => (
              <li key={p[0]}>
                <button type="button" className="btn w-full justify-start bg-transparent px-3 text-small font-normal" onClick={() => choose(p, { focus: true })}>
                  <span className="font-bold">{p[0]}</span>&nbsp;{p[1]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {chosen && (
        <section aria-labelledby="pc-title" className="grid scroll-mt-2 gap-3" data-testid="pc-result">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="pc-title" tabIndex={-1} className="scroll-mt-2 text-title font-bold">
              {chosen[0]} {chosen[1]}
            </h2>
            <Link href={`/postnummer/${chosen[0]}`} prefetch={false} className="tap text-small">
              Fordeling og seneste anmærkninger for {chosen[0]}
            </Link>
          </div>
          <UnitList key={chosen[0]} src={`/data/pc/${chosen[0]}.json`} kind="shard" total={chosen[2]} showPostcode={false} />
        </section>
      )}
    </div>
  );
}

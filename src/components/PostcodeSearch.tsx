"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { loadJson } from "@/lib/client-data";
import { findByName, fold, nameEntries, type NameEntry } from "@/lib/search";
import { NAME_PARTS } from "@/lib/smiley-core.mjs";
import { num } from "@/lib/format";
import { UnitList } from "./UnitList";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Pc = [postcode: string, city: string, units: number];
type NamePart = [postcode: string, names: string[]][];

const MAX_NAME_ROWS = 8;
const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;

/**
 * Home search: pick a postcode (or type a town, or a place's name), then filter its units by name. The postcode lives in
 * the URL hash; the name never does. A name is looked up in the nationwide name list, which is fetched whole (every
 * part), so no request depends on what was typed.
 */
export function PostcodeSearch({ largest }: { largest: Pc[] }) {
  const [index, setIndex] = useState<Pc[] | null>(null);
  const [indexError, setIndexError] = useState<LoadFailure | null>(null);
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<Pc | null>(null);
  const [filter, setFilter] = useState("");
  const [names, setNames] = useState<NameEntry[] | null>(null);
  const [namesError, setNamesError] = useState<LoadFailure | null>(null);
  const namesRequest = useRef<Promise<NameEntry[] | null> | null>(null);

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

  const loadNames = () => {
    if (!namesRequest.current) {
      setNamesError(null);
      namesRequest.current = Promise.all(Array.from({ length: NAME_PARTS }, (_, i) => loadJson<NamePart>(`/data/names/${i}.json`)))
        .then((parts) => {
          const entries = nameEntries(parts);
          setNames(entries);
          return entries;
        })
        .catch((err) => {
          namesRequest.current = null;
          setNamesError(failure(err));
          return null;
        });
    }
    return namesRequest.current;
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
    const f = fold(s);
    return index.filter((p) => fold(p[1]).startsWith(f)).slice(0, 8);
  }, [index, q, chosen]);

  // Not a postcode and no town starts with it: treat it as (part of) a place's name.
  const nameQuery = !!index && !chosen && suggestions.length === 0 && !/^\d+$/.test(q.trim()) && fold(q).length >= 3;
  useEffect(() => {
    if (nameQuery) loadNames();
  }, [nameQuery]);
  const nameHits = useMemo(() => (nameQuery && names ? findByName(names, q) : []), [nameQuery, names, q]);
  const nameUnits = nameHits.reduce((a, h) => a + h.units, 0);
  const pcByNumber = useMemo(() => new Map((index ?? []).map((p) => [p[0], p])), [index]);

  const choose = (p: Pc, scroll = true, nameFilter = "") => {
    setChosen(p);
    setFilter(nameFilter);
    setQ(p[0]);
    history.replaceState(null, "", `#postnummer=${p[0]}`);
    // Bring the list to the top of the screen on phones; instant, so reduced-motion users are not affected.
    if (scroll) requestAnimationFrame(() => document.getElementById("pc-title")?.scrollIntoView({ block: "start" }));
  };

  const notFound = index && /^\d{4}$/.test(q.trim()) && !index.some((p) => p[0] === q.trim());

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          loadIndex().then((d) => {
            const hit = d?.find((p) => p[0] === q.trim()) ?? suggestions[0];
            if (hit) return choose(hit);
            // A name found in exactly one postcode opens it with the name as the filter.
            if (!nameQuery) return;
            const typed = q;
            loadNames().then((entries) => {
              const hits = entries ? findByName(entries, typed) : [];
              const p = hits.length === 1 ? d?.find((x) => x[0] === hits[0].postcode) : undefined;
              if (p) choose(p, true, typed.trim());
            });
          });
        }}
      >
        <label htmlFor="pc" className="text-lead font-bold">
          Postnummer eller by<span className="font-normal">, eller navnet på stedet</span>
        </label>
        <div className="flex gap-2">
          <input
            id="pc"
            className="field min-w-0 flex-1"
            inputMode="search"
            autoComplete="postal-code"
            placeholder="fx 2200 eller Aarhus"
            value={q}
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
      {suggestions.length > 0 && (
        <ul className="grid gap-1" aria-label="Forslag">
          {suggestions.map((p) => (
            <li key={p[0]}>
              <button
                type="button"
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border border-rule bg-surface px-3 text-left text-body"
                onClick={() => choose(p)}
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

      {nameQuery && namesError && <LoadError kind={namesError} what="Navnelisten" onRetry={() => loadNames()} />}
      {nameQuery && !names && !namesError && (
        <p className="text-small text-muted" role="status">
          Søger i alle navne ...
        </p>
      )}
      {nameQuery && names && nameHits.length === 0 && (
        <p className="text-body" role="status" data-testid="name-none">
          Ingen by eller fødevarevirksomhed matcher &ldquo;{q.trim()}&rdquo;. Skriv et postnummer, en by eller en del af stedets navn.
        </p>
      )}
      {nameHits.length > 0 && (
        <div className="grid gap-2" data-testid="name-hits">
          <p className="text-small text-muted" id="name-hits-label">
            Navne med &ldquo;{q.trim()}&rdquo;: {plural(nameUnits, "enhed", "enheder")} i {plural(nameHits.length, "postnummer", "postnumre")}
            {nameHits.length > MAX_NAME_ROWS ? `. Her er de første ${MAX_NAME_ROWS}; skriv mere af navnet for at få færre.` : ""}
          </p>
          <ul className="grid gap-1" aria-labelledby="name-hits-label">
            {nameHits.slice(0, MAX_NAME_ROWS).map((h) => {
              const p = pcByNumber.get(h.postcode);
              if (!p) return null;
              const shown = h.names.slice(0, 2).join(", ");
              const more = h.names.length - 2;
              return (
                <li key={h.postcode}>
                  <button
                    type="button"
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border border-rule bg-surface px-3 py-2 text-left text-body"
                    onClick={() => choose(p, true, q.trim())}
                  >
                    <span className="grid min-w-0">
                      <span>
                        <span className="font-bold">{p[0]}</span> {p[1]}
                      </span>
                      <span className="text-small text-muted [overflow-wrap:anywhere]">
                        {shown}
                        {more > 0 ? ` og ${plural(more, "andet navn", "andre navne")}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-small text-muted">{plural(h.units, "enhed", "enheder")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!chosen && suggestions.length === 0 && !nameQuery && (
        <div className="grid gap-2">
          <p className="text-small text-muted" id="largest-label">
            Postnumre med flest enheder:
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:max-w-[40rem] sm:grid-cols-3" aria-labelledby="largest-label">
            {largest.map((p) => (
              <li key={p[0]}>
                <button type="button" className="btn w-full justify-start bg-transparent px-3 text-small font-normal" onClick={() => choose(p)}>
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
            <h2 id="pc-title" className="scroll-mt-2 text-title font-bold">
              {chosen[0]} {chosen[1]}
            </h2>
            <Link href={`/postnummer/${chosen[0]}`} className="tap text-small">
              Fordeling og seneste anmærkninger for {chosen[0]}
            </Link>
          </div>
          <UnitList
            key={`${chosen[0]} ${filter}`}
            src={`/data/pc/${chosen[0]}.json`}
            kind="shard"
            total={chosen[2]}
            showPostcode={false}
            initialQuery={filter}
          />
        </section>
      )}
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadJson } from "@/lib/client-data";
import { fold } from "@/lib/search";
import { findStreets, prepareStreets, streetFilter, streetQuery, type Street, type StreetRow } from "@/lib/street-search";
import { num } from "@/lib/format";
import { UnitList } from "./UnitList";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Pc = [postcode: string, city: string, units: number];
const STREET_FILES = 2; // STREET_PARTS in src/lib/street-core.mjs
const MAX_ROWS = 8;

/**
 * Home search: pick a postcode (or type a town or a street), then filter its units by name. The postcode lives in the URL
 * hash; a typed street never does.
 */
export function PostcodeSearch({ largest }: { largest: Pc[] }) {
  const [index, setIndex] = useState<Pc[] | null>(null);
  const [indexError, setIndexError] = useState<LoadFailure | null>(null);
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<Pc | null>(null);
  const [filter, setFilter] = useState("");
  const [streets, setStreets] = useState<Street[] | null>(null);
  const [streetError, setStreetError] = useState<LoadFailure | null>(null);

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
    const f = fold(s);
    return index.filter((p) => fold(p[1]).startsWith(f)).slice(0, 8);
  }, [index, q, chosen]);

  // A street is looked up only when the text is not a postcode and no town starts with it. All street files are fetched
  // whole, so the request is the same whatever was typed.
  const street = !chosen && suggestions.length === 0 ? streetQuery(q) : null;
  const wantStreets = !!index && !!street;
  const loadStreets = () => {
    setStreetError(null);
    Promise.all(Array.from({ length: STREET_FILES }, (_, i) => loadJson<StreetRow[]>(`/data/streets/${i}.json`)))
      .then((parts) => setStreets(prepareStreets(parts)))
      .catch((err) => setStreetError(failure(err)));
  };
  useEffect(() => {
    if (wantStreets && !streets && !streetError) loadStreets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantStreets]);

  const pcByNr = useMemo(() => new Map((index ?? []).map((p) => [p[0], p])), [index]);
  const streetHits = useMemo(
    () => (street && streets ? findStreets(streets, street.street).filter((h) => pcByNr.has(h.postcode)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [streets, street?.street, pcByNr],
  );
  const streetPcs = new Set(streetHits.map((h) => h.postcode)).size;

  const choose = (p: Pc, scroll = true, initialFilter = "") => {
    setChosen(p);
    setFilter(initialFilter);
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
            if (hit) choose(hit);
            // A street in one postcode only opens it; more postcodes stay listed for the reader to pick.
            else if (street && streetHits.length === 1) choose(pcByNr.get(streetHits[0].postcode)!, true, streetFilter(streetHits[0], street.number));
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
            placeholder="fx 2200, Aarhus eller Jagtvej"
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
      {wantStreets && streetError && <LoadError kind={streetError} what="Vejnavnene" onRetry={loadStreets} />}
      {street && streets && streetHits.length === 0 && (
        <p className="text-body" data-testid="street-none">
          Ingen by eller vej med fødevarevirksomheder begynder med &ldquo;{street.street}&rdquo;. Skriv et postnummer, en by eller et vejnavn.
        </p>
      )}
      {street && streetHits.length > 0 && (
        <div className="grid gap-2" data-testid="street-hits">
          <p className="text-small text-muted" id="street-label">
            {streetHits.every((h) => h.street === streetHits[0].street) ? (
              <>{streetHits[0].street} har fødevarevirksomheder i </>
            ) : (
              <>Veje der begynder med &ldquo;{street.street}&rdquo;: fødevarevirksomheder i </>
            )}
            {streetPcs === 1 ? "1 postnummer" : `${num(streetPcs)} postnumre`}.
            {streetHits.length > MAX_ROWS ? ` Her er de første ${MAX_ROWS}. Skriv mere af vejnavnet for færre.` : ""}
          </p>
          <ul className="grid gap-1" aria-labelledby="street-label">
            {streetHits.slice(0, MAX_ROWS).map((h) => {
              const p = pcByNr.get(h.postcode)!;
              return (
                <li key={`${h.street}|${h.postcode}`}>
                  <button
                    type="button"
                    className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border border-rule bg-surface px-3 py-2 text-left text-body"
                    onClick={() => choose(p, true, streetFilter(h, street.number))}
                  >
                    <span>
                      <span className="font-bold">{p[0]}</span> {p[1]}
                    </span>
                    <span className="text-right text-small text-muted">
                      {h.street}, {h.units === 1 ? "1 enhed" : `${num(h.units)} enheder`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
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

      {!chosen && suggestions.length === 0 && !(street && streets) && (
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
          <UnitList key={`${chosen[0]}|${filter}`} src={`/data/pc/${chosen[0]}.json`} kind="shard" total={chosen[2]} showPostcode={false} initialQuery={filter} />
        </section>
      )}
    </div>
  );
}

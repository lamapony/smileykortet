"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadJson } from "@/lib/client-data";
import { fold } from "@/lib/search";
import { num } from "@/lib/format";
import { UnitList } from "./UnitList";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Pc = [postcode: string, city: string, units: number];
/** A town with more postcodes than the suggestions can list (bigTowns), e.g. København K with 189. */
export type Town = { city: string; slug: string; postcodes: number; units: number; parts: number };
type Suggestion = { pc: Pc } | { town: Town };

/**
 * Home search: pick a postcode (or type a town), then filter its units by name. The choice lives in the URL hash.
 * A town in `towns` is one suggestion instead of its many postcodes, and opens all its units grouped by postcode.
 */
export function PostcodeSearch({ largest, towns = [] }: { largest: Pc[]; towns?: Town[] }) {
  const [index, setIndex] = useState<Pc[] | null>(null);
  const [indexError, setIndexError] = useState<LoadFailure | null>(null);
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<Pc | null>(null);
  const [town, setTown] = useState<Town | null>(null);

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

  // Restore a postcode (#postnummer=2200) or a town (#by=koebenhavn-k) from the hash on load.
  useEffect(() => {
    const t = /by=([a-z0-9-]+)/.exec(window.location.hash);
    const hitTown = t && towns.find((x) => x.slug === t[1]);
    if (hitTown) return chooseTown(hitTown, false);
    const m = /postnummer=(\d{4})/.exec(window.location.hash);
    if (!m) return;
    loadIndex().then((d) => {
      const hit = d?.find((p) => p[0] === m[1]);
      if (hit) choose(hit);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const suggestions = useMemo((): Suggestion[] => {
    const s = q.trim();
    if (!index || !s || (chosen && s === chosen[0]) || (town && s === town.city)) return [];
    if (/^\d+$/.test(s)) return index.filter((p) => p[0].startsWith(s)).slice(0, 8).map((pc) => ({ pc }));
    const f = fold(s);
    // In postcode order, but a big town's postcodes collapse into one row at the place of its first postcode.
    const out: Suggestion[] = [];
    const seen = new Set<string>();
    for (const p of index) {
      if (!fold(p[1]).startsWith(f)) continue;
      const t = towns.find((x) => x.city === p[1]);
      if (!t) out.push({ pc: p });
      else if (!seen.has(t.city)) {
        seen.add(t.city);
        out.push({ town: t });
      }
      if (out.length === 8) break;
    }
    return out;
  }, [index, q, chosen, town, towns]);

  const scrollToList = () =>
    // Bring the list to the top of the screen on phones; instant, so reduced-motion users are not affected.
    requestAnimationFrame(() => document.getElementById("pc-title")?.scrollIntoView({ block: "start" }));

  const choose = (p: Pc, scroll = true) => {
    setTown(null);
    setChosen(p);
    setQ(p[0]);
    history.replaceState(null, "", `#postnummer=${p[0]}`);
    if (scroll) scrollToList();
  };

  const chooseTown = (t: Town, scroll = true) => {
    setChosen(null);
    setTown(t);
    setQ(t.city);
    history.replaceState(null, "", `#by=${t.slug}`);
    if (scroll) scrollToList();
  };

  const pick = (s: Suggestion) => ("town" in s ? chooseTown(s.town) : choose(s.pc));

  const notFound = index && /^\d{4}$/.test(q.trim()) && !index.some((p) => p[0] === q.trim());

  return (
    <div className="grid gap-4">
      <form
        className="grid gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          loadIndex().then((d) => {
            const hit = d?.find((p) => p[0] === q.trim());
            if (hit) choose(hit);
            else if (suggestions[0]) pick(suggestions[0]);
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
            onFocus={() => loadIndex()}
            onChange={(e) => {
              setQ(e.target.value);
              if (chosen && e.target.value !== chosen[0]) setChosen(null);
              if (town && e.target.value !== town.city) setTown(null);
            }}
          />
          <button type="submit" className="btn min-h-[52px] bg-accent text-surface">
            Vis
          </button>
        </div>
      </form>

      {indexError && <LoadError kind={indexError} what="Postnumrene" />}
      {notFound && !chosen && !town && (
        <p className="text-body" data-testid="pc-notfound">
          Der er ingen fødevarevirksomheder med postnummer {q.trim()} i datasættet.
        </p>
      )}
      {suggestions.length > 0 && (
        <ul className="grid gap-1" aria-label="Forslag">
          {suggestions.map((s) => (
            <li key={"town" in s ? s.town.slug : s.pc[0]}>
              <button
                type="button"
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-md border border-rule bg-surface px-3 text-left text-body"
                onClick={() => pick(s)}
              >
                {"town" in s ? (
                  <>
                    <span>
                      <span className="font-bold">{s.town.city}</span>, {num(s.town.postcodes)} postnumre
                    </span>
                    <span className="shrink-0 text-small text-muted">{num(s.town.units)} enheder</span>
                  </>
                ) : (
                  <>
                    <span>
                      <span className="font-bold">{s.pc[0]}</span> {s.pc[1]}
                    </span>
                    <span className="text-small text-muted">{num(s.pc[2])} enheder</span>
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {!chosen && !town && suggestions.length === 0 && (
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
          <UnitList key={chosen[0]} src={`/data/pc/${chosen[0]}.json`} kind="shard" total={chosen[2]} showPostcode={false} />
        </section>
      )}

      {town && (
        <section aria-labelledby="pc-title" className="grid scroll-mt-2 gap-3" data-testid="pc-result">
          <div className="grid gap-1">
            <h2 id="pc-title" className="scroll-mt-2 text-title font-bold">
              {town.city}
            </h2>
            <p className="text-small text-muted">
              Alle {num(town.postcodes)} postnumre med bynavnet {town.city}. Skriv navnet eller vejen i filteret.
            </p>
          </div>
          <UnitList
            key={town.slug}
            src={Array.from({ length: town.parts }, (_, i) => `/data/town/${town.slug}/${i}.json`)}
            kind="list"
            total={town.units}
            groupByPostcode
          />
        </section>
      )}
    </div>
  );
}

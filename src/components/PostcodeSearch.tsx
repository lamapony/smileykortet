"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadJson } from "@/lib/client-data";
import { fold } from "@/lib/search";
import { num, pct } from "@/lib/format";
import { UnitList } from "./UnitList";
import { failure, LoadError, type LoadFailure } from "./LoadError";
import { DistBar } from "./Distribution";
import { share } from "@/lib/smiley-core.mjs";
import type { Dist, Unit } from "@/lib/types";

/** Latest-result counts of a loaded shard (same rule as the build: latest inspection, no result counted apart). */
function distOf(units: Unit[]): Dist {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let none = 0;
  for (const u of units) {
    const r = u.inspections[0]?.result;
    if (r) counts[r]++;
    else none++;
  }
  return { total: units.length, rated: units.length - none, none, counts };
}

/**
 * One-line summary of the chosen postcode above its list, so the result is not only a list next to national figures.
 * Bar over the units with a result (the share's base); the full table is on the postcode page.
 */
function PostcodeSummary({ dist, postcode }: { dist: Dist; postcode: string }) {
  const anm = dist.counts[2] + dist.counts[3] + dist.counts[4];
  return (
    <div className="mb-3 grid gap-2" data-testid="pc-summary">
      {dist.rated ? <DistBar dist={{ total: dist.rated, none: 0, counts: dist.counts }} height={4} /> : null}
      <p className="text-small text-muted">
        Ingen anmærkninger ved seneste kontrol:{" "}
        <b className="text-ink" data-figure="share1">{pct(share(dist.counts[1], dist.rated)) ?? "ikke beregnet"}</b> af{" "}
        <span data-figure="rated">{num(dist.rated)}</span> med resultat. Med anmærkning: {num(anm)}.
        {dist.none ? ` Uden resultat: ${num(dist.none)}.` : ""} Hele fordelingen står på{" "}
        <Link href={`/postnummer/${postcode}`}>siden for {postcode}</Link>.
      </p>
    </div>
  );
}

type Pc = [postcode: string, city: string, units: number];

/** Home search: pick a postcode (or type a town), then filter its units by name. The choice lives in the URL hash. */
export function PostcodeSearch({ largest }: { largest: Pc[] }) {
  const [index, setIndex] = useState<Pc[] | null>(null);
  const [indexError, setIndexError] = useState<LoadFailure | null>(null);
  const [q, setQ] = useState("");
  const [chosen, setChosen] = useState<Pc | null>(null);
  const [summary, setSummary] = useState<Dist | null>(null);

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

  const choose = (p: Pc, scroll = true) => {
    if (!chosen || chosen[0] !== p[0]) setSummary(null);
    setChosen(p);
    setQ(p[0]);
    history.replaceState(null, "", `#postnummer=${p[0]}`);
    // Bring the list to the top of the screen on phones; instant, so reduced-motion users are not affected.
    if (scroll) requestAnimationFrame(() => document.getElementById("pc-title")?.scrollIntoView({ block: "start" }));
  };

  const notFound = index && /^\d{4}$/.test(q.trim()) && !index.some((p) => p[0] === q.trim());
  // A town (or partial number) that matches nothing: before, pressing "Vis" did nothing at all.
  const noMatch = index && q.trim() !== "" && !/^\d{4}$/.test(q.trim()) && suggestions.length === 0 && !chosen;

  return (
    // Form, quick picks and the chosen list share one 40rem measure, so their edges line up.
    <div className="grid max-w-[40rem] gap-4">
      <form
        className="grid gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          loadIndex().then((d) => {
            const hit = d?.find((p) => p[0] === q.trim()) ?? suggestions[0];
            if (hit) choose(hit);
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
              if (chosen && e.target.value !== chosen[0]) {
                setChosen(null);
                setSummary(null);
              }
            }}
          />
          <button type="submit" className="btn min-h-[52px] bg-accent text-surface">
            Vis
          </button>
        </div>
      </form>

      {indexError && <LoadError kind={indexError} what="Postnumrene" />}
      <noscript>
        <p className="text-body">Søgningen kræver JavaScript. Uden JavaScript kan du åbne et af postnumrene nedenfor eller se alle kæder.</p>
      </noscript>
      {notFound && !chosen && (
        <p className="text-body" data-testid="pc-notfound">
          Der er ingen fødevarevirksomheder med postnummer {q.trim()} i datasættet.
        </p>
      )}
      {noMatch && (
        <p className="text-body" data-testid="pc-nomatch">
          Ingen postnumre eller byer begynder med &ldquo;{q.trim()}&rdquo;. Skriv et postnummer med fire cifre eller begyndelsen af et bynavn,
          fx &ldquo;Odense&rdquo;.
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

      {!chosen && suggestions.length === 0 && (
        <div className="grid gap-2">
          <p className="text-small text-muted" id="largest-label">
            Postnumre med flest enheder:
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-labelledby="largest-label">
            {largest.map((p) => (
              <li key={p[0]}>
                {/* A real link to the postcode page (works without JS); with JS it opens the list here, as before. */}
                <a
                  href={`/postnummer/${p[0]}`}
                  className="btn w-full justify-start bg-transparent px-3 text-small font-normal"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    choose(p);
                  }}
                >
                  <span className="font-bold">{p[0]}</span>&nbsp;{p[1]}
                </a>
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
          {summary && <PostcodeSummary dist={summary} postcode={chosen[0]} />}
          <UnitList
            key={chosen[0]}
            src={`/data/pc/${chosen[0]}.json`}
            kind="shard"
            total={chosen[2]}
            showPostcode={false}
            onLoad={(units) => setSummary(distOf(units))}
          />
        </section>
      )}
    </div>
  );
}

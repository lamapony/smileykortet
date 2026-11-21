"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadJson } from "@/lib/client-data";
import { fold } from "@/lib/search";
import { num } from "@/lib/format";
import { failure, LoadError, type LoadFailure } from "./LoadError";

type Pc = [postcode: string, city: string, units: number];

const pageOf = (nr: string) => `/postnummer/${nr}`;

/**
 * Home search: type a postcode or the start of a town, then open that postcode's page. Round 2 (21.11.2026): the result
 * is the static postcode page (distribution, recent remarks, every unit with a filter), not a second, thinner copy of
 * its list on the home page. Old `#postnummer=2200` links are sent on to the page.
 */
export function PostcodeSearch({ largest, chains = [] }: { largest: Pc[]; chains?: { cvr: string; label: string; units: number }[] }) {
  const router = useRouter();
  const [index, setIndex] = useState<Pc[] | null>(null);
  const [indexError, setIndexError] = useState<LoadFailure | null>(null);
  const [q, setQ] = useState("");
  const [empty, setEmpty] = useState(false);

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

  // Links from before round 2 carried the postcode in the hash (#postnummer=2200): open its page instead.
  // "Søg et andet postnummer" on a postcode page links to /#soeg: put the cursor in the field.
  useEffect(() => {
    if (window.location.hash === "#soeg") document.getElementById("pc")?.focus();
    const m = /postnummer=(\d{4})/.exec(window.location.hash);
    if (!m) return;
    loadIndex().then((d) => {
      if (d?.some((p) => p[0] === m[1])) router.replace(pageOf(m[1]));
      else setQ(m[1]);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const matches = useMemo(() => {
    const s = q.trim();
    if (!index || !s) return [];
    if (/^\d+$/.test(s)) return index.filter((p) => p[0].startsWith(s));
    const f = fold(s);
    return index.filter((p) => fold(p[1]).startsWith(f));
  }, [index, q]);
  const suggestions = matches.slice(0, 8);

  const notFound = index && /^\d{4}$/.test(q.trim()) && !index.some((p) => p[0] === q.trim());
  // A town (or partial number) that matches nothing: before round 1, pressing "Vis" did nothing at all.
  const noMatch = index && q.trim() !== "" && !/^\d{4}$/.test(q.trim()) && suggestions.length === 0;

  // T3: a typed name that is a chain (CVR with 10+ units) goes straight to the chain page. Word-prefix match on the label.
  const chainHits = useMemo(() => {
    const f = fold(q);
    if (!noMatch || f.length < 3) return [];
    return chains.filter((c) => (" " + fold(c.label)).includes(" " + f)).slice(0, 3);
  }, [chains, noMatch, q]);
  // One polite announcement for whatever the panel shows (the panel itself is not a live region: it mounts and unmounts).
  const announce = indexError
    ? ""
    : notFound
      ? `Ingen fødevarevirksomheder med postnummer ${q.trim()}.`
      : noMatch
        ? `Ingen postnumre eller byer begynder med ${q.trim()}.${chainHits.length ? ` ${chainHits.length === 1 ? "1 kæde" : `${chainHits.length} kæder`} matcher.` : ""}`
        : suggestions.length
          ? `${matches.length === 1 ? "1 postnummer" : `${num(matches.length)} postnumre`} matcher. Vis åbner ${suggestions[0][0]} ${suggestions[0][1]}.`
          : "";
  const panel = !!(indexError || notFound || noMatch || suggestions.length > 0);

  return (
    // Form, suggestions and quick picks share one 40rem measure, so their edges line up.
    <div className="grid max-w-[40rem] gap-4">
      <form
        className="grid gap-2"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (!q.trim()) {
            // Never a dead button (round 3 rule): say what is missing and put the cursor in the field.
            setEmpty(true);
            document.getElementById("pc")?.focus();
            return;
          }
          loadIndex().then((d) => {
            const hit = d?.find((p) => p[0] === q.trim()) ?? suggestions[0];
            if (hit) router.push(pageOf(hit[0]));
            else if (chainHits[0]) router.push(`/kaede/${chainHits[0].cvr}`);
          });
        }}
      >
        <label htmlFor="pc" className="text-lead font-bold">
          Postnummer eller by
        </label>
        {/* Hint above the field (GOV.UK), not a placeholder that disappears on typing. */}
        <p id="pc-example" className="-mt-1 text-small text-muted">
          Fx 2200 eller Aarhus
        </p>
        <div className="flex gap-2">
          <input
            id="pc"
            className="field min-w-0 flex-1"
            inputMode="search"
            autoComplete="postal-code"
            value={q}
            aria-describedby={empty ? "pc-error pc-example pc-hint" : "pc-example pc-hint"}
            onFocus={() => loadIndex()}
            aria-invalid={empty || undefined}
            onChange={(e) => {
              setQ(e.target.value);
              setEmpty(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQ("");
            }}
          />
          <button type="submit" className="btn min-h-[52px] bg-accent text-surface">
            Vis
          </button>
        </div>
        {empty && (
          <p id="pc-error" className="text-body font-bold text-[var(--r4)]" data-testid="pc-empty">
            Skriv et postnummer eller begyndelsen af et bynavn først.
          </p>
        )}
        <p id="pc-hint" className="sr-only">
          Åbner siden for postnummeret med fordeling, seneste anmærkninger og alle enheder.
        </p>
      </form>

      <noscript>
        <p className="text-body">Søgningen kræver JavaScript. Uden JavaScript kan du åbne et af postnumrene nedenfor eller se alle kæder.</p>
      </noscript>
      <p className="sr-only" role="status" aria-live="polite" data-testid="pc-announce">
        {announce}
      </p>
      {/* v2 round 1: everything that appears while typing (matches, not-found and no-match messages, load errors) opens in a
          panel over the quick picks instead of pushing them and the ways in down (the critic measured +265px at 375). */}
      <div className="relative">
        {panel && (
          <div className="pc-panel" data-testid="pc-panel">
          {indexError && <LoadError kind={indexError} what="Postnumrene" />}
          {notFound && (
            <p className="text-body" data-testid="pc-notfound">
              Der er ingen fødevarevirksomheder med postnummer {q.trim()} i datasættet.
            </p>
          )}
          {noMatch && (
            // T3 (v2 round 1): findsmiley.dk's one field takes names, so people type a place's name here. Say what the field
            // takes and how to reach a place by name, instead of a bare "no match".
            <div className="grid gap-2" data-testid="pc-nomatch">
              <p className="text-body font-bold">Ingen postnumre eller byer begynder med &ldquo;{q.trim()}&rdquo;.</p>
              {chainHits.length > 0 && (
                <>
                  <p className="text-body">{chainHits.length === 1 ? "Men en kæde hedder sådan:" : "Men disse kæder hedder sådan:"}</p>
                  <ul className="border-t border-rule" data-testid="pc-chains">
                    {chainHits.map((c) => (
                      <li key={c.cvr} className="border-b border-rule">
                        <Link href={`/kaede/${c.cvr}`} prefetch={false} className="flex min-h-[48px] items-center justify-between gap-3 text-body no-underline">
                          <span className="font-bold underline">{c.label}</span>
                          <span className="text-small whitespace-nowrap text-muted">{num(c.units)} enheder</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className="text-body">
                Feltet tager postnumre og bynavne. Leder du efter et bestemt sted, så skriv dets postnummer: på postnummerets side kan du
                filtrere på navn og vejnavn. Kæder med mindst 10 enheder står også under{" "}
                {/* Closes the panel (it covers the top of the page below), then the anchor scrolls there. */}
                <a href="#andre" onClick={() => setQ("")}>
                  Andre indgange
                </a>
                .
              </p>
            </div>
          )}
          {suggestions.length > 0 && (
            <p className="text-small text-muted" id="sugg-label" data-testid="pc-match">
              {matches.length === 1 ? "1 postnummer" : `${num(matches.length)} postnumre`}{" "}
              {/^\d+$/.test(q.trim()) ? "begynder med" : "har et bynavn der begynder med"} &ldquo;{q.trim()}&rdquo;
              {matches.length > suggestions.length ? `, her de første ${suggestions.length}` : ""}. &ldquo;Vis&rdquo; åbner {suggestions[0][0]}&nbsp;{suggestions[0][1]}.
            </p>
          )}
          {suggestions.length > 0 && (
            // Rows with hairlines (like every list), each a link to the postcode page.
            <ul className="border-t border-rule" aria-labelledby="sugg-label" data-testid="pc-suggestions">
              {suggestions.map((p) => (
                <li key={p[0]} className="border-b border-rule">
                  <Link href={pageOf(p[0])} prefetch={false} className="flex min-h-[48px] items-center justify-between gap-3 text-body no-underline">
                    {/* The postcode and town are the link text, underlined as one phrase; the count is muted beside it. */}
                    <span className="underline">
                      <span className="font-bold">{p[0]}</span>&nbsp;{p[1]}
                    </span>
                    <span className="text-small whitespace-nowrap text-muted">{num(p[2])} enheder</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          </div>
        )}
        {/* Hidden (space kept) and inert while the panel is open, so nothing moves and keyboard focus skips the covered links. */}
        <div className={`grid gap-2 ${panel ? "invisible" : ""}`} inert={panel || undefined} data-testid="pc-largest">
          <p className="text-small text-muted" id="largest-label">
            Postnumre med flest enheder:
          </p>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-labelledby="largest-label">
            {largest.map((p) => (
              <li key={p[0]}>
                {/* A real link to the postcode page, with or without JS. No prefetch: six large pages for one tap. */}
                <Link href={pageOf(p[0])} prefetch={false} className="btn w-full justify-start bg-transparent px-3 text-small font-normal">
                  <span className="font-bold">{p[0]}</span>&nbsp;{p[1]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

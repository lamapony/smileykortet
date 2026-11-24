"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadJson } from "@/lib/client-data";
import { resolveJump, type Jump, type Pc } from "@/lib/postcode-jump";
import { num } from "@/lib/format";
import { failure, LoadError, type LoadFailure } from "./LoadError";

const MAX_CHOICES = 12;

/**
 * "Other postcode" field on a postcode page, so a reader who landed on the wrong postcode (or wants the next one) goes
 * straight to it instead of back through the home page. Suggestions are a native datalist (no list pushed into the page
 * while typing); the postcode index is the same file the home search loads, fetched on first focus.
 */
export function PostcodeJump({ current }: { current: string }) {
  const router = useRouter();
  const inputId = useId();
  const listId = useId();
  const msgId = useId();
  const [index, setIndex] = useState<Pc[] | null>(null);
  const [error, setError] = useState<LoadFailure | null>(null);
  const [q, setQ] = useState("");
  const [outcome, setOutcome] = useState<Jump | null>(null);

  const loadIndex = (): Promise<Pc[] | null> => {
    if (index) return Promise.resolve(index);
    setError(null);
    return loadJson<Pc[]>("/data/postcodes.json")
      .then((d) => {
        setIndex(d);
        return d;
      })
      .catch((err) => {
        setError(failure(err));
        return null;
      });
  };

  const submit = async () => {
    if (!q.trim()) return;
    const d = await loadIndex();
    const typed = /^(\d{4})\b/.exec(q.trim())?.[1];
    // Without the index a typed postcode still opens its page (an unknown one lands on the 404 page).
    const r: Jump = d ? resolveJump(d, q) : typed ? { kind: "go", postcode: typed } : { kind: "none" };
    if (r.kind === "go") {
      setOutcome(null);
      if (r.postcode !== current) router.push(`/postnummer/${r.postcode}`);
      return;
    }
    if (!d && !typed) return; // the load error box explains what went wrong
    setOutcome(r);
  };

  const shown = outcome?.kind === "choose" ? outcome.matches.slice(0, MAX_CHOICES) : [];

  return (
    <div className="grid max-w-[28rem] gap-2" data-testid="pc-jump">
      <form
        role="search"
        aria-label="Andet postnummer"
        className="grid gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label htmlFor={inputId} className="text-body font-bold">
          Andet postnummer eller by
        </label>
        <div className="flex gap-2">
          <input
            id={inputId}
            className="field min-h-[44px] min-w-0 flex-1 text-body"
            inputMode="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="fx 2100 eller Odense"
            list={index ? listId : undefined}
            value={q}
            aria-describedby={outcome ? msgId : undefined}
            onFocus={() => void loadIndex()}
            onChange={(e) => {
              setQ(e.target.value);
              setOutcome(null);
            }}
          />
          <button type="submit" className="btn min-h-[44px]">
            Gå til
          </button>
        </div>
        {index && (
          <datalist id={listId}>
            {index.map((p) => (
              <option key={p[0]} value={`${p[0]} ${p[1]}`} />
            ))}
          </datalist>
        )}
      </form>
      {error && <LoadError kind={error} what="Postnumrene" onRetry={() => void loadIndex()} />}
      <div id={msgId} role="status" aria-live="polite" className="text-small" data-testid="pc-jump-status">
        {outcome?.kind === "unknown-postcode" && <p>Der er ingen fødevarevirksomheder med postnummer {outcome.postcode} i datasættet.</p>}
        {outcome?.kind === "none" && <p>Ingen postnumre matcher &ldquo;{q.trim()}&rdquo;. Skriv et postnummer med 4 cifre eller begyndelsen af et bynavn.</p>}
        {outcome?.kind === "choose" && (
          <>
            <p>
              {num(outcome.matches.length)} postnumre matcher &ldquo;{q.trim()}&rdquo;
              {outcome.matches.length > MAX_CHOICES ? `. De første ${MAX_CHOICES}; skriv postnummeret for de andre` : ""}:
            </p>
            <ul className="mt-1 grid grid-cols-2 gap-x-4 sm:grid-cols-3">
              {shown.map((p) => (
                <li key={p[0]}>
                  <Link href={`/postnummer/${p[0]}`} className="tap" aria-current={p[0] === current ? "page" : undefined}>
                    <span>
                      <span className="font-bold">{p[0]}</span> {p[1]}
                      <span className="sr-only">, {num(p[2])} enheder</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

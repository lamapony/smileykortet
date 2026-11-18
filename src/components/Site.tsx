import Link from "next/link";

export function Wordmark() {
  return (
    <Link href="/" className="tap gap-2 text-lead font-bold text-ink no-underline" aria-label="Smileykortet, forside">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="1" y="1" width="10" height="10" rx="2" fill="var(--accent)" />
        <rect x="13" y="1" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="1" y="13" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <rect x="13" y="13" width="10" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
      <span>Smileykortet</span>
    </Link>
  );
}

const NAV = [
  { href: "/kaeder", label: "Kæder" },
  { href: "/seneste", label: "Seneste" },
  { href: "/kantiner", label: "Kantiner" },
  { href: "/metode", label: "Metode" },
];

export function Header() {
  return (
    <header className="border-b border-rule bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-1 sm:px-6">
        <Wordmark />
        <nav aria-label="Hovedmenu">
          <ul className="flex flex-wrap gap-x-4 text-body">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="tap text-ink">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-16 border-t border-rule bg-surface">
      <div className="mx-auto grid max-w-6xl gap-2 px-4 py-8 text-small text-muted sm:px-6 [&>p]:max-w-[72ch]">
        <p className="text-ink">
          Uafhængigt værktøj baseret på Fødevarestyrelsens åbne data. Den officielle kilde er{" "}
          <a href="https://www.findsmiley.dk" target="_blank" rel="noopener noreferrer">
            findsmiley.dk
          </a>
          .
        </p>
        <p>
          Ikke tilknyttet Fødevarestyrelsen. Kontrolresultater kan påklages og ændres. Ingen cookies, ingen sporing: det du
          skriver, bliver i din browser. <Link href="/metode">Om data og metode</Link>.
        </p>
      </div>
    </footer>
  );
}

export function Page({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#indhold" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-surface focus:p-2">
        Gå til indhold
      </a>
      <Header />
      <main id="indhold" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {children}
      </main>
      <Footer />
    </>
  );
}

import Link from "next/link";
import { MARK_ACCENT_PATH, MARK_INK_PATH, MARK_VIEWBOX } from "./mark-paths";

// Approved mark: two linked map tiles. Fills use the --ink and --accent tokens (explicit, not currentColor), so the mark
// matches docs/brand/A-mark.svg in light mode and keeps its contrast in dark mode.
function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX} aria-hidden="true" focusable="false" data-testid="mark">
      <path fill="var(--ink)" d={MARK_INK_PATH} />
      <path fill="var(--accent)" d={MARK_ACCENT_PATH} />
    </svg>
  );
}

export function Wordmark() {
  return (
    <Link href="/" prefetch={false} className="tap gap-2 text-lead font-bold text-ink no-underline" aria-label="Smileykortet, forside">
      <Mark size={24} />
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

// Links never prefetch: Next.js would fetch every page a visible link points to (4 to 8 pages, about 50 to 100 KB gzipped, on
// every page view), and on /kaeder every chain page scrolled past. A tap still navigates in place and loads that one page.

export function Header() {
  return (
    <header className="border-b border-rule bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-1 sm:px-6">
        <Wordmark />
        <nav aria-label="Hovedmenu">
          <ul className="flex flex-wrap gap-x-4 text-body">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} prefetch={false} className="tap text-ink">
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
    <footer className="mt-12 border-t border-rule bg-surface">
      <div className="mx-auto grid max-w-6xl gap-2 px-4 py-8 text-small text-muted sm:px-6 [&>p]:max-w-[72ch] [&>p]:text-pretty">
        <p className="text-ink">
          Uafhængigt værktøj baseret på Fødevarestyrelsens åbne data. Den officielle kilde er{" "}
          <a href="https://www.findsmiley.dk" target="_blank" rel="noopener noreferrer">
            findsmiley.dk
          </a>
          .
        </p>
        <p>
          Ikke tilknyttet Fødevarestyrelsen. Kontrolresultater kan påklages og ændres. Ingen cookies, ingen sporing: det du
          skriver, bliver i din browser. <Link href="/metode" prefetch={false}>Om data og metode</Link>.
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

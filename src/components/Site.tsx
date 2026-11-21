import Link from "next/link";
import { MARK_ACCENT_PATH, MARK_INK_PATH, MARK_VIEWBOX } from "./mark-paths";
import { NavLinks } from "./NavLinks";
import { manifest } from "@/lib/data";
import { dateTime } from "@/lib/format";

// Approved mark: two linked map tiles. Fills use the --ink and --accent tokens (explicit, not currentColor), so the mark
// matches docs/brand/A-mark.svg in light mode and keeps its contrast in dark mode.
function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox={MARK_VIEWBOX} aria-hidden="true" focusable="false" data-testid="mark">
      <path className="mark-ink" fill="var(--ink)" d={MARK_INK_PATH} />
      <path className="mark-accent" fill="var(--accent)" d={MARK_ACCENT_PATH} />
    </svg>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="tap gap-2 text-lead font-bold text-ink no-underline" aria-label="Smileykortet, forside">
      <Mark size={24} />
      <span>Smileykortet</span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="border-b border-rule bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-1 sm:px-6">
        <Wordmark />
        <nav aria-label="Hovedmenu">
          <NavLinks />
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  const m = manifest();
  return (
    <footer className="mt-12 border-t border-rule bg-surface">
      <div className="mx-auto grid max-w-6xl gap-2 px-4 py-8 text-small text-muted sm:px-6 [&>p]:max-w-[60ch] [&>p]:text-pretty">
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
        <p data-testid="footer-stamp">
          Data hentet fra Fødevarestyrelsen {dateTime(m.fetchedAt)}. Et resultat kan være ændret siden.
        </p>
      </div>
    </footer>
  );
}

export function Page({ children }: { children: React.ReactNode }) {
  return (
    // Column flex with a growing main: on short pages (404, empty states) the footer sits at the bottom of the screen.
    <div className="flex min-h-dvh flex-col">
      <a href="#indhold" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-surface focus:p-2">
        Gå til indhold
      </a>
      <Header />
      <main id="indhold" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
        {children}
      </main>
      <Footer />
    </div>
  );
}

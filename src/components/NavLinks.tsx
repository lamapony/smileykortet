"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/kaeder", label: "Kæder", also: "/kaede/" },
  { href: "/seneste", label: "Seneste" },
  { href: "/kantiner", label: "Kantiner" },
  { href: "/metode", label: "Metode" },
];

/** Main nav. The current section gets aria-current and an underline (a chain page belongs to "Kæder"). */
export function NavLinks() {
  const path = usePathname() ?? "";
  return (
    <ul className="flex flex-wrap gap-x-4 text-body">
      {NAV.map((n) => {
        const current = path === n.href || (n.also ? path.startsWith(n.also) : false);
        return (
          <li key={n.href}>
            <Link href={n.href} className="tap nav-link text-ink" aria-current={current ? "page" : undefined}>
              {n.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

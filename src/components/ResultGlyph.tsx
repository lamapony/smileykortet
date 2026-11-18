import type { ResultCode } from "@/lib/constants";

/** Own neutral glyphs (DESIGN.md). No faces: nothing resembles the official smiley symbols. Decorative only. */
export function ResultGlyph({ code, size = 20 }: { code: ResultCode | null; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 20 20", "aria-hidden": true, focusable: false, className: "shrink-0" } as const;
  if (code === 4)
    return (
      <svg {...common}>
        <path d="M10 1.5 18.5 10 10 18.5 1.5 10Z" fill="currentColor" />
        <path d="M6.5 10h7" stroke="var(--surface)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...common}>
      <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray={code ? undefined : "3 2.4"} />
      {code === 1 && <path d="m6.3 10.2 2.4 2.4 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {code === 2 && <path d="M6.5 10h7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
      {code === 3 && <path d="M6.5 8h7M6.5 12h7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
    </svg>
  );
}

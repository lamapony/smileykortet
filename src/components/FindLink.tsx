"use client";

import type { ReactNode } from "react";

/**
 * "Find en enhed blandt de N": jumps to the unit list and puts the cursor in its filter, so the reader can type the
 * name straight away (a phone opens its keyboard). A plain anchor only scrolled: focus stayed on <body> at the top of
 * the page, and the reader had to find and tap the field after the jump. Without JS, or while the list is still
 * loading (the field is disabled), it stays a plain anchor jump. A link opened with `#target` in the URL never steals
 * focus; only this click does.
 */
export function FindLink({ target, children, testId }: { target: string; children: ReactNode; testId?: string }) {
  return (
    <a
      href={`#${target}`}
      className="tap font-bold"
      data-testid={testId}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const section = document.getElementById(target);
        const field = section?.querySelector<HTMLInputElement>('input[type="search"]');
        if (!section || !field || field.disabled) return;
        e.preventDefault();
        if (window.location.hash !== `#${target}`) history.pushState(null, "", `#${target}`);
        // Instant, like the anchor jump it replaces, so reduced-motion readers are not affected; scroll-margin applies.
        section.scrollIntoView({ block: "start" });
        // Synchronous inside the click, so a phone treats it as the reader's own tap and opens the keyboard.
        field.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
}

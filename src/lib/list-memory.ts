// A unit list's filter and "Vis flere" depth, kept in the tab's own history entry (history.state), so Back to the list
// and a reload show it as the reader left it. Never in the URL, a request, storage or a cookie: the entry belongs to
// this tab and is gone when the tab closes. One list per entry; a list only takes a memory saved for its own file.

const KEY = "smileyList";

export type ListMemory = { src: string; query: string; shown: number };

function current(): unknown {
  try {
    return (window.history.state as Record<string, unknown> | null)?.[KEY];
  } catch {
    return undefined;
  }
}

/** The memory saved for `src` in this history entry, or null. */
export function readListMemory(src: string): Omit<ListMemory, "src"> | null {
  const m = current() as Partial<ListMemory> | undefined;
  if (!m || m.src !== src || typeof m.query !== "string" || typeof m.shown !== "number" || !(m.shown > 0)) return null;
  return { query: m.query, shown: m.shown };
}

/** Save the list's state in this history entry. Keeps the URL and the router's own state as they are. */
export function writeListMemory(m: ListMemory): void {
  try {
    // Next.js patches replaceState and copies its own keys into the object, so only ours are passed.
    window.history.replaceState({ [KEY]: m }, "");
  } catch {
    // Safari throws when replaceState is called too often; losing one keystroke's memory is harmless.
  }
}

/** State for a replaceState that changes the URL (the home page's #postnummer=) without dropping the saved list. */
export function keepListMemory(): Record<string, unknown> {
  const m = current();
  return m ? { [KEY]: m } : {};
}

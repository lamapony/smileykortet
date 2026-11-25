// Hands a filter text from one page to the next during a client-side navigation (home chain finder -> chain page).
// Kept in memory only: never in the URL, storage, a cookie or a request, so a reload or a shared link forgets it.

let pending: { path: string; query: string } | null = null;

export function handFilter(path: string, query: string | null): void {
  pending = query ? { path, query } : null;
}

/** Returns the text handed to `path` and forgets it, so it applies once. Any other path also clears it. */
export function takeFilter(path: string): string | null {
  const p = pending;
  pending = null;
  return p && p.path === path ? p.query : null;
}

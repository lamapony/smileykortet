"use client";

import { SnapshotGoneError } from "@/lib/client-data";

export type LoadFailure = "gone" | "failed";

/** Classifies a failed loadJson(): "gone" when this page's data snapshot has been replaced by a newer deploy. */
export const failure = (err: unknown): LoadFailure => (err instanceof SnapshotGoneError ? "gone" : "failed");

/**
 * Error box for a client data file. "gone" means a newer data fetch has been deployed since the page was opened: the
 * page's own figures belong to the old snapshot, so the only correct fix is a reload (never mix rows from two fetches).
 */
export function LoadError({ kind, what, text, onRetry }: { kind: LoadFailure; what: string; text?: string; onRetry?: () => void }) {
  return (
    <div className="rounded-md border border-rule bg-surface p-4" role="alert" data-testid="load-error" data-failure={kind}>
      {kind === "gone" ? (
        <>
          <p className="text-body">Data er blevet opdateret, siden du åbnede siden. Genindlæs siden for at se de nye resultater.</p>
          <button type="button" className="btn mt-2" onClick={() => window.location.reload()}>
            Genindlæs siden
          </button>
        </>
      ) : (
        <>
          <p className="text-body">{text ?? `${what} kunne ikke hentes. Tjek din forbindelse og prøv igen.`}</p>
          {onRetry && (
            <button type="button" className="btn mt-2" onClick={onRetry}>
              Prøv igen
            </button>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { daysSince, num } from "@/lib/format";
import { STALE_AFTER_DAYS } from "@/lib/constants";

/**
 * Says how many days ago the data were fetched, once that is more than a weekly refresh (STALE_AFTER_DAYS). The page is
 * static, so the age is worked out in the reader's browser after load; the server render and the first client render
 * show nothing (no hydration mismatch). A stuck refresh (see docs/STATUS.md) otherwise leaves old results unflagged.
 */
export function DataAge({ fetchDate }: { fetchDate: string }) {
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => setDays(daysSince(fetchDate, new Date())), [fetchDate]);
  if (days == null || days <= STALE_AFTER_DAYS) return null;
  return (
    <>
      {" "}
      <b className="font-bold text-ink" data-testid="data-age">
        Data hentet for {num(days)} dage siden.
      </b>
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { ageText } from "@/lib/format";

/**
 * "(for 3 dage siden)" after the fetch time. The page is a static snapshot, so the age can only be computed in the
 * browser; it renders nothing on the server and before hydration (no hydration mismatch, no flash of a wrong age).
 */
export function DataAge({ fetchedAt }: { fetchedAt: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(ageText(fetchedAt, new Date())), [fetchedAt]);
  return text ? <span data-testid="data-age"> ({text})</span> : null;
}

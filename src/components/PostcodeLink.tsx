import Link from "next/link";
import { postcodeArea } from "@/lib/smiley-core.mjs";

/**
 * "2200 København N" as a link to that postcode's page, wherever a unit's postcode is shown outside its own page
 * (latest remarks, chain groups, canteens). Every 4-digit postcode in the data has a page; anything else (the
 * "ukendt" shard) stays plain text. No prefetch: a feed shows dozens of these at once.
 */
export function PostcodeLink({ postcode, city, className }: { postcode: string; city: string; className?: string }) {
  const label = `${postcode} ${city}`;
  if (postcodeArea(postcode) == null) return <>{label}</>;
  return (
    <Link href={`/postnummer/${postcode}`} prefetch={false} className={className} data-testid="postcode-link">
      {label}
    </Link>
  );
}
